
import { useEffect, useState } from "react";
import {
  Activity, ArrowUpRight, Bell, BookOpen, CheckCircle2,
  ChevronDown, Globe2, HeartPulse, LayoutDashboard,
  LockKeyhole, MessageCircle, Mic, Settings, ShieldCheck,
  Sparkles, Stethoscope, Users, Languages, Copy, LoaderCircle
} from "lucide-react";

import { checkBackend, translateText } from "./services/api";
import VoiceTranslator from "./components/VoiceTranslator";
import "./index.css";

const navigation = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Translator", icon: Languages },
  { name: "Voice Translation", icon: Mic },
  { name: "AI Assistant", icon: Sparkles },
  { name: "Security", icon: ShieldCheck },
  { name: "Monitoring", icon: Activity },
];

const languageOptions = ["English", "Kiswahili", "French"];

function App() {
  const [active, setActive] = useState("Dashboard");
  const [backendStatus, setBackendStatus] = useState("Checking...");
  const [sourceLanguage, setSourceLanguage] = useState("English");
  const [targetLanguage, setTargetLanguage] = useState("Kiswahili");
  const [message, setMessage] = useState("");
  const [translation, setTranslation] = useState("");
  const [translationError, setTranslationError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    checkBackend()
      .then(() => setBackendStatus("Connected"))
      .catch(() => setBackendStatus("Offline"));
  }, []);

  async function handleTranslate() {
    if (!message.trim()) {
      setTranslationError("Please enter a message to translate.");
      return;
    }

    if (sourceLanguage === targetLanguage) {
      setTranslationError("Please select two different languages.");
      return;
    }

    setLoading(true);
    setTranslation("");
    setTranslationError("");
    setCopied(false);

    try {
      const result = await translateText(
        message.trim(),
        sourceLanguage,
        targetLanguage
      );

      setTranslation(result.translated_text || result.translation || "");
    } catch (error) {
      setTranslationError(error.message || "Translation failed.");
    } finally {
      setLoading(false);
    }
  }

  async function copyTranslation() {
    try {
      await navigator.clipboard.writeText(translation);
      setCopied(true);
    } catch {
      setTranslationError(
        "Unable to copy. Please select the translation manually."
      );
    }
  }

  function renderTranslator() {
    return (
      <div className="workspace-card">
        <h2><Languages size={22} /> Text translation</h2>
        <p>Translate messages between supported languages.</p>

        <div className="language-selectors">
          <label>
            From
            <select
              value={sourceLanguage}
              onChange={(e) => setSourceLanguage(e.target.value)}
            >
              {languageOptions.map((language) => (
                <option key={language}>{language}</option>
              ))}
            </select>
          </label>

          <label>
            To
            <select
              value={targetLanguage}
              onChange={(e) => setTargetLanguage(e.target.value)}
            >
              {languageOptions.map((language) => (
                <option key={language}>{language}</option>
              ))}
            </select>
          </label>
        </div>

        <textarea
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            setTranslation("");
            setTranslationError("");
          }}
          placeholder="Enter your message here..."
          maxLength={400}
        />

        <div style={{
          textAlign: "right",
          color: "#82939b",
          fontSize: 11
        }}>
          {message.length}/400 characters
        </div>

        <button
          className="primary-button"
          onClick={handleTranslate}
          disabled={loading}
        >
          {loading ? (
            <>
              <LoaderCircle size={16} /> Translating...
            </>
          ) : (
            <>
              Translate message <ArrowUpRight size={16} />
            </>
          )}
        </button>

        {translationError && (
          <div style={{
            marginTop: 16,
            padding: 12,
            background: "#fff0f0",
            color: "#b33b3b",
            borderRadius: 8,
            fontSize: 12
          }}>
            {translationError}
          </div>
        )}

        {translation && (
          <div style={{
            marginTop: 22,
            padding: 18,
            background: "#eff9f5",
            border: "1px solid #d5eee4",
            borderRadius: 10
          }}>
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 10
            }}>
              <strong style={{ fontSize: 13, color: "#176b5c" }}>
                Translated message · {targetLanguage}
              </strong>

              <button
                onClick={copyTranslation}
                style={{
                  border: 0,
                  background: "transparent",
                  color: "#168d79",
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                  cursor: "pointer",
                  fontSize: 11
                }}
              >
                <Copy size={14} />
                {copied ? "Copied" : "Copy"}
              </button>
            </div>

            <p style={{
              color: "#244a42",
              fontSize: 14,
              lineHeight: 1.8,
              whiteSpace: "pre-wrap"
            }}>
              {translation}
            </p>
          </div>
        )}

        <p className="notice">
          Prototype translation only. Do not submit patient-identifiable
          information or rely on machine translation for clinical decisions.
          Important medical communication must be verified by a qualified
          interpreter or healthcare professional.
        </p>
      </div>
    );
  }

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><HeartPulse size={25} /></div>
          <div>
            <h2>AfyaBridge</h2>
            <span>HEALTHCARE CONNECTED</span>
          </div>
        </div>

        <div className="nav-label">WORKSPACE</div>

        <nav>
          {navigation.map(({ name, icon: Icon }) => (
            <button
              key={name}
              className={`nav-item ${active === name ? "active" : ""}`}
              onClick={() => setActive(name)}
            >
              <Icon size={19} />
              <span>{name}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon"><MessageCircle size={20} /></div>
            <strong>Need assistance?</strong>
            <p>Our support assistant is ready to help.</p>
            <button onClick={() => setActive("AI Assistant")}>
              Get support <ArrowUpRight size={15} />
            </button>
          </div>

          <button className="nav-item">
            <Settings size={19} /> Settings
          </button>

          <div className="profile">
            <div className="avatar">AB</div>
            <div>
              <strong>AfyaBridge User</strong>
              <span>Patient account</span>
            </div>
            <ChevronDown size={17} />
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span> {active}
          </div>

          <div className="top-actions">
            <div className="status">
              <span style={{
                background: backendStatus === "Connected"
                  ? "#20b78f"
                  : backendStatus === "Offline"
                  ? "#e45d5d"
                  : "#e5ad42"
              }} />
              Backend: {backendStatus}
            </div>
            <button className="icon-button"><Bell size={19} /></button>
            <div className="avatar small">AB</div>
          </div>
        </header>

        <section className="content">
          <div className="welcome-row">
            <div>
              <p className="eyebrow">YOUR HEALTHCARE COMMUNICATION HUB</p>
              <h1>
                {active === "Dashboard" ? "Welcome to AfyaBridge" : active}
              </h1>
              <p className="subtitle">
                {active === "Dashboard"
                  ? "Connecting people, healthcare and languages across borders."
                  : `Access your ${active.toLowerCase()} workspace.`}
              </p>
            </div>

            <div className="date-chip">
              <Globe2 size={17} /> Global healthcare access
            </div>
          </div>

          {active === "Dashboard" ? (
            <>
              <div className="hero-card">
                <div className="hero-copy">
                  <span className="hero-tag">
                    <HeartPulse size={14} /> CARE WITHOUT LANGUAGE BARRIERS
                  </span>
                  <h2>Healthcare speaks<br />every language.</h2>
                  <p>
                    Communicate confidently with healthcare providers through
                    multilingual tools and AI-powered assistance.
                  </p>
                  <button
                    className="primary-button"
                    onClick={() => setActive("Translator")}
                  >
                    Start translating <ArrowUpRight size={17} />
                  </button>
                </div>

                <div className="hero-art">
                  <div className="orbit orbit-one" />
                  <div className="orbit orbit-two" />
                  <div className="medical-symbol"><HeartPulse size={72} /></div>
                  <div className="floating-card language-card">
                    <Globe2 size={19} />
                    <span>Multiple languages</span>
                    <CheckCircle2 size={17} />
                  </div>
                  <div className="floating-card care-card">
                    <Stethoscope size={20} />
                    <span>Connected care</span>
                  </div>
                </div>
              </div>

              <div className="section-heading">
                <div>
                  <h2>Your communication tools</h2>
                  <p>Everything you need in one place.</p>
                </div>
              </div>

              <div className="tool-grid">
                <button
                  className="tool-card"
                  onClick={() => setActive("Translator")}
                >
                  <div className="tool-icon teal"><Languages size={23} /></div>
                  <h3>Text Translator</h3>
                  <p>Translate healthcare conversations and messages.</p>
                  <span>Open translator <ArrowUpRight size={15} /></span>
                </button>

                <button
                  className="tool-card"
                  onClick={() => setActive("Voice Translation")}
                >
                  <div className="tool-icon purple"><Mic size={23} /></div>
                  <h3>Voice Translation</h3>
                  <p>Support spoken communication across languages.</p>
                  <span>Open voice tools <ArrowUpRight size={15} /></span>
                </button>

                <button
                  className="tool-card"
                  onClick={() => setActive("AI Assistant")}
                >
                  <div className="tool-icon orange"><Sparkles size={23} /></div>
                  <h3>AI Assistant</h3>
                  <p>Get help navigating the AfyaBridge platform.</p>
                  <span>Chat with assistant <ArrowUpRight size={15} /></span>
                </button>

                <button
                  className="tool-card"
                  onClick={() => setActive("Security")}
                >
                  <div className="tool-icon blue"><LockKeyhole size={23} /></div>
                  <h3>Security Centre</h3>
                  <p>Learn how information is protected.</p>
                  <span>Explore security <ArrowUpRight size={15} /></span>
                </button>
              </div>

              <div className="bottom-grid">
                <div className="info-panel">
                  <div className="panel-title">
                    <h3>Platform overview</h3>
                    <Activity size={19} />
                  </div>
                  <div className="overview-row">
                    <span><Users size={17} /> Cross-border communication</span>
                    <strong>Enabled</strong>
                  </div>
                  <div className="overview-row">
                    <span><Languages size={17} /> Language support</span>
                    <strong>Workspace ready</strong>
                  </div>
                  <div className="overview-row">
                    <span><ShieldCheck size={17} /> Security awareness</span>
                    <strong>Active</strong>
                  </div>
                </div>

                <div className="info-panel monitoring-panel">
                  <div className="panel-title">
                    <h3>System monitoring</h3>
                    <Activity size={19} />
                  </div>
                  <p>Application observability workspace</p>
                  <div className="monitor-status">
                    <span /> Monitoring information available
                  </div>
                  <button onClick={() => setActive("Monitoring")}>
                    View monitoring <ArrowUpRight size={15} />
                  </button>
                </div>
              </div>
            </>
          ) : active === "Translator" ? (
            renderTranslator()
          ) : active === "Voice Translation" ? (
            <VoiceTranslator />
          ) : (
            <div className="workspace-card">
              <div className="tool-icon teal"><BookOpen size={24} /></div>
              <h2>{active}</h2>
              <p>
                This workspace is prepared. We'll implement its functionality
                in the next development steps.
              </p>

              {active === "AI Assistant" && (
                <p>
                  Ask general questions about using AfyaBridge. This assistant
                  will not diagnose or recommend medical treatment.
                </p>
              )}

              {active === "Security" && (
                <p>
                  Security controls will cover authentication, access
                  permissions, secure communication and responsible handling
                  of sensitive information.
                </p>
              )}

              {active === "Monitoring" && (
                <p>
                  IBM Instana will be used to demonstrate service health,
                  application performance, availability and errors.
                </p>
              )}
            </div>
          )}

          <footer>
            © 2026 AfyaBridge · Bridging healthcare across borders and languages
          </footer>
        </section>
      </main>
    </div>
  );
}

export default App;
