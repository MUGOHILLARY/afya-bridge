
import { useEffect, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Copy,
  Globe2,
  HeartPulse,
  LayoutDashboard,
  LockKeyhole,
  MessageCircle,
  Mic,
  Languages,
  LoaderCircle,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Users,
  Bot,
  UserRound,
  Trash2,
} from "lucide-react";

import {
  checkBackend,
  getLanguages,
  translateText,
} from "./services/api";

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

const welcomeMessage = {
  id: 1,
  role: "assistant",
  content:
    "Hello! I'm the AfyaBridge support assistant. I can help you navigate the platform, use text and voice translation, understand supported languages, and learn about privacy and security. How can I help you today?",
};

function App() {
  const [active, setActive] = useState("Dashboard");
  const [backendStatus, setBackendStatus] = useState("Checking...");

  const [languages, setLanguages] = useState([]);
  const [languageStatus, setLanguageStatus] = useState(
    "Loading languages..."
  );

  const [sourceLanguage, setSourceLanguage] = useState("en");
  const [targetLanguage, setTargetLanguage] = useState("es");

  const [message, setMessage] = useState("");
  const [translation, setTranslation] = useState("");
  const [translationError, setTranslationError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // AI Assistant state
  const [assistantInput, setAssistantInput] = useState("");
  const [assistantMessages, setAssistantMessages] = useState([
    welcomeMessage,
  ]);

  // Check backend and load supported languages
  useEffect(() => {
    checkBackend()
      .then(() => setBackendStatus("Connected"))
      .catch(() => setBackendStatus("Offline"));

    getLanguages()
      .then((data) => {
        setLanguages(data);
        setLanguageStatus("Ready");

        const english = data.find(
          (language) => language.code === "en"
        );

        const swahili = data.find(
          (language) => language.code === "sw"
        );

        if (english) {
          setSourceLanguage("en");

          if (
            english.targets.includes("sw") &&
            swahili
          ) {
            setTargetLanguage("sw");
          } else {
            setTargetLanguage(
              english.targets.find(
                (code) => code !== "en"
              ) || "en"
            );
          }
        } else if (data.length > 1) {
          setSourceLanguage(data[0].code);

          setTargetLanguage(
            data[0].targets.find(
              (code) => code !== data[0].code
            ) || data[1].code
          );
        }
      })
      .catch((error) => {
        setLanguageStatus("Unavailable");
        setTranslationError(error.message);
      });
  }, []);

  const sourceLanguageData = languages.find(
    (language) => language.code === sourceLanguage
  );

  const targetLanguages = sourceLanguageData
    ? languages.filter((language) =>
        sourceLanguageData.targets.includes(language.code)
      )
    : [];

  function handleSourceChange(code) {
    setSourceLanguage(code);
    setTranslation("");
    setTranslationError("");

    const selectedSource = languages.find(
      (language) => language.code === code
    );

    if (selectedSource) {
      const validTarget = selectedSource.targets.find(
        (target) => target !== code
      );

      if (validTarget) {
        setTargetLanguage(validTarget);
      }
    }
  }

  // Text translation
  async function handleTranslate() {
    if (!message.trim()) {
      setTranslationError(
        "Please enter a message to translate."
      );
      return;
    }

    if (
      !sourceLanguage ||
      !targetLanguage ||
      sourceLanguage === targetLanguage
    ) {
      setTranslationError(
        "Please select two different supported languages."
      );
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

      setTranslation(
        result.translated_text ||
        result.translation ||
        ""
      );
    } catch (error) {
      setTranslationError(
        error.message || "Translation failed."
      );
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

  // Text Translator interface
  function renderTranslator() {
    return (
      <div className="workspace-card">
        <h2>
          <Languages size={22} />
          Text translation
        </h2>

        <p>
          Translate messages between languages supported by AfyaBridge.
        </p>

        <div
          style={{
            fontSize: 12,
            color:
              languageStatus === "Ready"
                ? "#168d79"
                : "#82939b",
            marginBottom: 14,
          }}
        >
          {languageStatus === "Ready"
            ? `${languages.length} languages loaded from LibreTranslate`
            : languageStatus}
        </div>

        <div className="language-selectors">
          <label>
            From

            <select
              value={sourceLanguage}
              onChange={(e) =>
                handleSourceChange(e.target.value)
              }
              disabled={languages.length === 0}
            >
              {languages.map((language) => (
                <option
                  key={language.code}
                  value={language.code}
                >
                  {language.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            To

            <select
              value={targetLanguage}
              onChange={(e) => {
                setTargetLanguage(e.target.value);
                setTranslation("");
                setTranslationError("");
              }}
              disabled={targetLanguages.length === 0}
            >
              {targetLanguages.map((language) => (
                <option
                  key={language.code}
                  value={language.code}
                >
                  {language.name}
                </option>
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

        <div
          style={{
            textAlign: "right",
            color: "#82939b",
            fontSize: 11,
          }}
        >
          {message.length}/400 characters
        </div>

        <button
          className="primary-button"
          onClick={handleTranslate}
          disabled={
            loading ||
            languages.length === 0 ||
            languageStatus !== "Ready" ||
            targetLanguages.length === 0
          }
        >
          {loading ? (
            <>
              <LoaderCircle size={16} />
              Translating...
            </>
          ) : (
            <>
              Translate message
              <ArrowUpRight size={16} />
            </>
          )}
        </button>

        {translationError && (
          <div
            style={{
              marginTop: 16,
              padding: 12,
              background: "#fff0f0",
              color: "#b33b3b",
              borderRadius: 8,
              fontSize: 12,
            }}
          >
            {translationError}
          </div>
        )}

        {translation && (
          <div
            style={{
              marginTop: 22,
              padding: 18,
              background: "#eff9f5",
              border: "1px solid #d5eee4",
              borderRadius: 10,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 10,
              }}
            >
              <strong
                style={{
                  fontSize: 13,
                  color: "#176b5c",
                }}
              >
                Translated message ·{" "}
                {languages.find(
                  (language) =>
                    language.code === targetLanguage
                )?.name || targetLanguage}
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
                  fontSize: 11,
                }}
              >
                <Copy size={14} />
                {copied ? "Copied" : "Copy"}
              </button>
            </div>

            <p
              style={{
                color: "#244a42",
                fontSize: 14,
                lineHeight: 1.8,
                whiteSpace: "pre-wrap",
              }}
            >
              {translation}
            </p>
          </div>
        )}

        <p className="notice">
          Prototype translation only. Do not submit patient-identifiable
          information or rely on machine translation for clinical
          decisions. Important medical communication must be verified
          by a qualified interpreter or healthcare professional.
        </p>
      </div>
    );
  }

  // AI Assistant response engine
  function getAssistantReply(rawMessage) {
    const text = rawMessage.toLowerCase().trim();

    if (
      /\b(hi|hello|hey|good morning|good afternoon|good evening)\b/.test(
        text
      )
    ) {
      return "Hello! Welcome to AfyaBridge. I can guide you through text translation, voice translation, platform features, and security information. What would you like to do?";
    }

    if (
      /(what can you do|help|how do i use|how to use|getting started|features)/.test(
        text
      )
    ) {
      return "I can help you navigate AfyaBridge. Use Text Translator to enter a message and choose source and target languages. Use Voice Translation to record speech, review the recognised words, and translate them. The Security section explains responsible information handling, while Monitoring is used for the application observability demonstration.";
    }

    if (
      /(text translation|translate a message|translator|translate text)/.test(
        text
      )
    ) {
      return "To translate text, open Translator from the sidebar. Choose the language you are translating from and the target language. Enter your message and select Translate message. You can copy the result using the Copy button. Available language pairs depend on the translation service currently running.";
    }

    if (
      /(voice|microphone|speech|record|speak|audio)/.test(
        text
      )
    ) {
      return "To use Voice Translation, open Voice Translation from the sidebar. Choose the language you will speak and the language you want to translate into. Select Start speaking, then review the recognised speech. Select Translate speech to translate it. You can also type or correct the recognised text manually. Microphone recognition depends on browser and device support.";
    }

    if (
      /(language|languages|kiswahili|swahili|french|english|supported)/.test(
        text
      )
    ) {
      const available = languages
        .map((language) => language.name)
        .join(", ");

      return languages.length
        ? `The translation service currently reports these languages: ${available}. Available translation directions can differ by language. Open Translator to see the language pairs currently supported by your running service.`
        : "The language list has not loaded yet. Check that the AfyaBridge backend and LibreTranslate service are running, then refresh the page.";
    }

    if (
      /(privacy|personal information|patient|data|confidential|sensitive)/.test(
        text
      )
    ) {
      return "Please avoid entering patient names, identification numbers, contact details, medical record numbers, or other identifying health information into this prototype. Treat translation text as sensitive. This demonstration is not a certified clinical communication system. Follow your organisation's privacy and data-protection procedures.";
    }

    if (
      /(security|secure|password|encryption|protect|cyber)/.test(
        text
      )
    ) {
      return "AfyaBridge's security work focuses on protecting information, controlling access, validating input, and using secure communication. This prototype is still under development, so do not treat the demonstration as a production-certified secure healthcare system or enter real patient information.";
    }

    if (
      /(medical advice|diagnos|treatment|medicine|medication|symptom|emergency|clinical)/.test(
        text
      )
    ) {
      return "I can explain how to use AfyaBridge, but I cannot diagnose conditions, recommend treatment, or make clinical decisions. Machine translation can make mistakes. For medical advice or urgent care, contact a qualified healthcare professional. Important translated clinical communication must be checked by a qualified interpreter or healthcare professional.";
    }

    if (
      /(monitor|instana|performance|latency|error|availability)/.test(
        text
      )
    ) {
      return "The Monitoring workspace is intended for the IBM Instana observability demonstration. It helps show service availability, request activity, latency, and errors. The competition demonstration uses the provided monitoring environment as an example; this does not mean every displayed service is a live AfyaBridge production service.";
    }

    if (
      /(backend|offline|not working|error|connection)/.test(
        text
      )
    ) {
      return "If a feature is not working, check that Docker Desktop and the LibreTranslate container are running. Then start the FastAPI backend on port 8000 and the Vite frontend on port 5173. If the issue continues, check the browser console and backend terminal for the exact error.";
    }

    if (
      /(who are you|your name|afya bridge|afyabridge|about)/.test(
        text
      )
    ) {
      return "I'm the AfyaBridge platform support assistant. AfyaBridge is a prototype focused on helping people communicate across language barriers through text and voice translation, with platform guidance and attention to responsible information handling.";
    }

    return "I can currently help with AfyaBridge navigation, text translation, voice translation, supported languages, privacy and security, and the monitoring demonstration. Please ask about one of those areas. I don't provide medical diagnoses or treatment advice.";
  }

  // Send a user message to the assistant
  function handleAssistantSubmit(event) {
    event.preventDefault();

    const question = assistantInput.trim();

    if (!question) return;

    const userMessage = {
      id: Date.now(),
      role: "user",
      content: question,
    };

    const assistantMessage = {
      id: Date.now() + 1,
      role: "assistant",
      content: getAssistantReply(question),
    };

    setAssistantMessages((current) => [
      ...current,
      userMessage,
      assistantMessage,
    ]);

    setAssistantInput("");
  }

  // Quick-question buttons
  function askAssistant(question) {
    const userMessage = {
      id: Date.now(),
      role: "user",
      content: question,
    };

    const assistantMessage = {
      id: Date.now() + 1,
      role: "assistant",
      content: getAssistantReply(question),
    };

    setAssistantMessages((current) => [
      ...current,
      userMessage,
      assistantMessage,
    ]);
  }

  // Clear assistant conversation
  function clearAssistantChat() {
    setAssistantMessages([
      {
        ...welcomeMessage,
        id: Date.now(),
      },
    ]);
  }

  // AI Assistant interface
  function renderAssistant() {
    const quickQuestions = [
      "How do I translate text?",
      "How does voice translation work?",
      "Which languages are supported?",
      "How is my information protected?",
      "What is IBM Instana?",
    ];

    return (
      <div
        className="workspace-card"
        style={{ maxWidth: 900 }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
            }}
          >
            <div className="tool-icon orange">
              <Sparkles size={23} />
            </div>

            <div>
              <h2 style={{ margin: 0 }}>
                AfyaBridge Support Assistant
              </h2>

              <p style={{ margin: "5px 0 0" }}>
                Your platform guidance assistant
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={clearAssistantChat}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              border: "1px solid #dce6e8",
              background: "#fff",
              borderRadius: 8,
              padding: "9px 12px",
              cursor: "pointer",
              color: "#52666d",
              fontSize: 12,
            }}
          >
            <Trash2 size={14} />
            Clear chat
          </button>
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
            margin: "20px 0 14px",
          }}
        >
          {quickQuestions.map((question) => (
            <button
              key={question}
              type="button"
              onClick={() => askAssistant(question)}
              style={{
                border: "1px solid #dce8e5",
                background: "#f7fbfa",
                color: "#287565",
                borderRadius: 20,
                padding: "8px 12px",
                cursor: "pointer",
                fontSize: 11,
              }}
            >
              {question}
            </button>
          ))}
        </div>

        <div
          aria-live="polite"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 14,
            maxHeight: 430,
            overflowY: "auto",
            padding: 14,
            background: "#f7faf9",
            border: "1px solid #e5eeeb",
            borderRadius: 12,
          }}
        >
          {assistantMessages.map((item) => (
            <div
              key={item.id}
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 10,
                flexDirection:
                  item.role === "user"
                    ? "row-reverse"
                    : "row",
              }}
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  flex: "0 0 32px",
                  display: "grid",
                  placeItems: "center",
                  borderRadius: "50%",
                  background:
                    item.role === "user"
                      ? "#e7eefc"
                      : "#e4f4ef",
                  color:
                    item.role === "user"
                      ? "#4167a8"
                      : "#16866f",
                }}
              >
                {item.role === "user" ? (
                  <UserRound size={16} />
                ) : (
                  <Bot size={17} />
                )}
              </div>

              <div
                style={{
                  maxWidth: "82%",
                  padding: "12px 14px",
                  borderRadius: 12,
                  background:
                    item.role === "user"
                      ? "#eaf0ff"
                      : "#fff",
                  border: "1px solid #e5e9eb",
                  color: "#334b50",
                  fontSize: 13,
                  lineHeight: 1.7,
                  whiteSpace: "pre-wrap",
                }}
              >
                {item.content}
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleAssistantSubmit}
          style={{
            display: "flex",
            gap: 10,
            marginTop: 14,
            alignItems: "flex-end",
          }}
        >
          <textarea
            value={assistantInput}
            onChange={(event) =>
              setAssistantInput(event.target.value)
            }
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey
              ) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder="Ask how to use AfyaBridge..."
            rows={2}
            maxLength={500}
            aria-label="Message to AfyaBridge support assistant"
            style={{
              flex: 1,
              resize: "vertical",
              minWidth: 0,
              border: "1px solid #dce6e8",
              borderRadius: 9,
              padding: 12,
              font: "inherit",
              fontSize: 13,
            }}
          />

          <button
            className="primary-button"
            type="submit"
            disabled={!assistantInput.trim()}
            style={{ minHeight: 44 }}
          >
            <Send size={16} />
            Send
          </button>
        </form>

        <p
          className="notice"
          style={{ marginTop: 14 }}
        >
          This is a local, rule-based platform support assistant,
          not a medical chatbot. Do not enter patient-identifiable
          information. It cannot diagnose conditions or recommend
          treatment. Verify important medical translations with
          a qualified interpreter or healthcare professional.
        </p>
      </div>
    );
  }

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <HeartPulse size={25} />
          </div>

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
              className={`nav-item ${
                active === name ? "active" : ""
              }`}
              onClick={() => setActive(name)}
            >
              <Icon size={19} />
              <span>{name}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">
              <MessageCircle size={20} />
            </div>

            <strong>Need assistance?</strong>

            <p>Our support assistant is ready to help.</p>

            <button
              onClick={() => setActive("AI Assistant")}
            >
              Get support
              <ArrowUpRight size={15} />
            </button>
          </div>

          <button className="nav-item">
            <Settings size={19} />
            Settings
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
              <span
                style={{
                  background:
                    backendStatus === "Connected"
                      ? "#20b78f"
                      : backendStatus === "Offline"
                      ? "#e45d5d"
                      : "#e5ad42",
                }}
              />

              Backend: {backendStatus}
            </div>

            <button className="icon-button">
              <Bell size={19} />
            </button>

            <div className="avatar small">AB</div>
          </div>
        </header>

        <section className="content">
          <div className="welcome-row">
            <div>
              <p className="eyebrow">
                YOUR HEALTHCARE COMMUNICATION HUB
              </p>

              <h1>
                {active === "Dashboard"
                  ? "Welcome to AfyaBridge"
                  : active}
              </h1>

              <p className="subtitle">
                {active === "Dashboard"
                  ? "Connecting people, healthcare and languages across borders."
                  : `Access your ${active.toLowerCase()} workspace.`}
              </p>
            </div>

            <div className="date-chip">
              <Globe2 size={17} />
              Global healthcare access
            </div>
          </div>

          {active === "Dashboard" ? (
            <>
              <div className="hero-card">
                <div className="hero-copy">
                  <span className="hero-tag">
                    <HeartPulse size={14} />
                    CARE WITHOUT LANGUAGE BARRIERS
                  </span>

                  <h2>
                    Healthcare speaks
                    <br />
                    every language.
                  </h2>

                  <p>
                    Communicate confidently with healthcare
                    providers through multilingual tools and
                    AI-powered assistance.
                  </p>

                  <button
                    className="primary-button"
                    onClick={() => setActive("Translator")}
                  >
                    Start translating
                    <ArrowUpRight size={17} />
                  </button>
                </div>

                <div className="hero-art">
                  <div className="orbit orbit-one" />
                  <div className="orbit orbit-two" />

                  <div className="medical-symbol">
                    <HeartPulse size={72} />
                  </div>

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
                  <div className="tool-icon teal">
                    <Languages size={23} />
                  </div>

                  <h3>Text Translator</h3>

                  <p>
                    Translate healthcare conversations and messages.
                  </p>

                  <span>
                    Open translator
                    <ArrowUpRight size={15} />
                  </span>
                </button>

                <button
                  className="tool-card"
                  onClick={() =>
                    setActive("Voice Translation")
                  }
                >
                  <div className="tool-icon purple">
                    <Mic size={23} />
                  </div>

                  <h3>Voice Translation</h3>

                  <p>
                    Support spoken communication across languages.
                  </p>

                  <span>
                    Open voice tools
                    <ArrowUpRight size={15} />
                  </span>
                </button>

                <button
                  className="tool-card"
                  onClick={() => setActive("AI Assistant")}
                >
                  <div className="tool-icon orange">
                    <Sparkles size={23} />
                  </div>

                  <h3>AI Assistant</h3>

                  <p>
                    Get help navigating the AfyaBridge platform.
                  </p>

                  <span>
                    Chat with assistant
                    <ArrowUpRight size={15} />
                  </span>
                </button>

                <button
                  className="tool-card"
                  onClick={() => setActive("Security")}
                >
                  <div className="tool-icon blue">
                    <LockKeyhole size={23} />
                  </div>

                  <h3>Security Centre</h3>

                  <p>
                    Learn how information is protected.
                  </p>

                  <span>
                    Explore security
                    <ArrowUpRight size={15} />
                  </span>
                </button>
              </div>

              <div className="bottom-grid">
                <div className="info-panel">
                  <div className="panel-title">
                    <h3>Platform overview</h3>
                    <Activity size={19} />
                  </div>

                  <div className="overview-row">
                    <span>
                      <Users size={17} />
                      Cross-border communication
                    </span>

                    <strong>Enabled</strong>
                  </div>

                  <div className="overview-row">
                    <span>
                      <Languages size={17} />
                      Language support
                    </span>

                    <strong>
                      {languageStatus === "Ready"
                        ? `${languages.length} languages`
                        : languageStatus}
                    </strong>
                  </div>

                  <div className="overview-row">
                    <span>
                      <ShieldCheck size={17} />
                      Security awareness
                    </span>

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
                    <span />
                    Monitoring information available
                  </div>

                  <button
                    onClick={() => setActive("Monitoring")}
                  >
                    View monitoring
                    <ArrowUpRight size={15} />
                  </button>
                </div>
              </div>
            </>
          ) : active === "Translator" ? (
            renderTranslator()
          ) : active === "Voice Translation" ? (
            <VoiceTranslator />
          ) : active === "AI Assistant" ? (
            renderAssistant()
          ) : (
            <div className="workspace-card">
              <div className="tool-icon teal">
                <BookOpen size={24} />
              </div>

              <h2>{active}</h2>

              {active === "Security" ? (
                <>
                  <p>
                    AfyaBridge's security work focuses on
                    protecting information and responsible
                    handling of sensitive data.
                  </p>

                  <p>
                    Security controls will cover authentication,
                    access permissions, input validation, secure
                    communication and data protection.
                  </p>

                  <p className="notice">
                    This prototype is still under development.
                    Do not enter real patient-identifiable information.
                  </p>
                </>
              ) : active === "Monitoring" ? (
                <>
                  <p>
                    IBM Instana is used to demonstrate service
                    health, application performance, availability
                    and errors.
                  </p>

                  <p>
                    The competition demonstration uses the
                    provided monitoring environment as an
                    observability example.
                  </p>
                </>
              ) : (
                <p>
                  This workspace is prepared for future development.
                </p>
              )}
            </div>
          )}

          <footer>
            © 2026 AfyaBridge · Bridging healthcare across borders
            and languages
          </footer>
        </section>
      </main>
    </div>
  );
}

export default App;
