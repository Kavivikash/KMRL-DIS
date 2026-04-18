import React, { useState, useEffect } from "react";
import { documentService } from "../services/api";
import "../styles/Dashboard.css";

function Dashboard() {
  const [stats, setStats] = useState({
    total: 0,
    processing: 0,
    completed: 0,
    failed: 0,
  });

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const response = await documentService.getDocuments(0, 1000);
      const docs = response.documents || [];

      const total = response.total || docs.length;
      const processing = docs.filter((d) =>
        ["uploaded", "processing"].includes(d.status),
      ).length;
      const completed = docs.filter((d) => d.status === "completed").length;
      const failed = docs.filter((d) => d.status === "failed").length;

      setStats({
        total,
        processing,
        completed,
        failed,
      });
    } catch (error) {
      console.error("Error loading stats:", error);
    }
  };

  return (
    <div className="dashboard">
      <h2>Dashboard</h2>
      <div className="stats-grid">
        <div className="stat-card">
          <h3>Total Documents</h3>
          <p className="stat-value">{stats.total}</p>
        </div>
        <div className="stat-card">
          <h3>Processing</h3>
          <p className="stat-value">{stats.processing}</p>
        </div>
        <div className="stat-card">
          <h3>Completed</h3>
          <p className="stat-value">{stats.completed}</p>
        </div>
        <div className="stat-card">
          <h3>Failed</h3>
          <p className="stat-value">{stats.failed}</p>
        </div>
      </div>
      <div
        className="dashboard-info"
        style={{
          marginTop: "30px",
          backgroundColor: "#f9f9f9",
          padding: "20px",
          borderRadius: "8px",
          borderLeft: "5px solid #1976d2",
        }}
      >
        <h3>About KMRL Document Automation</h3>
        <p>
          Kochi Metro Rail Limited (KMRL) manages thousands of operational
          diagrams, contracts, maintenance logs, and project reports on a daily
          basis. Previously, employees struggled with navigating across hundreds
          of on-premise physical folders and disparate shared drives simply to
          find a single vendor agreement or specific technical schema.
        </p>
        <p>
          This Intelligent Document Automation System resolves this by serving
          as a centralized, AI-powered hub. Simply upload your physical scans,
          PDF blueprints, or Word documents—our system automatically reads the
          files using OCR, categorizes them, extracts intelligent metadata, and
          makes them instantly searchable and accessible from anywhere within
          the organization!
        </p>
      </div>
    </div>
  );
}

export default Dashboard;
