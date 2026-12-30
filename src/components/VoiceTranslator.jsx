
import { useState } from "react";
import {
  Mic,
  MicOff,
  Volume2,
  Languages,
  Loader2,
} from "lucide-react";
import { translateText } from "../services/api";

const languageOptions = [
  { name: "English", code: "en", speech: "en-US" },
  { name: "Kiswahili", code: "sw", speech: "sw-KE" },
  { name: "French", code: "fr", speech: "fr-FR" },
  { name: "German", code: "de", speech: "de-DE" },
  { name: "Spanish", code: "es", speech: "es-ES" },
  { name: "Portuguese", code: "pt", speech: "pt-PT" },
];

export default function VoiceTranslator() {
  const [source, setSource] = useState("en");
  const [target, setTarget] = useState("sw");
  const [spokenText, setSpokenText] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const sourceLanguage = languageOptions.find(
    (language) => language.code === source
  );

  const targetLanguage = languageOptions.find(
    (language) => language.code === target
  );

  function startRecording() {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError(
        "Speech recognition is not supported in this browser. Please use Chrome."
      );
      return;
    }

    if (source === target) {
      setError("Please select two different languages.");
      return;
    }

    const recognition = new SpeechRecognition();

    recognition.lang = sourceLanguage?.speech || "en-US";
    recognition.interimResults = false;
    recognition.continuous = false;

    recognition.onstart = () => {
      setListening(true);
      setError("");
    };

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setSpokenText(transcript);
      setTranslatedText("");
    };

    recognition.onerror = (event) => {
      setError(`Microphone error: ${event.error}`);
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
    };

    try {
      recognition.start();
    } catch {
      setError("Unable to start microphone. Please try again.");
      setListening(false);
    }
  }

  async function handleTranslate() {
    if (!spokenText.trim()) {
      setError("Please record or enter a message first.");
      return;
    }

    if (source === target) {
      setError("Please select two different languages.");
      return;
    }

    setLoading(true);
    setError("");
    setTranslatedText("");

    try {
      const result = await translateText(
        spokenText.trim(),
        source,
        target
      );

      setTranslatedText(
        result.translated_text || result.translation || ""
      );

      if (
        !result.translated_text &&
        !result.translation
      ) {
        setError("The translation service returned an empty result.");
      }
    } catch (err) {
      setError(err.message || "Translation failed.");
    } finally {
      setLoading(false);
    }
  }

  function speakTranslation() {
    if (!translatedText) return;

    if (!("speechSynthesis" in window)) {
      setError("Speech playback is not supported in this browser.");
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(
      translatedText
    );

    utterance.lang = targetLanguage?.speech || "en-US";

    window.speechSynthesis.speak(utterance);
  }

  return (
    <div className="workspace-card">
      <h2>
        <Languages size={22} /> Voice translation
      </h2>

      <p>
        Speak naturally and translate your message into another language.
      </p>

      <div className="language-selectors">
        <label>
          Speak in

          <select
            value={source}
            onChange={(e) => {
              setSource(e.target.value);
              setSpokenText("");
              setTranslatedText("");
              setError("");
            }}
          >
            {languageOptions.map((language) => (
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
          Translate to

          <select
            value={target}
            onChange={(e) => {
              setTarget(e.target.value);
              setTranslatedText("");
              setError("");
            }}
          >
            {languageOptions
              .filter((language) => language.code !== source)
              .map((language) => (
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

      <div style={{ marginTop: 24 }}>
        <button
          className="primary-button"
          onClick={startRecording}
          disabled={listening || loading}
        >
          {listening ? (
            <MicOff size={18} />
          ) : (
            <Mic size={18} />
          )}

          {listening ? "Listening..." : "Start speaking"}
        </button>
      </div>

      <label
        style={{
          display: "block",
          marginTop: 22,
        }}
      >
        Recognised speech

        <textarea
          value={spokenText}
          onChange={(e) => {
            setSpokenText(e.target.value);
            setTranslatedText("");
            setError("");
          }}
          placeholder="Your spoken words will appear here..."
          rows={4}
        />
      </label>

      <button
        className="primary-button"
        onClick={handleTranslate}
        disabled={
          loading ||
          listening ||
          !spokenText.trim()
        }
      >
        {loading ? (
          <Loader2 size={18} />
        ) : (
          <Languages size={18} />
        )}

        {loading ? "Translating..." : "Translate speech"}
      </button>

      {translatedText && (
        <div
          style={{
            marginTop: 24,
            padding: 18,
            background: "#eff9f5",
            border: "1px solid #d5eee4",
            borderRadius: 10,
          }}
        >
          <h3>
            Translated message · {targetLanguage?.name}
          </h3>

          <p style={{ lineHeight: 1.8 }}>
            {translatedText}
          </p>

          <button
            className="primary-button"
            onClick={speakTranslation}
          >
            <Volume2 size={18} /> Play translation
          </button>
        </div>
      )}

      {error && (
        <p
          style={{
            color: "#d9534f",
            marginTop: 16,
          }}
        >
          {error}
        </p>
      )}

      <p className="notice">
        Speech recognition and playback depend on browser
        and device language support. Do not use machine
        translation alone for clinical decisions. Have
        important medical communication verified by a
        qualified interpreter.
      </p>
    </div>
  );
}
