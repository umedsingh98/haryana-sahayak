import { useEffect, useRef, useState } from "react";
import {
  AudioLines,
  ArrowUp,
  Mic,
  MicOff,
  ShieldCheck,
  Landmark,
  BookOpen,
  MessageCircle,
  ExternalLink,
  Volume2,
  VolumeX,
  AlertCircle,
  Leaf,
} from "lucide-react";
const API = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
function readSavedLanguage() {
  try {
    const saved = localStorage.getItem("haryana-sahayak-language");
    return languages.some(({ code }) => code === saved) ? saved : "";
  } catch {
    return "";
  }
}
function saveLanguage(value) {
  try {
    localStorage.setItem("haryana-sahayak-language", value);
  } catch {}
}
function isSafeCitationUrl(rawUrl) {
  try {
    return new URL(rawUrl).protocol === "https:";
  } catch {
    return false;
  }
}
const languages = [
  { code: "hi", label: "हिंदी" },
  { code: "ha", label: "हरियाणवी" },
  { code: "en", label: "English" },
];
const translations = {
  hi: {
    title: "हरियाणा सहायक",
    description: "हरियाणा सरकारी सेवाओं के लिए स्रोत-आधारित सहायक",
    brand: "हरियाणा सहायक",
    heroEnding: "अब आपकी भाषा में।",
    tagline: "नागरिक सेवा • जानकारी • मार्गदर्शन",
    secure: "स्रोत-आधारित सहायक",
    voiceOn: "आवाज़ बंद करें",
    voiceOff: "आवाज़ चालू करें",
    eyebrow: "हरियाणा सरकारी सेवाएँ",
    heroTitle: "सरकारी सेवाओं की जानकारी,",
    heroSubtitle: "ज़मीन के रिकॉर्ड, राशन कार्ड और सरकारी योजनाओं के बारे में सवाल पूछें।",
    points: ["स्रोत के साथ जवाब", "हिंदी voice support", "आसान प्रक्रिया"],
    assistant: "हरियाणा सहायक",
    ready: "AI सेवा कॉन्फ़िगर है",
    setup: "डेमो / सेटअप स्थिति",
    corpusReady: "ज्ञान-संग्रह तैयार है",
    corpusSetup: "स्रोत डेटा सेटअप बाकी",
    welcome: "नमस्ते! मैं आपकी क्या मदद कर सकता हूँ?",
    suggestionsIntro: "इन सवालों से शुरुआत करें:",
    examples: [
      "जमाबंदी की नकल ऑनलाइन कैसे निकालें?",
      "राशन कार्ड में नाम कैसे जोड़ें?",
      "हरियाणा में वृद्धावस्था पेंशन की पात्रता क्या है?",
    ],
    citations: "संदर्भ स्रोत",
    collected: "एकत्र",
    verified: "सत्यापित",
    refusalNote: "सत्यापित जानकारी उपलब्ध न होने पर अनुमानित जवाब नहीं दिया जाता।",
    loading: "स्रोतों की जाँच हो रही है…",
    speak: "बोलकर पूछें",
    placeholder: "अपना सवाल यहाँ लिखें…",
    inputLabel: "अपना सवाल",
    idle: "माइक दबाएँ या अपना सवाल लिखें",
    searching: "आधिकारिक स्रोतों में जानकारी खोजी जा रही है…",
    answered: "जवाब स्रोतों के साथ तैयार है।",
    seeMessage: "कृपया नीचे दिया गया संदेश देखें।",
    connectionError: "सर्वर से संपर्क नहीं हो पाया। कृपया कुछ देर बाद दोबारा कोशिश करें।",
    rateLimitError: "बहुत ज़्यादा सवाल भेजे गए हैं। कृपया एक मिनट बाद दोबारा कोशिश करें।",
    badRequestError: "कृपया 2 से 500 अक्षरों का सही सवाल लिखें।",
    send: "सवाल भेजें",
    connectionStatus: "कनेक्शन उपलब्ध नहीं है।",
    micUnsupported: "Voice input के लिए Chrome इस्तेमाल करें।",
    listening: "सुन रहा हूँ…",
    speechError: "आवाज़ समझ नहीं आई। दोबारा कोशिश करें।",
    disclaimerTitle: "ज़रूरी सूचना:",
    disclaimer: "यह सहायक सामान्य जानकारी देता है, सरकारी अधिकारी या कानूनी सलाह का विकल्प नहीं है। किसी आवेदन या कानूनी कार्रवाई से पहले संबंधित सरकारी पोर्टल, तहसील या सरल केंद्र से पुष्टि करें। अपना आधार नंबर या निजी जानकारी चैट में साझा न करें।",
    footer: "नागरिकों के लिए सरल डिजिटल मार्गदर्शन",
    language: "भाषा",
    choose: "अपनी भाषा चुनें",
    choosePrompt: "Choose your language • अपनी भाषा चुनें • अपनी बोली चुनो",
  },
  ha: {
    title: "हरियाणा सहायक",
    description: "हरियाणा सरकारी सेवाओं खातर स्रोत-आधारित सहायक",
    brand: "हरियाणा सहायक",
    heroEnding: "अपणी मनपसंद बोली में।",
    tagline: "नागरिक सेवा • जानकारी • राह दिखावण",
    secure: "स्रोत-आधारित सहायक",
    voiceOn: "आवाज़ बंद करो",
    voiceOff: "आवाज़ चालू करो",
    eyebrow: "हरियाणा सरकारी सेवाएँ",
    heroTitle: "सरकारी काम-काज की जानकारी,",
    heroSubtitle: "ज़मीन के रिकॉर्ड, राशन कार्ड और सरकारी योजन्यां के बारे में पूछो।",
    points: ["स्रोत के साथ जवाब", "हिंदी में बोलकर सवाल", "आसान तरीका"],
    assistant: "हरियाणा सहायक",
    ready: "AI सेवा तैयार सै",
    setup: "डेमो / सेटअप की हालत",
    corpusReady: "ज्ञान-संग्रह तैयार सै",
    corpusSetup: "स्रोत डेटा का सेटअप बाकी सै",
    welcome: "राम-राम! किस काम में मदद करूँ?",
    suggestionsIntro: "इन सवालां तै शुरुआत करो:",
    examples: [
      "जमाबंदी की नकल ऑनलाइन कैसे निकालें?",
      "राशन कार्ड में नाम कैसे जुड़वावें?",
      "हरियाणा में बुढ़ापा पेंशन किस-किस नै मिलै सै?",
    ],
    citations: "संदर्भ स्रोत",
    collected: "इकट्ठा",
    verified: "जाँच लिया",
    refusalNote: "पक्की जानकारी ना हो तो अंदाज़े तै जवाब ना दिया जावै सै।",
    loading: "स्रोत जाँचे जा रहे सैं…",
    speak: "बोल कै पूछो",
    placeholder: "अपणा सवाल इतै लिखो…",
    inputLabel: "अपणा सवाल",
    idle: "माइक दबाओ या अपणा सवाल लिखो",
    searching: "सरकारी स्रोतां में जानकारी खोजी जा री सै…",
    answered: "स्रोतां के साथ जवाब तैयार सै।",
    seeMessage: "नीचे दिया संदेश देखो।",
    connectionError: "सर्वर तै संपर्क ना हो पाया। थोड़ी देर बाद फेर कोशिश करियो।",
    rateLimitError: "घणे सवाल भेज दिए सैं। कृपया एक मिनट बाद फेर कोशिश करियो।",
    badRequestError: "कृपया 2 तै 500 अक्षरां का सही सवाल लिखो।",
    send: "सवाल भेजो",
    connectionStatus: "कनेक्शन ना मिल्या।",
    micUnsupported: "आवाज़ तै पूछण खातर Chrome इस्तेमाल करो।",
    listening: "सुन रहा सूँ…",
    speechError: "आवाज़ समझ ना आई। फेर कोशिश करो।",
    disclaimerTitle: "ज़रूरी बात:",
    disclaimer: "यो सहायक आम जानकारी दे सै, सरकारी अफसर या कानूनी सलाह का बदल ना सै। अरज़ी या कानूनी काम तै पहले सरकारी पोर्टल, तहसील या सरल केंद्र तै पक्का कर लियो। अपना आधार नंबर या निजी जानकारी चैट में मत लिखो।",
    footer: "नागरिकां खातर आसान डिजिटल राह",
    language: "भाषा",
    choose: "अपणी भाषा चुनो",
    choosePrompt: "Choose your language • अपनी भाषा चुनें • अपनी बोली चुनो",
  },
  en: {
    title: "Haryana Sahayak",
    description: "A source-grounded assistant for Haryana government services",
    brand: "Haryana Sahayak",
    heroEnding: "in the language you choose.",
    tagline: "Citizen services • Information • Guidance",
    secure: "Source-grounded assistant",
    voiceOn: "Turn voice off",
    voiceOff: "Turn voice on",
    eyebrow: "HARYANA GOVERNMENT SERVICES",
    heroTitle: "Government service information,",
    heroSubtitle: "Ask about land records, ration cards, and government schemes.",
    points: ["Answers with sources", "Voice input and output", "Simple guidance"],
    assistant: "Haryana Sahayak",
    ready: "AI service configured",
    setup: "Demo / setup status",
    corpusReady: "Knowledge base configured",
    corpusSetup: "Source data setup pending",
    welcome: "Hello! How can I help you?",
    suggestionsIntro: "Try one of these questions:",
    examples: [
      "How can I get a copy of my Jamabandi online?",
      "How do I add a name to a ration card?",
      "Who is eligible for old-age pension in Haryana?",
    ],
    citations: "Sources",
    collected: "Collected",
    verified: "Verified",
    refusalNote: "I won’t guess when verified information is unavailable.",
    loading: "Checking sources…",
    speak: "Ask by voice",
    placeholder: "Type your question…",
    inputLabel: "Your question",
    idle: "Use the microphone or type your question",
    searching: "Searching official sources…",
    answered: "Answer prepared with sources.",
    seeMessage: "Please see the message below.",
    connectionError: "Could not reach the server. Please try again shortly.",
    rateLimitError: "Too many requests. Please wait a minute and try again.",
    badRequestError: "Please enter a valid question between 2 and 500 characters.",
    send: "Send question",
    connectionStatus: "Connection unavailable.",
    micUnsupported: "Use Chrome for voice input.",
    listening: "Listening…",
    speechError: "Could not understand the audio. Please try again.",
    disclaimerTitle: "Important:",
    disclaimer: "This assistant provides general information and is not a government official or legal adviser. Confirm details with the relevant government portal, tehsil, or Saral Kendra before applying or taking legal action. Do not share your Aadhaar number or other private information in chat.",
    footer: "Simple digital guidance for citizens",
    language: "Language",
    choose: "Choose your language",
    choosePrompt: "Choose your language",
  },
};
export default function App() {
  const [language, setLanguage] = useState(readSavedLanguage);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState([]);
  const [status, setStatus] = useState("");
  const [recording, setRecording] = useState(false);
  const [voice, setVoice] = useState(true);
  const [health, setHealth] = useState(null);
  const bottom = useRef(null);
  const recognition = useRef(null);
  const t = translations[language];
  useEffect(() => {
    if (language) {
      document.documentElement.lang = language === "ha" ? "bgc" : language;
      document.title = translations[language].title;
      document.querySelector('meta[name="description"]')?.setAttribute("content", translations[language].description);
    }
  }, [language]);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API}/api/status`, { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`Status check failed: ${r.status}`);
        return r.json();
      })
      .then(setHealth)
      .catch((err) => {
        if (err.name !== "AbortError") setHealth({ ready: false });
      });
    return () => {
      controller.abort();
      recognition.current?.stop();
      window.speechSynthesis?.cancel();
    };
  }, []);
  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [history, busy]);
  function speak(text) {
    if (!voice || !("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    const cleaned = String(text || "").replace(/\[\d+(?:\s*[,;]\s*\d+)*\]/g, "");
    const u = new SpeechSynthesisUtterance(cleaned);
    u.lang = language === "en" ? "en-IN" : "hi-IN";
    speechSynthesis.speak(u);
  }
  function toggleVoice() {
    setVoice((prev) => {
      if (prev) window.speechSynthesis?.cancel();
      return !prev;
    });
  }
  async function send(value = q) {
    const query = value.trim();
    if (query.length < 2 || busy) return;
    setHistory((h) => [...h, { role: "user", text: query }]);
    setQ("");
    setBusy(true);
    setStatus(t.searching);
    try {
      const r = await fetch(`${API}/api/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, language }),
      });
      let data = null;
      try {
        data = await r.json();
      } catch {}
      if (r.status === 429) {
        setHistory((h) => [
          ...h,
          { role: "assistant", status: "error", answer: t.rateLimitError, citations: [] },
        ]);
        setStatus(t.seeMessage);
        return;
      }
      if (r.status === 400) {
        setHistory((h) => [
          ...h,
          { role: "assistant", status: "error", answer: t.badRequestError, citations: [] },
        ]);
        setStatus(t.seeMessage);
        return;
      }
      if (!data || (!r.ok && data.status !== "error"))
        throw new Error(data?.error || "Request failed");
      setHistory((h) => [...h, { role: "assistant", ...data }]);
      if (
        data.status === "answered" ||
        data.status === "clarify" ||
        data.status === "refused"
      ) {
        speak(data.answer);
      }
      setStatus(data.status === "answered" ? t.answered : t.seeMessage);
    } catch {
      setHistory((h) => [
        ...h,
        {
          role: "assistant",
          status: "error",
          answer: t.connectionError,
          citations: [],
        },
      ]);
      setStatus(t.connectionStatus);
    } finally {
      setBusy(false);
    }
  }
  function chooseLanguage(value) {
    if (language !== value) window.speechSynthesis?.cancel();
    saveLanguage(value);
    setLanguage(value);
  }
  function toggleMic() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setStatus(t.micUnsupported);
      return;
    }
    if (recording) {
      recognition.current?.stop();
      return;
    }
    if (busy) return;
    const rec = new SR();
    recognition.current = rec;
    rec.lang = language === "en" ? "en-IN" : "hi-IN";
    rec.interimResults = false;
    rec.onstart = () => {
      setRecording(true);
      setStatus(t.listening);
    };
    rec.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      setQ(transcript);
      send(transcript);
    };
    rec.onerror = () => setStatus(t.speechError);
    rec.onend = () => setRecording(false);
    try {
      rec.start();
    } catch {
      setRecording(false);
      setStatus(t.speechError);
    }
  }
  if (!language) {
    return (
      <div className="app-shell language-gate">
        <main>
          <div className="language-gate-card">
            <span className="brand-mark"><Leaf size={22} /></span>
            <h1>{translations.en.choosePrompt}</h1>
            <p>{translations.hi.choose} / {translations.ha.choose}</p>
            <div className="language-options">
              {languages.map(({ code, label }) => (
                <button key={code} onClick={() => chooseLanguage(code)}>{label}</button>
              ))}
            </div>
          </div>
        </main>
      </div>
    );
  }
  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top">
          <span className="brand-mark">
            <Leaf size={22} />
          </span>
          <span>
            {t.brand}
            <small>{t.tagline}</small>
          </span>
        </a>
        <div className="top-actions">
          <label className="language-picker">
            <span>{t.language}</span>
            <select value={language} onChange={(e) => chooseLanguage(e.target.value)} aria-label={t.language}>
              {languages.map(({ code, label }) => <option key={code} value={code}>{label}</option>)}
            </select>
          </label>
          <span className="secure"><ShieldCheck size={15} /> {t.secure}</span>
          <button
            className="icon-btn"
            onClick={toggleVoice}
            title={voice ? t.voiceOn : t.voiceOff}
            aria-label={voice ? t.voiceOn : t.voiceOff}
          >
            {voice ? <Volume2 /> : <VolumeX />}
          </button>
        </div>
      </header>
      <main id="top">
        <section className="hero">
          <div className="eyebrow">
            <span /> {t.eyebrow}
          </div>
          <h1>
            {t.heroTitle}
            <br />
            <em>{t.heroEnding}</em>
          </h1>
          <p>
            {t.heroSubtitle}
          </p>
          <div className="hero-points">
            <span>
              <ShieldCheck /> {t.points[0]}
            </span>
            <span>
              <AudioLines /> {t.points[1]}
            </span>
            <span>
              <BookOpen /> {t.points[2]}
            </span>
          </div>
        </section>
        <section className="chat-wrap">
          <div className="chat-head">
            <div className="assistant-avatar">
              <Landmark />
            </div>
            <div>
              <b>{t.assistant}</b>
              <small>
                <span className="online-dot" />{" "}
                {health?.ready ? t.ready : t.setup}
              </small>
            </div>
            <div className="chat-head-right">
              {health?.corpusConfigured ? (
                <span className="corpus-ok">{t.corpusReady}</span>
              ) : (
                <span className="corpus-warn">
                  <AlertCircle size={14} /> {t.corpusSetup}
                </span>
              )}
            </div>
          </div>
          <div className="messages">
            <div className="welcome">
              <div className="welcome-icon">
                <MessageCircle />
              </div>
              <h2>{t.welcome}</h2>
              <p>{t.suggestionsIntro}</p>
              <div className="suggestions">
                {t.examples.map((x) => (
                  <button key={x} onClick={() => send(x)}>
                    {x}
                    <ArrowUp size={15} />
                  </button>
                ))}
              </div>
            </div>
            {history.map((m, i) => (
              <div className={`message-row ${m.role}`} key={i}>
                <div className="bubble">
                  {m.text || m.answer}
                  {m.role === "assistant" && m.citations?.length > 0 && (
                    <div className="citations">
                      <b>{t.citations}</b>
                      {m.citations
                        .filter((c) => isSafeCitationUrl(c.url))
                        .map((c) => (
                          <a
                            href={c.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            key={c.n}
                          >
                          <span>
                            [{c.n}] {c.title}
                          </span>
                          <small>
                            {t.collected}: {c.collected || "—"} · {t.verified}:{" "}
                            {c.verifiedOn || "—"} <ExternalLink size={12} />
                          </small>
                        </a>
                      ))}
                    </div>
                  )}
                  {m.role === "assistant" && m.status === "refused" && (
                    <div className="refusal-note">
                      {t.refusalNote}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {busy && (
              <div className="message-row assistant">
                <div className="bubble loading">
                  <i />
                  <i />
                  <i /> {t.loading}
                </div>
              </div>
            )}
            <div ref={bottom} />
          </div>
          <form
            className="composer"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <button
              type="button"
              className={`mic-btn ${recording ? "recording" : ""}`}
              onClick={toggleMic}
              disabled={busy && !recording}
              title={t.speak}
              aria-label={t.speak}
            >
              {recording ? <MicOff /> : <Mic />}
            </button>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              maxLength={500}
              placeholder={t.placeholder}
              aria-label={t.inputLabel}
            />
            <button
              className="send-btn"
              type="submit"
              disabled={busy || q.trim().length < 2}
              title={t.send}
              aria-label={t.send}
            >
              <ArrowUp />
            </button>
          </form>
          <div className="status-line">{status || t.idle}</div>
        </section>
        <div className="disclaimer">
          <ShieldCheck size={17} />
          <p>
            <b>{t.disclaimerTitle}</b> {t.disclaimer}
          </p>
        </div>
      </main>
      <footer>
        <span>{t.assistant}</span>
        <span>{t.footer}</span>
      </footer>
    </div>
  );
}
