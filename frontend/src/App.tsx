

import { useEffect, useState } from "react";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Code2,
  FileCode2,
  History,
  LayoutDashboard,
  Loader2,
  Play,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trash2,
  BarChart3,
  Download,
} from "lucide-react";
import "./App.css";

type Finding = {
  type: string;
  severity: string;
  line?: number;
  message: string;
  suggestion?: string;
  explanation?: string;
};

type Fix = {
  type: string;
  line: number;
  original_code: string;
  suggested_fix: string;
  automatic: boolean;
};

type AnalysisResult = {
  language: string;
  summary: string;
  issues_found: number;
  findings: Finding[];
  fixes?: Fix[];
  maintainability_score?: number;
};

type AnalysisRecord = {
  id: number;
  language: string;
  status: string;
  result: AnalysisResult | null;
};

const API_URL = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"
).replace(/\/$/, "");

const starterCode = `import os
def calculate_total(items=[]):
    try:
        total = 0
        for item in items:
            total += item
        return total == True
    except:
        return None
print(calculate_total([10, 20, 30]))`;

const javaStarterCode = `import java.util.ArrayList;

public class Main {
    public static void main(String[] args) {
        ArrayList<Integer> numbers = new ArrayList<>();
        numbers.add(10);
        numbers.add(20);
        numbers.add(30);

        System.out.println(numbers);
    }
}`;

function getDisplayStatus(record: AnalysisRecord) {
  if (record.status === "completed" || record.result !== null) {
    return "Completed";
  }
  return "Incomplete";
}

function getScoreColor(score: number) {
  if (score >= 80) return "score-good";
  if (score >= 50) return "score-medium";
  return "score-low";
}

function getSeverityCounts(findings: Finding[]) {
  return {
    high: findings.filter((finding) =>
      ["high", "error"].includes(finding.severity.toLowerCase())
    ).length,
    medium: findings.filter((finding) =>
      ["medium", "warning"].includes(finding.severity.toLowerCase())
    ).length,
    low: findings.filter(
      (finding) =>
        !["high", "error", "medium", "warning"].includes(
          finding.severity.toLowerCase()
        )
    ).length,
    total: findings.length,
  };
}

function App() {
  const [code, setCode] = useState(starterCode);
  const [language, setLanguage] = useState("python");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [history, setHistory] = useState<AnalysisRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("analysis");
  const [apiOnline, setApiOnline] = useState(false);

  const changeLanguage = (nextLanguage: string) => {
    setLanguage(nextLanguage);
    setCode(nextLanguage === "java" ? javaStarterCode : starterCode);
    setResult(null);
    setError("");
  };

  const loadHistory = async () => {
    setHistoryLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/analyses`);

      if (!response.ok) {
        throw new Error("Unable to load analysis history");
      }

      const data = await response.json();
      setHistory(data);
    } catch {
      setHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    const checkAPI = async () => {
      try {
        const response = await fetch(`${API_URL}/api/health`);
        setApiOnline(response.ok);
      } catch {
        setApiOnline(false);
      }
    };

    checkAPI();
    loadHistory();

    const interval = window.setInterval(checkAPI, 10000);

    return () => window.clearInterval(interval);
  }, []);

  const analyzeCode = async () => {
    if (!code.trim()) {
      setError(
        `Please enter some ${language === "java" ? "Java" : "Python"} code before analyzing.`
      );
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch(`${API_URL}/api/analyses`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          language,
          source_code: code,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Analysis failed");
      }

      setResult(data.result);
      await loadHistory();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not connect to the backend API."
      );
    } finally {
      setLoading(false);
    }
  };

  const clearEditor = () => {
    setCode("");
    setResult(null);
    setError("");
  };

  const loadSample = () => {
    setCode(language === "java" ? javaStarterCode : starterCode);
    setResult(null);
    setError("");
  };

  const severityClass = (severity: string) => {
    const value = severity.toLowerCase();

    if (value === "high" || value === "error") {
      return "severity-high";
    }

    if (value === "medium" || value === "warning") {
      return "severity-medium";
    }

    return "severity-low";
  };

  const openHistoryRecord = (record: AnalysisRecord) => {
    setResult(record.result);
    setLanguage(record.language);
    setActiveTab("analysis");
  };

  // PDF REPORT EXPORT
  const downloadPDFReport = async () => {
    if (!result) return;
    const jsPDF = (await import("jspdf")).default;
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 20;
    const contentWidth = pageWidth - margin * 2;

    const counts = getSeverityCounts(result.findings);

    let y = 20;

    const addPageIfNeeded = (requiredHeight: number) => {
      if (y + requiredHeight > pageHeight - margin) {
        doc.addPage();
        y = 20;
      }
    };

    doc.setFillColor(35, 28, 65);
    doc.rect(0, 0, pageWidth, 42, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text("CodeDoctor AI", margin, 19);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text("Code Analysis Report", margin, 29);

    doc.setFontSize(9);
    doc.text(
      new Date().toLocaleString(),
      pageWidth - margin,
      29,
      { align: "right" }
    );

    y = 55;
    doc.setTextColor(35, 35, 45);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text("Analysis Overview", margin, y);
    y += 10;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);

    const details = [
      `Programming Language: ${result.language}`,
      `Total Findings: ${result.findings.length}`,
      `Maintainability Score: ${result.maintainability_score ?? "Not available"}/100`,
    ];

    details.forEach((detail) => {
      doc.text(detail, margin, y);
      y += 7;
    });

    y += 4;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text("Severity Breakdown", margin, y);
    y += 10;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);

    doc.text(`High: ${counts.high}`, margin, y);
    doc.text(`Medium: ${counts.medium}`, margin + 55, y);
    doc.text(`Low: ${counts.low}`, margin + 115, y);

    y += 15;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text("Analysis Summary", margin, y);
    y += 8;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);

    const summaryLines = doc.splitTextToSize(
      result.summary || "No summary available.",
      contentWidth
    );

    addPageIfNeeded(summaryLines.length * 5 + 10);
    doc.text(summaryLines, margin, y);
    y += summaryLines.length * 5 + 12;

    addPageIfNeeded(20);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text("Detailed Findings", margin, y);
    y += 10;

    if (result.findings.length === 0) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text("No issues detected. Great job!", margin, y);
    }

    result.findings.forEach((finding, index) => {
      const findingText = [
        `${index + 1}. ${finding.type}`,
        `Severity: ${finding.severity}`,
        `Description: ${finding.message}`,
        `Line: ${finding.line ?? "Not specified"}`,
        ...(finding.suggestion ? [`Suggested Fix: ${finding.suggestion}`] : []),
        ...(finding.explanation ? [`Why this matters: ${finding.explanation}`] : []),
      ];

      const wrappedLines = findingText.flatMap((line) =>
        doc.splitTextToSize(line, contentWidth)
      );

      const blockHeight = wrappedLines.length * 5 + 8;

      addPageIfNeeded(blockHeight);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text(wrappedLines[0], margin, y);
      y += 5;

      doc.setFont("helvetica", "normal");

      wrappedLines.slice(1).forEach((line) => {
        doc.text(line, margin, y);
        y += 5;
      });

      y += 6;
    });

    // Suggested fixes in PDF
    if (result.fixes && result.fixes.length > 0) {
      addPageIfNeeded(20);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.text("Suggested Fixes", margin, y);
      y += 10;

      result.fixes.forEach((fix, index) => {
        const fixText = [
          `${index + 1}. ${fix.type} (Line ${fix.line})`,
          `Original Code: ${fix.original_code}`,
          `Recommendation: ${fix.suggested_fix}`,
          "Recommendation only; original code was not changed.",
        ];

        const wrappedLines = fixText.flatMap((line) =>
          doc.splitTextToSize(line, contentWidth)
        );

        addPageIfNeeded(wrappedLines.length * 5 + 8);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);

        wrappedLines.forEach((line) => {
          doc.text(line, margin, y);
          y += 5;
        });

        y += 5;
      });
    }

    const pageCount = doc.getNumberOfPages();

    for (let page = 1; page <= pageCount; page++) {
      doc.setPage(page);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(130, 130, 140);

      doc.text(
        "Generated by CodeDoctor AI | Static Analysis Report",
        margin,
        pageHeight - 10
      );

      doc.text(
        `Page ${page} of ${pageCount}`,
        pageWidth - margin,
        pageHeight - 10,
        { align: "right" }
      );
    }

    doc.save("CodeDoctor-Analysis-Report.pdf");
  };

  // Dashboard statistics
  const totalIssues = history.reduce(
    (total, record) => total + (record.result?.issues_found || 0),
    0
  );

  const allFindings = history.flatMap(
    (record) => record.result?.findings ?? []
  );

  const qualityStats = getSeverityCounts(allFindings);

  const pythonAnalyses = history.filter(
    (record) => record.language.toLowerCase() === "python"
  );

  const javaAnalyses = history.filter(
    (record) => record.language.toLowerCase() === "java"
  );

  const pythonIssues = pythonAnalyses.reduce(
    (total, record) => total + (record.result?.issues_found || 0),
    0
  );

  const javaIssues = javaAnalyses.reduce(
    (total, record) => total + (record.result?.issues_found || 0),
    0
  );

  const qualityCounts = getSeverityCounts(result?.findings ?? []);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Code2 size={23} />
          </div>
          <div>
            <h2>CodeDoctor</h2>
            <span>AI CODE INTELLIGENCE</span>
          </div>
        </div>

        <div className="sidebar-section">
          <p className="sidebar-label">WORKSPACE</p>

          <button
            className={`nav-item ${activeTab === "analysis" ? "active" : ""}`}
            onClick={() => setActiveTab("analysis")}
          >
            <LayoutDashboard size={18} />
            <span>Code Analysis</span>
          </button>

          <button
            className={`nav-item ${activeTab === "history" ? "active" : ""}`}
            onClick={() => setActiveTab("history")}
          >
            <History size={18} />
            <span>Analysis History</span>
            <span className="nav-count">{history.length}</span>
          </button>

          <button
            className={`nav-item ${activeTab === "quality" ? "active" : ""}`}
            onClick={() => setActiveTab("quality")}
          >
            <Activity size={18} />
            <span>Code Quality</span>
          </button>
        </div>

        <div className="sidebar-section">
          <p className="sidebar-label">TOOLS</p>

          <div className="nav-item disabled">
            <ShieldCheck size={18} />
            <span>Security Scanner</span>
            <span className="coming-soon">SOON</span>
          </div>
        </div>

        <div className="sidebar-bottom">
          <div className="connection-card">
            <div className="connection-heading">
              <span
                className={`status-dot ${apiOnline ? "online" : "offline"}`}
              />
              <span>Backend API</span>
              <strong>{apiOnline ? "Online" : "Offline"}</strong>
            </div>

            <p>
              {apiOnline
                ? "Connected to analysis service"
                : "Waiting for backend connection"}
            </p>
          </div>

          <div className="profile">
            <div className="profile-avatar">CD</div>
            <div className="profile-info">
              <strong>CodeDoctor User</strong>
              <span>Developer workspace</span>
            </div>
            <Settings size={17} className="profile-settings" />
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-separator">/</span>
            <strong>
              {activeTab === "analysis"
                ? "Code Analysis"
                : activeTab === "history"
                  ? "Analysis History"
                  : "Code Quality"}
            </strong>
          </div>

          <div className="topbar-right">
            <div className="topbar-status">
              <span
                className={`status-dot ${apiOnline ? "online" : "offline"}`}
              />
              {apiOnline ? "All systems operational" : "API disconnected"}
            </div>
            <div className="topbar-avatar">CD</div>
          </div>
        </header>

        {activeTab === "analysis" ? (
          <div className="page-content">
            <section className="welcome-section">
              <div>
                <div className="eyebrow">
                  <Sparkles size={14} />
                  INTELLIGENT CODE ANALYSIS
                </div>

                <h1>Find issues before they become problems.</h1>

                <p>
                  Analyze your code, identify common programming issues,
                  and understand what needs improvement.
                </p>
              </div>

              <div className="welcome-icon">
                <Code2 size={36} />
              </div>
            </section>

            <section className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon purple">
                  <FileCode2 size={20} />
                </div>
                <div className="stat-details">
                  <span>Total Analyses</span>
                  <strong>{history.length}</strong>
                  <small>Saved analysis records</small>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon orange">
                  <AlertCircle size={20} />
                </div>
                <div className="stat-details">
                  <span>Issues Detected</span>
                  <strong>{totalIssues}</strong>
                  <small>Across saved analyses</small>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon green">
                  <CheckCircle2 size={20} />
                </div>
                <div className="stat-details">
                  <span>API Status</span>
                  <strong className="status-value">
                    {apiOnline ? "Online" : "Offline"}
                  </strong>
                  <small>Backend connectivity</small>
                </div>
              </div>
            </section>

            <section className="workspace-grid">
              <div className="editor-panel panel">
                <div className="panel-heading">
                  <div>
                    <div className="panel-title">
                      <Terminal size={18} />
                      <h2>Code Editor</h2>
                    </div>
                    <p>Paste or write your source code below.</p>
                  </div>

                  <div className="editor-actions">
                    <button className="small-button" onClick={loadSample}>
                      <RefreshCw size={14} />
                      Sample
                    </button>

                    <button className="small-button" onClick={clearEditor}>
                      <Trash2 size={14} />
                      Clear
                    </button>
                  </div>
                </div>

                <div className="editor-toolbar">
                  <div className="language-selector">
                    <span className="python-symbol">
                      {language === "java" ? "Ja" : "Py"}
                    </span>

                    <select
                      value={language}
                      onChange={(event) => changeLanguage(event.target.value)}
                      aria-label="Select programming language"
                      style={{
                        background: "transparent",
                        color: "inherit",
                        border: "none",
                        outline: "none",
                        font: "inherit",
                        cursor: "pointer",
                      }}
                    >
                      <option value="python">Python</option>
                      <option value="java">Java</option>
                    </select>

                    <ChevronDown size={14} />
                  </div>

                  <span className="editor-file">
                    {language === "java" ? "Main.java" : "main.py"}
                  </span>

                  <span className="editor-line-count">
                    {code.split("\n").length} lines
                  </span>
                </div>

                <div className="code-editor">
                  <div className="line-numbers">
                    {code.split("\n").map((_, index) => (
                      <div key={index}>{index + 1}</div>
                    ))}
                  </div>

                  <textarea
                    value={code}
                    onChange={(event) => setCode(event.target.value)}
                    spellCheck={false}
                    placeholder={`Write or paste your ${
                      language === "java" ? "Java" : "Python"
                    } code here...`}
                    aria-label={`${language === "java" ? "Java" : "Python"} code editor`}
                  />
                </div>

                <div className="editor-footer">
                  <span>
                    <span className="status-dot online" />
                    {language === "java" ? "Java" : "Python"} static analysis
                  </span>
                  <span>Maximum 50,000 characters</span>
                </div>

                <div className="analyze-section">
                  {error && (
                    <div className="error-message">
                      <AlertCircle size={16} />
                      {error}
                    </div>
                  )}

                  <div className="safe-note">
                    <ShieldCheck size={16} />
                    Your code is analyzed statically. It is not executed.
                  </div>

                  <button
                    className="analyze-button"
                    onClick={analyzeCode}
                    disabled={loading || !apiOnline}
                  >
                    {loading ? (
                      <>
                        <Loader2 size={18} className="spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Play size={17} />
                        Analyze Code
                      </>
                    )}
                  </button>

                  {!apiOnline && (
                    <p className="offline-note">
                      Start the backend server to enable code analysis.
                    </p>
                  )}
                </div>
              </div>

              <div className="results-panel panel">
                <div className="panel-heading">
                  <div>
                    <div className="panel-title">
                      <Activity size={18} />
                      <h2>Analysis Results</h2>
                    </div>
                    <p>Issues and recommendations</p>
                  </div>

                  {result && (
                    <button
                      className="download-report-btn"
                      onClick={downloadPDFReport}
                      type="button"
                    >
                      <Download size={16} />
                      Download PDF
                    </button>
                  )}
                </div>

                {!result ? (
                  <div className="empty-results">
                    <div className="empty-icon">
                      <Sparkles size={27} />
                    </div>
                    <h3>Ready to analyze</h3>
                    <p>
                      Run your first analysis to see detected issues,
                      severity levels, and code recommendations here.
                    </p>
                    <div className="empty-tip">
                      <ShieldCheck size={15} />
                      Static analysis only. No code execution.
                    </div>
                  </div>
                ) : (
                  <div className="results-content">
                    {result.maintainability_score !== undefined && (
                      <div className="maintainability-card">
                        <div className="maintainability-heading">
                          <div>
                            <strong>Maintainability Score</strong>
                            <p>Estimated code maintainability</p>
                          </div>

                          <span
                            className={`maintainability-value ${getScoreColor(
                              result.maintainability_score
                            )}`}
                          >
                            {result.maintainability_score}/100
                          </span>
                        </div>

                        <div className="score-track">
                          <div
                            className={`score-fill ${getScoreColor(
                              result.maintainability_score
                            )}`}
                            style={{
                              width: `${Math.max(
                                0,
                                Math.min(100, result.maintainability_score)
                              )}%`,
                            }}
                          />
                        </div>

                        <span className="score-description">
                          {result.maintainability_score >= 80
                            ? "Good maintainability"
                            : result.maintainability_score >= 50
                              ? "Needs some improvement"
                              : "Needs significant improvement"}
                        </span>
                      </div>
                    )}

                    <div className="quality-overview">
                      <div className="quality-heading">
                        <div>
                          <h3>Code Quality Overview</h3>
                          <p>Breakdown of detected issues</p>
                        </div>
                        <Activity size={20} />
                      </div>

                      <div className="quality-metrics">
                        <div className="quality-metric">
                          <span className="quality-dot high-dot" />
                          <span>High</span>
                          <strong>{qualityCounts.high}</strong>
                        </div>

                        <div className="quality-metric">
                          <span className="quality-dot medium-dot" />
                          <span>Medium</span>
                          <strong>{qualityCounts.medium}</strong>
                        </div>

                        <div className="quality-metric">
                          <span className="quality-dot low-dot" />
                          <span>Low</span>
                          <strong>{qualityCounts.low}</strong>
                        </div>

                        <div className="quality-metric total-metric">
                          <span>Total Findings</span>
                          <strong>{qualityCounts.total}</strong>
                        </div>
                      </div>
                    </div>

                    <div className="result-summary">
                      <div className="summary-number">
                        {result.issues_found}
                      </div>
                      <div>
                        <strong>
                          {result.issues_found === 0
                            ? "No issues detected"
                            : "Issues detected"}
                        </strong>
                        <p>{result.summary}</p>
                      </div>
                    </div>

                    <div className="findings-heading">
                      <h3>Findings</h3>
                      <span>{result.findings.length} results</span>
                    </div>

                    {result.findings.length === 0 ? (
                      <div className="no-findings">
                        <CheckCircle2 size={20} />
                        No findings returned by the analyzer.
                      </div>
                    ) : (
                      <div className="findings-list">
                        {result.findings.map((finding, index) => (
                          <div className="finding-card" key={index}>
                            <div className="finding-top">
                              <strong>{finding.type}</strong>
                              <span
                                className={`severity-tag ${severityClass(
                                  finding.severity
                                )}`}
                              >
                                {finding.severity}
                              </span>
                            </div>

                            <p>{finding.message}</p>

                            {finding.line !== undefined && (
                              <span className="finding-line">
                                Line {finding.line}
                              </span>
                            )}

                            {finding.suggestion && (
                              <div className="fix-suggestion">
                                <strong>Suggested Fix</strong>
                                <p>{finding.suggestion}</p>
                              </div>
                            )}

                            {finding.explanation && (
                              <div className="fix-explanation">
                                <strong>Why this matters</strong>
                                <p>{finding.explanation}</p>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* SUGGESTED FIXES */}
                    {result.fixes && result.fixes.length > 0 && (
                      <div className="suggested-fixes-section">
                        <div className="findings-heading">
                          <h3>Suggested Fixes</h3>
                          <div className="fix-coverage">
  <div>
    <strong>{result.fixes?.length ?? 0}</strong>
    <span>Recommendations available</span>
  </div>

  <div>
    <strong>
      {Math.max(
        0,
        result.findings.length - (result.fixes?.length ?? 0)
      )}
    </strong>
    <span>Without recommendations</span>
  </div>

  <div>
    <strong>
      {result.findings.length > 0
        ? Math.round(
            ((result.fixes?.length ?? 0) / result.findings.length) * 100
          )
        : 0}%
    </strong>
    <span>Fix coverage</span>
  </div>
</div>
                          <span>
                            {result.fixes.length} recommendations
                          </span>
                        </div>

                        <div className="suggested-fixes-list">
                          {result.fixes.map((fix, index) => (
                            <div
                              className="suggested-fix-card"
                              key={`${fix.type}-${fix.line}-${index}`}
                            >
                              <div className="finding-top">
                                <strong>{fix.type}</strong>
                                <span className="finding-line">
                                  Line {fix.line}
                                </span>
                              </div>

                              <div className="fix-original-code">
                                <strong>Original Code</strong>
                                <pre>{fix.original_code}</pre>
                              </div>

                              <div className="fix-suggestion">
                                <strong>Recommended Change</strong>
                                <p>{fix.suggested_fix}</p>
                              </div>

                              <span className="fix-status">
                                {fix.automatic
                                  ? "Automatic fix available"
                                  : "Recommendation only — original code is unchanged."}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>

            <section className="recent-panel panel">
              <div className="recent-heading">
                <div>
                  <h2>Recent Analyses</h2>
                  <p>Your latest saved code analysis records.</p>
                </div>

                <button
                  className="text-button"
                  onClick={() => setActiveTab("history")}
                >
                  View all <span>→</span>
                </button>
              </div>

              {historyLoading ? (
                <div className="history-empty">
                  <Loader2 size={18} className="spin" />
                  Loading history...
                </div>
              ) : history.length === 0 ? (
                <div className="history-empty">
                  No analysis records yet. Analyze code to create your first
                  record.
                </div>
              ) : (
                <div className="recent-list">
                  {history.slice(0, 4).map((record) => (
                    <button
                      className="recent-row"
                      key={record.id}
                      onClick={() => openHistoryRecord(record)}
                    >
                      <div className="recent-file-icon">
                        <FileCode2 size={18} />
                      </div>

                      <div className="recent-info">
                        <strong>
                          Analysis #{record.id} · {record.language}
                        </strong>
                        <span>
                          {record.result?.issues_found ?? 0} issues detected
                        </span>
                      </div>

                      <span className="recent-status">
                        {getDisplayStatus(record) === "Completed" ? (
                          <CheckCircle2 size={15} />
                        ) : (
                          <AlertCircle size={15} />
                        )}
                        {getDisplayStatus(record)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : activeTab === "history" ? (
          <div className="page-content">
            <section className="history-page-heading">
              <div className="eyebrow">
                <Clock3 size={14} />
                YOUR WORKSPACE
              </div>
              <h1>Analysis History</h1>
              <p>Review previously saved code analysis results.</p>
            </section>

            <section className="panel history-page-panel">
              <div className="recent-heading">
                <div>
                  <h2>Saved Analyses</h2>
                  <p>{history.length} records available</p>
                </div>

                <button className="small-button" onClick={loadHistory}>
                  <RefreshCw size={14} />
                  Refresh
                </button>
              </div>

              {historyLoading ? (
                <div className="history-empty">
                  <Loader2 size={18} className="spin" />
                  Loading history...
                </div>
              ) : history.length === 0 ? (
                <div className="history-empty">
                  No saved analyses found. Go to Code Analysis and analyze
                  your first program.
                </div>
              ) : (
                <div className="history-table">
                  <div className="history-table-header">
                    <span>ANALYSIS</span>
                    <span>LANGUAGE</span>
                    <span>ISSUES</span>
                    <span>STATUS</span>
                    <span>ACTION</span>
                  </div>

                  {history.map((record) => (
                    <div className="history-table-row" key={record.id}>
                      <strong>Analysis #{record.id}</strong>
                      <span>{record.language}</span>
                      <span>{record.result?.issues_found ?? 0}</span>

                      <span className="table-status">
                        {getDisplayStatus(record) === "Completed" ? (
                          <CheckCircle2 size={14} />
                        ) : (
                          <AlertCircle size={14} />
                        )}
                        {getDisplayStatus(record)}
                      </span>

                      <button
                        className="view-result-button"
                        onClick={() => openHistoryRecord(record)}
                        disabled={!record.result}
                      >
                        View result
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : (
          <div className="page-content">
            <section className="history-page-heading">
              <div className="eyebrow">
                <BarChart3 size={14} />
                CODE INSIGHTS
              </div>

              <h1>Code Quality Dashboard</h1>

              <p>
                Understand code issues and review the quality of your saved
                Python and Java analyses.
              </p>
            </section>

            <section className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon purple">
                  <FileCode2 size={20} />
                </div>
                <div className="stat-details">
                  <span>Total Analyses</span>
                  <strong>{history.length}</strong>
                  <small>All saved records</small>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon orange">
                  <AlertCircle size={20} />
                </div>
                <div className="stat-details">
                  <span>Total Findings</span>
                  <strong>{qualityStats.total}</strong>
                  <small>Across saved analyses</small>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon green">
                  <CheckCircle2 size={20} />
                </div>
                <div className="stat-details">
                  <span>Clean Analyses</span>
                  <strong>
                    {
                      history.filter(
                        (record) =>
                          record.result &&
                          record.result.issues_found === 0
                      ).length
                    }
                  </strong>
                  <small>Analyses with zero issues</small>
                </div>
              </div>
            </section>

            <section className="panel">
              <div className="recent-heading">
                <div>
                  <h2>Severity Breakdown</h2>
                  <p>Findings grouped by severity across saved analyses.</p>
                </div>
                <Activity size={21} />
              </div>

              <div className="quality-metrics">
                <div className="quality-metric">
                  <span className="quality-dot high-dot" />
                  <span>High Severity</span>
                  <strong>{qualityStats.high}</strong>
                </div>

                <div className="quality-metric">
                  <span className="quality-dot medium-dot" />
                  <span>Medium Severity</span>
                  <strong>{qualityStats.medium}</strong>
                </div>

                <div className="quality-metric">
                  <span className="quality-dot low-dot" />
                  <span>Low Severity</span>
                  <strong>{qualityStats.low}</strong>
                </div>

                <div className="quality-metric total-metric">
                  <span>Total Findings</span>
                  <strong>{qualityStats.total}</strong>
                </div>
              </div>
            </section>

            <section className="panel">
              <div className="recent-heading">
                <div>
                  <h2>Language Comparison</h2>
                  <p>Analysis records and findings by programming language.</p>
                </div>
                <Code2 size={21} />
              </div>

              <div className="quality-metrics">
                <div className="quality-metric">
                  <span>Python Analyses</span>
                  <strong>{pythonAnalyses.length}</strong>
                  <small>{pythonIssues} findings</small>
                </div>

                <div className="quality-metric">
                  <span>Java Analyses</span>
                  <strong>{javaAnalyses.length}</strong>
                  <small>{javaIssues} findings</small>
                </div>
              </div>
            </section>

            <section className="panel">
              <div className="recent-heading">
                <div>
                  <h2>Recent Quality Results</h2>
                  <p>Open a saved analysis to inspect its findings.</p>
                </div>

                <button
                  className="small-button"
                  onClick={loadHistory}
                  disabled={historyLoading}
                >
                  {historyLoading ? (
                    <Loader2 size={14} className="spin" />
                  ) : (
                    <RefreshCw size={14} />
                  )}
                  Refresh
                </button>
              </div>

              {history.length === 0 ? (
                <div className="history-empty">
                  No saved analyses yet. Analyze Python or Java code to see
                  quality results here.
                </div>
              ) : (
                <div className="recent-list">
                  {history.slice(0, 8).map((record) => {
                    const counts = getSeverityCounts(
                      record.result?.findings ?? []
                    );

                    return (
                      <div className="recent-row" key={record.id}>
                        <div className="recent-file-icon">
                          <FileCode2 size={18} />
                        </div>

                        <div className="recent-info">
                          <strong>
                            Analysis #{record.id} · {record.language}
                          </strong>
                          <span>
                            {counts.high} High · {counts.medium} Medium ·{" "}
                            {counts.low} Low
                          </span>
                        </div>

                        <button
                          className="view-result-button"
                          onClick={() => openHistoryRecord(record)}
                          disabled={!record.result}
                        >
                          View result
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
