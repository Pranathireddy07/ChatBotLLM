import { useState, useEffect, useRef } from "react";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [disease, setDisease] = useState("");
  const [location, setLocation] = useState("");
  const [patientName, setPatientName] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [activeTab, setActiveTab] = useState("chat");
  const [lastPublications, setLastPublications] = useState([]);
  const [lastTrials, setLastTrials] = useState([]);
  const [lastStats, setLastStats] = useState(null);
  const [showSetup, setShowSetup] = useState(true);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userText = input.trim();
    setInput("");
    setLoading(true);
    setMessages((prev) => [...prev, { role: "user", content: userText }]);

    try {
      const res = await fetch(`${API_URL}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userText,
          sessionId: sessionId || undefined,
          disease: disease.trim() || undefined,
          location: location.trim() || undefined,
          patientName: patientName.trim() || undefined,
        }),
      });

      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error(e.error || `Server error ${res.status}`);
      }

      const data = await res.json();
      setMessages((prev) => [...prev, { role: "assistant", content: data.response || "No response." }]);
      if (data.sessionId) setSessionId(data.sessionId);
      setLastPublications(Array.isArray(data.publications) ? data.publications : []);
      setLastTrials(Array.isArray(data.trials) ? data.trials : []);
      if (data.stats) setLastStats(data.stats);
    } catch (err) {
      const msg = err.message.includes("fetch")
        ? "Cannot connect to backend. Make sure you ran npm run dev in the backend folder and it shows 'Server running on port 5000'."
        : `Error: ${err.message}`;
      setMessages((prev) => [...prev, { role: "assistant", content: "❌ " + msg }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const clearChat = async () => {
    try { if (sessionId) await fetch(`${API_URL}/history/${sessionId}`, { method: "DELETE" }); } catch (_) {}
    setMessages([]); setSessionId(null); setLastPublications([]); setLastTrials([]); setLastStats(null);
  };

  const formatMessage = (text) => {
    if (!text || typeof text !== "string") return "";
    return text
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/## (.*)/g, '<h3 class="msg-h3">$1</h3>')
      .replace(/### (.*)/g, '<h4 class="msg-h4">$1</h4>')
      .replace(/---/g, '<hr class="msg-hr"/>')
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em>$1</em>")
      .replace(/\[(\d+)\]/g, '<span class="cite-badge">[$1]</span>')
      .replace(/\n/g, "<br/>");
  };

  const quickQueries = [
    "Latest treatment for lung cancer",
    "Clinical trials for diabetes",
    "Top researchers in Alzheimer's disease",
    "Recent studies on heart disease",
    "Deep brain stimulation therapy",
    "Immunotherapy for breast cancer",
  ];

  return (
    <div className="app">
      <header className="header">
        <div className="header-left">
          <div className="logo">
            <span className="logo-icon">⚕</span>
            <span className="logo-text">uralink</span>
          </div>
          <span className="tagline">AI Medical Research Assistant</span>
        </div>
        <div className="header-right">
          {lastStats && (
            <div className="stats-badge">
              <span>📚 {(lastStats.pubmedCount || 0) + (lastStats.openalexCount || 0)} papers</span>
              <span>🔬 {lastStats.trialsCount || 0} trials</span>
            </div>
          )}
          <button className="clear-btn" onClick={clearChat}>New Chat</button>
        </div>
      </header>

      <div className="main-layout">
        <aside className={`sidebar ${showSetup ? "open" : "closed"}`}>
          <div className="sidebar-header">
            <h3>Patient Context</h3>
            <button className="toggle-btn" onClick={() => setShowSetup(!showSetup)}>
              {showSetup ? "←" : "→"}
            </button>
          </div>
          {showSetup && (
            <>
              <div className="form-group">
                <label>Patient Name (optional)</label>
                <input type="text" placeholder="e.g. John Smith" value={patientName} onChange={(e) => setPatientName(e.target.value)} />
              </div>
              <div className="form-group">
                <label>Disease / Condition</label>
                <input type="text" placeholder="e.g. Parkinson's disease" value={disease} onChange={(e) => setDisease(e.target.value)} />
                <small>Expands your search queries automatically</small>
              </div>
              <div className="form-group">
                <label>Location (optional)</label>
                <input type="text" placeholder="e.g. Toronto, Canada" value={location} onChange={(e) => setLocation(e.target.value)} />
              </div>
              <div className="quick-queries">
                <label>Quick Queries</label>
                {quickQueries.map((q, i) => (
                  <button key={i} className="quick-btn" onClick={() => setInput(q)}>{q}</button>
                ))}
              </div>
              {sessionId && <div className="session-info"><small>✅ Session active</small><small>Context remembered</small></div>}
            </>
          )}
        </aside>

        <main className="chat-area">
          <div className="tabs">
            <button className={`tab ${activeTab === "chat" ? "active" : ""}`} onClick={() => setActiveTab("chat")}>💬 Chat</button>
            <button className={`tab ${activeTab === "publications" ? "active" : ""}`} onClick={() => setActiveTab("publications")}>
              📄 Publications {lastPublications.length > 0 && `(${lastPublications.length})`}
            </button>
            <button className={`tab ${activeTab === "trials" ? "active" : ""}`} onClick={() => setActiveTab("trials")}>
              🔬 Clinical Trials {lastTrials.length > 0 && `(${lastTrials.length})`}
            </button>
          </div>

          {activeTab === "chat" && (
            <>
              <div className="messages">
                {messages.length === 0 && (
                  <div className="welcome">
                    <div className="welcome-icon">⚕️</div>
                    <h2>Welcome to Uralink</h2>
                    <p>Your AI-powered medical research companion. Ask about diseases, treatments, clinical trials, or research papers.</p>
                    <p className="tip">💡 Set a disease on the left panel for better results</p>
                  </div>
                )}
                {messages.map((msg, i) => (
                  <div key={i} className={`message ${msg.role}`}>
                    <div className="message-avatar">{msg.role === "user" ? "👤" : "⚕️"}</div>
                    <div className="message-content">
                      {msg.role === "assistant"
                        ? <div dangerouslySetInnerHTML={{ __html: formatMessage(msg.content) }} />
                        : <p>{msg.content}</p>}
                    </div>
                  </div>
                ))}
                {loading && (
                  <div className="message assistant">
                    <div className="message-avatar">⚕️</div>
                    <div className="message-content">
                      <div className="loading-dots">
                        <span>Searching medical databases</span>
                        <div className="dots"><span></span><span></span><span></span></div>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
              <div className="input-area">
                <textarea
                  placeholder="Ask about a disease, treatment, or research topic... (Enter to send)"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKey}
                  rows={2}
                  disabled={loading}
                />
                <button className="send-btn" onClick={sendMessage} disabled={loading || !input.trim()}>
                  {loading ? "..." : "Send →"}
                </button>
              </div>
            </>
          )}

          {activeTab === "publications" && (
            <div className="results-list">
              {lastPublications.length === 0
                ? <div className="empty-state"><p>Ask a question first to see publications here.</p></div>
                : lastPublications.map((pub, i) => (
                  <div className="result-card" key={i}>
                    <div className="result-header">
                      <span className="result-num">[{i + 1}]</span>
                      <span className={`source-badge ${(pub.source || "").toLowerCase()}`}>{pub.source || "Unknown"}</span>
                      <span className="year-badge">{pub.year || "N/A"}</span>
                    </div>
                    <h4>{pub.title || "Untitled"}</h4>
                    {pub.authors && <p className="authors">👤 {pub.authors}</p>}
                    <p className="abstract">{pub.abstract || "No abstract available."}</p>
                    {pub.url && pub.url !== "#"
                      ? <a href={pub.url} target="_blank" rel="noreferrer" className="read-link">Read Full Paper →</a>
                      : <span style={{fontSize:"12px",color:"var(--text-dim)"}}>No link available</span>}
                  </div>
                ))
              }
            </div>
          )}

          {activeTab === "trials" && (
            <div className="results-list">
              {lastTrials.length === 0
                ? <div className="empty-state"><p>Ask a question first to see clinical trials here.</p></div>
                : lastTrials.map((trial, i) => (
                  <div className="result-card trial-card" key={i}>
                    <div className="result-header">
                      <span className="result-num">[{i + 1}]</span>
                      <span className={`status-badge ${(trial.status || "").toLowerCase()}`}>{trial.status || "Unknown"}</span>
                      {trial.phase && <span className="phase-badge">{trial.phase}</span>}
                    </div>
                    <h4>{trial.title || "Untitled Trial"}</h4>
                    <div className="trial-meta">
                      {trial.location && <p>📍 <strong>Location:</strong> {trial.location}</p>}
                      {trial.contact && <p>📞 <strong>Contact:</strong> {trial.contact}</p>}
                      {trial.startDate && <p>📅 <strong>Start Date:</strong> {trial.startDate}</p>}
                    </div>
                    {trial.eligibility && (
                      <details>
                        <summary>View Eligibility Criteria</summary>
                        <p className="eligibility">{trial.eligibility}</p>
                      </details>
                    )}
                    {trial.url && <a href={trial.url} target="_blank" rel="noreferrer" className="read-link">View on ClinicalTrials.gov →</a>}
                  </div>
                ))
              }
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
