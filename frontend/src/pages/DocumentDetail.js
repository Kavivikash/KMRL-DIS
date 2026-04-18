import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import {
  documentService,
  ocrService,
  classificationService,
  metadataService,
} from "../services/api";
import "../styles/DocumentDetail.css";

function DocumentDetail() {
  const { id } = useParams();
  const [document, setDocument] = useState(null);
  const [ocr, setOcr] = useState(null);
  const [classification, setClassification] = useState(null);
  const [metadata, setMetadata] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadDocumentDetails();
  }, [id]);

  const loadDocumentDetails = async () => {
    try {
      setLoading(true);
      const docResult = await documentService.getDocument(id);
      setDocument(docResult);

      // Load additional details
      try {
        const ocrResult = await ocrService.getOCRResult(id);
        setOcr(ocrResult);
      } catch (err) {
        console.log("OCR results not available");
      }

      try {
        const classResult = await classificationService.getClassification(id);
        setClassification(classResult);
      } catch (err) {
        console.log("Classification not available");
      }

      try {
        const metaResult = await metadataService.getMetadata(id);
        setMetadata(metaResult);
      } catch (err) {
        console.log("Metadata not available");
      }
    } catch (err) {
      setError(err.message || "Error loading document details");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading document details...</div>;
  }

  if (error) {
    return <div className="error-message">{error}</div>;
  }

  if (!document) {
    return <div className="error-message">Document not found</div>;
  }

  return (
    <div className="document-detail">
      <div style={{ display: "flex", alignItems: "center", marginBottom: "20px", gap: "12px" }}><button onClick={() => window.history.back()} style={{ background: "none", border: "none", cursor: "pointer", color: "#333", padding: "8px", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "50%", transition: "all 0.2s ease" }} onMouseOver={(e) => { e.currentTarget.style.backgroundColor = "#f0f0f0"; e.currentTarget.style.transform = "translateX(-3px)"; }} onMouseOut={(e) => { e.currentTarget.style.backgroundColor = "transparent"; e.currentTarget.style.transform = "translateX(0)"; }} title="Go Back"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg></button><h2 style={{ margin: 0, padding: 0, lineHeight: 1 }}>Document Details</h2></div>
      <div style={{ marginBottom: "20px" }}>
        <a href={`http://localhost:8000/api/v1/storage/download/${document.id}`} target="_blank" rel="noreferrer" className="action-badge action-open" style={{ padding: "10px 15px", fontSize: "16px" }}>Open Original File</a>
      </div>

      <div style={{ display: "flex", gap: "20px", flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 400px" }}>
          <div className="detail-section">
            <h3>Basic Information</h3>
            <dl>
              
              <dt>Filename:</dt>
              <dd>{document.original_filename}</dd>
              <dt>File Type:</dt>
              <dd>{document.file_type}</dd>
              <dt>File Size:</dt>
              <dd>{document.file_size} bytes</dd>
              <dt>Status:</dt>
              <dd>
                <span className={`status-badge status-${document.status}`}>
                  {document.status}
                </span>
              </dd>
              <dt>Upload Date:</dt>
              <dd>{new Date(document.upload_date).toLocaleString()}</dd>
            </dl>
          </div>

          {classification && (
            <div className="detail-section">
              <h3>Classification</h3>
              <dl>
                <dt>Category:</dt>
                <dd>{classification.category}</dd>
                <dt>Subcategory:</dt>
                <dd>{classification.subcategory}</dd>
                <dt>Confidence:</dt>
                <dd>{classification.confidence}%</dd>
                <dt>Tags:</dt>
                <dd>{classification.tags?.join(", ")}</dd>
              </dl>
            </div>
          )}

          {metadata && (
            <div className="detail-section">
              <h3>Metadata</h3>
              <dl>
                {Object.entries(metadata.metadata || {}).map(([key, value]) => (
                  <React.Fragment key={key}>
                    <dt>{key}:</dt>
                    <dd>{JSON.stringify(value.value)}</dd>
                  </React.Fragment>
                ))}
              </dl>
            </div>
          )}
        </div>

        <div style={{ flex: "1 1 500px" }}>
          <div className="detail-section">
            <h3>File Preview</h3>
            {["word", "excel"].includes(document.file_type?.toLowerCase()) ? ( <div style={{ border: "1px solid #ddd", borderRadius: "4px", padding: "40px 20px", textAlign: "center", backgroundColor: "#f9f9f9" }}><h4 style={{ color: "#555" }}>Office Document</h4><p style={{ margin: "15px 0" }}>Browsers do not natively support embedding Word or Excel files.</p><a href={`http://localhost:8000/api/v1/storage/download/${document.id}`} target="_blank" rel="noreferrer" className="action-badge action-open" style={{ padding: "10px 20px", fontSize: "16px", marginTop: "10px" }}>Download / Open in Office</a></div> ) : ["pdf", "image"].includes(document.file_type?.toLowerCase()) ? ( <iframe src={`http://localhost:8000/api/v1/storage/download/${document.id}`} title="Document Preview" width="100%" height="500px" style={{ border: "1px solid #ddd", borderRadius: "4px" }} /> ) : ( <p>Preview not available for this file type.</p> )}
          </div>

          {ocr && (
            <div className="detail-section">
              <h3>Extracted Text</h3>
              <div
                className="ocr-text"
                style={{ maxHeight: "400px", overflowY: "auto" }}
              >
                {ocr.results?.map((result, idx) => (
                  <div key={idx} style={{ marginBottom: "15px" }}>
                    <h4
                      style={{
                        margin: "0 0 5px 0",
                        borderBottom: "1px solid #eee",
                        paddingBottom: "5px",
                      }}
                    >
                      Page {result.page}
                    </h4>
                    <p
                      style={{
                        whiteSpace: "pre-wrap",
                        margin: 0,
                        fontSize: "0.9em",
                      }}
                    >
                      {result.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default DocumentDetail;


