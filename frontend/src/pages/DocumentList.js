import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { documentService } from "../services/api";
import "../styles/DocumentList.css";

function DocumentList() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    try {
      setLoading(true);
      const result = await documentService.getDocuments();
      setDocuments(result.documents || []);
    } catch (err) {
      setError(err.message || "Error loading documents");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this document?")) {
      try {
        await documentService.deleteDocument(id);
        setDocuments((prevDocs) => prevDocs.filter((doc) => doc.id !== id));
      } catch (err) {
        alert(
          "Error deleting document: " +
            (err.response?.data?.detail || err.message),
        );
      }
    }
  };

  if (loading) {
    return <div className="loading">Loading documents...</div>;
  }

  if (error) {
    return <div className="error-message">{error}</div>;
  }

  return (
    <div className="document-list">
      <h2>Documents</h2>
      {documents.length === 0 ? (
        <p className="no-documents">
          No documents found. <Link to="/upload">Upload one now</Link>
        </p>
      ) : (
        <table className="documents-table">
          <thead>
            <tr>
              
              <th>Filename</th>
              <th>Type</th>
              <th>Status</th>
              <th>Upload Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {documents.map((doc) => (
              <tr key={doc.id}>
                
                <td>{doc.original_filename}</td>
                <td>{doc.file_type}</td>
                <td>
                  <span className={`status-badge status-${doc.status}`}>
                    {doc.status ? doc.status.charAt(0).toUpperCase() + doc.status.slice(1) : ""}
                  </span>
                </td>
                <td>{new Date(doc.upload_date).toLocaleString()}</td>
                <td>
                  <Link to={`/documents/${doc.id}`} className="action-badge action-view">View</Link> <a href={`http://localhost:8000/api/v1/storage/download/${doc.id}`} target="_blank" rel="noreferrer" className="action-badge action-open">Open</a> <button onClick={() => handleDelete(doc.id)} className="action-badge action-delete" style={{ fontFamily: "inherit", fontSize: "inherit" }}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default DocumentList;




