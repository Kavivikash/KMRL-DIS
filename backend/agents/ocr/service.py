from sqlalchemy.orm import Session
from database.models import Document, OCRResult, DocumentStatus, DocumentType
import time
import os
from PIL import Image
import pytesseract
from pdf2image import convert_from_path
import docx2txt
try:
    from pypdf import PdfReader
except ImportError:
    pass
import pandas as pd
from config.settings import settings


class OCRService:
    def __init__(self, db: Session):
        self.db = db
        pytesseract.pytesseract.tesseract_cmd = settings.TESSERACT_PATH

    async def process_document(self, document_id: int) -> dict:
        document = self.db.query(Document).filter(Document.id == document_id).first()
        if not document:
            raise ValueError(f"Document {document_id} not found")

        document.status = DocumentStatus.PROCESSING
        self.db.commit()

        start_time = time.time()

        # remove previous OCR rows if any
        self.db.query(OCRResult).filter(OCRResult.document_id == document_id).delete()
        self.db.commit()

        all_text = []
        total_confidence = 0
        total_pages = 0

        if document.file_type == DocumentType.PDF:
            # First try text extraction directly, if it fails or returns very little, fallback to OCR
            text_extracted = self._extract_text_pdf(document.storage_path)
            if len("".join([t for _, t, _ in text_extracted]).strip()) > 50:
                pages_data = text_extracted
            else:
                pages_data = self._ocr_pdf(document.storage_path)
        elif document.file_type == DocumentType.WORD:
            pages_data = self._extract_word(document.storage_path)
        elif document.file_type == DocumentType.EXCEL:
            pages_data = self._extract_excel(document.storage_path)
        else:
            pages_data = self._ocr_image(document.storage_path)

        for page_no, text, confidence in pages_data:
            row = OCRResult(
                document_id=document_id,
                extracted_text=text,
                confidence_score=confidence,
                page_number=page_no,
                processing_time=0
            )
            self.db.add(row)
            all_text.append(text)
            total_confidence += confidence
            total_pages += 1

        processing_time = int((time.time() - start_time) * 1000)

        # optionally update each row's processing time
        results = self.db.query(OCRResult).filter(OCRResult.document_id == document_id).all()
        for r in results:
            r.processing_time = processing_time

        document.status = DocumentStatus.COMPLETED
        self.db.commit()

        avg_confidence = int(total_confidence / total_pages) if total_pages else 0

        return {
            "text": "\n".join(all_text),
            "confidence": avg_confidence,
            "pages": total_pages,
            "processing_time": processing_time
        }

    async def get_result(self, document_id: int) -> dict:
        results = self.db.query(OCRResult).filter(
            OCRResult.document_id == document_id
        ).order_by(OCRResult.page_number).all()

        if not results:
            return None

        return {
            "document_id": document_id,
            "results": [
                {
                    "page": r.page_number,
                    "text": r.extracted_text,
                    "confidence": r.confidence_score
                }
                for r in results
            ]
        }

    async def reprocess_document(self, document_id: int) -> dict:
        self.db.query(OCRResult).filter(OCRResult.document_id == document_id).delete()
        self.db.commit()
        return await self.process_document(document_id)

    def _ocr_image(self, file_path: str):
        image = Image.open(file_path)
        text = pytesseract.image_to_string(image)

        data = pytesseract.image_to_data(image, output_type=pytesseract.Output.DICT)
        confs = [int(c) for c in data["conf"] if str(c).isdigit() and int(c) >= 0]
        confidence = int(sum(confs) / len(confs)) if confs else 0

        return [(1, text, confidence)]

    def _ocr_pdf(self, file_path: str):
        try:
            poppler_path = getattr(settings, "POPPLER_PATH", None)
            images = convert_from_path(file_path, poppler_path=poppler_path)
        except Exception as e:
            # Fallback if poppler is missing
            return [(1, f"[OCR failed or Poppler missing: {str(e)}]", 0)]

        pages = []
        for idx, image in enumerate(images, start=1):
            text = pytesseract.image_to_string(image)
            data = pytesseract.image_to_data(image, output_type=pytesseract.Output.DICT)
            confs = [int(c) for c in data["conf"] if str(c).isdigit() and int(c) >= 0]
            confidence = int(sum(confs) / len(confs)) if confs else 0
            pages.append((idx, text, confidence))

        return pages

    def _extract_text_pdf(self, file_path: str):
        try:
            from pypdf import PdfReader
            reader = PdfReader(file_path)
            pages = []
            for idx, page in enumerate(reader.pages, start=1):
                text = page.extract_text() or ""
                pages.append((idx, text, 100)) # 100 confidence for direct extraction
            return pages
        except Exception:
            return [(1, "", 0)]

    def _extract_word(self, file_path: str):
        try:
            text = docx2txt.process(file_path)
            return [(1, text, 100)] # 100 confidence for direct extraction
        except Exception as e:
            return [(1, f"[Word extraction failed: {str(e)}]", 0)]
    def _extract_excel(self, file_path: str):
        try:
            # Read all sheets into a dictionary of DataFrames
            dfs = pd.read_excel(file_path, sheet_name=None)
            all_text = []
            for sheet_name, df in dfs.items():
                all_text.append(f"--- Sheet: {sheet_name} ---")
                # Drop fully empty rows/columns to reduce noise
                df = df.dropna(how='all').dropna(axis=1, how='all')
                if not df.empty:
                    # Convert to string to avoid float weirdness
                    df_str = df.to_string(index=False)
                    all_text.append(df_str)
            
            text = "\n\n".join(all_text)
            return [(1, text, 100)]
        except Exception as e:
            return [(1, f"[Excel extraction failed: {str(e)}]", 0)]