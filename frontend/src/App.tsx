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
} from "lucide-react";
import "./App.css";

type Finding = {
  type: string;
  severity: string;
  line?: number;
  message: string;
};

type AnalysisResult = {
  language: string;
  summary: string;
  issues_found: number;
  findings: Finding[];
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

function getDisplayStatus(record: AnalysisRecord) {
  if (record.status === "completed" || record.result !== null) {
    return "Completed";
  }
  return "Incomplete";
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
      setError("Please enter some Python code before analyzing.");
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
    setCode(starterCode);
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

  const totalIssues = history.reduce(
    (total, record) => total + (record.result?.issues_found || 0),
    0
  );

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
            className={`nav-item ${
              activeTab === "analysis" ? "active" : ""
            }`}
            onClick={() => setActiveTab("analysis")}
          >
            <LayoutDashboard size={18} />
            <span>Code Analysis</span>
          </button>

          <button
            className={`nav-item ${
              activeTab === "history" ? "active" : ""
            }`}
            onClick={() => setActiveTab("history")}
          >
            <History size={18} />
            <span>Analysis History</span>
            <span className="nav-count">{history.length}</span>
          </button>
        </div>

        <div className="sidebar-section">
          <p className="sidebar-label">TOOLS</p>

          <div className="nav-item disabled">
            <ShieldCheck size={18} />
            <span>Security Scanner</span>
            <span className="coming-soon">SOON</span>
          </div>

          <div className="nav-item disabled">
            <Activity size={18} />
            <span>Code Quality</span>
            <span className="coming-soon">SOON</span>
          </div>
        </div>

        <div className="sidebar-bottom">
          <div className="connection-card">
            <div className="connection-heading">
              <span
                className={`status-dot ${
                  apiOnline ? "online" : "offline"
                }`}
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
                : "Analysis History"}
            </strong>
          </div>

          <div className="topbar-right">
            <div className="topbar-status">
              <span
                className={`status-dot ${
                  apiOnline ? "online" : "offline"
                }`}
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
                    <span className="python-symbol">Py</span>
                    <span>Python</span>
                    <ChevronDown size={14} />
                  </div>

                  <span className="editor-file">main.py</span>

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
                    placeholder="Write or paste your Python code here..."
                    aria-label="Python code editor"
                  />
                </div>

                <div className="editor-footer">
                  <span>
                    <span className="status-dot online" />
                    Python static analysis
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
                    <span className="result-badge">Completed</span>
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
                          </div>
                        ))}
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
        ) : (
          <div className="page-content">
            <section className="history-page-heading">
              <div className="eyebrow">
                <Clock3 size={14} />
                YOUR WORKSPACE
              </div>

              <h1>Analysis History</h1>

              <p>
                Review previously saved code analysis results.
              </p>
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
                  your first Python program.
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
        )}
      </main>
    </div>
  );
}

export default App;