import { useState, useRef, useEffect } from "react";

// Point this at your backend. Override with a .env file (VITE_API_BASE_URL=...)
// if your backend isn't running on localhost:5000.
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

// Where we remember the current conversation's sessionId across page reloads.
const SESSION_STORAGE_KEY = "chatbot_session_id";

// Browser support for speech recognition varies by vendor prefix, and some
// browsers (e.g. Firefox) don't support it at all — the mic button is
// disabled automatically when it's missing.
const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [error, setError] = useState("");

  // Persist sessionId so a page refresh doesn't lose the conversation.
  const [sessionId, setSessionId] = useState(() =>
    localStorage.getItem(SESSION_STORAGE_KEY)
  );

  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);

  // Keep the chat scrolled to the newest message.
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // Set up speech recognition once, only if the browser supports it.
  useEffect(() => {
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-US";

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
  }, []);

  function toggleListening() {
    if (!recognitionRef.current) return;
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      recognitionRef.current.start();
      setIsListening(true);
    }
  }

  function speak(text) {
    if (!voiceEnabled || !("speechSynthesis" in window)) return;

    console.log("About to speak:", text); // TEMP debug line — remove once confirmed working

    window.speechSynthesis.cancel(); // cut off any reply still being read

    // Chrome has a known bug where calling speak() immediately after
    // cancel() silently drops the new utterance, because cancel() hasn't
    // actually finished resetting the speech engine yet even though it
    // returns synchronously. A short delay avoids the race.
    setTimeout(() => {
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
    }, 50);
  }

  function saveSessionId(id) {
    setSessionId(id);
    localStorage.setItem(SESSION_STORAGE_KEY, id);
  }

  async function sendMessage(e) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;

    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");
    setIsLoading(true);
    setError("");

    try {
      const res = await fetch(`${API_BASE_URL}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed, sessionId }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong.");

      if (data.sessionId) saveSessionId(data.sessionId);

      setMessages((prev) => [...prev, { role: "model", text: data.reply }]);
      speak(data.reply);
    } catch (err) {
      setError(err.message || "Failed to reach the server.");
    } finally {
      setIsLoading(false);
    }
  }

  function startNewConversation() {
    if (sessionId) {
      // Best-effort cleanup on the server; UI resets either way.
      fetch(`${API_BASE_URL}/chat/${sessionId}/reset`, { method: "POST" })
        .then((res) => res.json())
        .then((data) => data.sessionId && saveSessionId(data.sessionId))
        .catch(() => {});
    }
    setMessages([]);
    setError("");
  }

  return (
    <div className="hero">
      <h1>AI Chat Assistant</h1>
      <p className="hero-subtitle">
        Ask me anything — I'll remember our conversation as we go.
      </p>

      <div className="hero-chat-box" onClick={() => setIsOpen(true)}>
        <div className="hero-chat-icon">💬</div>
        <h2>Start chatting</h2>
        <p>Click to open the assistant</p>
      </div>

      {isOpen && (
        <div className="chat-window">
          <div className="chat-header">
            <span>AI Chat Assistant</span>
            <div>
              <button
                className="close-btn"
                onClick={startNewConversation}
                title="Start a new conversation"
              >
                🔄
              </button>
              <button
                className="close-btn"
                onClick={() => setIsOpen(false)}
                title="Close"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="chat-messages">
            {messages.length === 0 && (
              <div className="chat-bubble model">
                Hi! Ask me anything to get started.
              </div>
            )}

            {messages.map((msg, i) => (
              <div key={i} className={`chat-bubble ${msg.role}`}>
                {msg.text}
              </div>
            ))}

            {isLoading && (
              <div className="chat-bubble model typing">Typing…</div>
            )}

            {error && <div className="chat-bubble model">⚠️ {error}</div>}

            <div ref={messagesEndRef} />
          </div>

          <form className="chat-input-row" onSubmit={sendMessage}>
            <button
              type="button"
              className={`mic-btn ${isListening ? "listening" : ""}`}
              onClick={toggleListening}
              disabled={!SpeechRecognition}
              title={
                SpeechRecognition
                  ? "Speak your message"
                  : "Voice input isn't supported in this browser"
              }
            >
              🎤
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type a message..."
              disabled={isLoading}
            />
            <button
              className="send-btn"
              type="submit"
              disabled={isLoading || !input.trim()}
            >
              Send
            </button>
          </form>

          <label className="voice-toggle">
            <input
              type="checkbox"
              checked={voiceEnabled}
              onChange={(e) => setVoiceEnabled(e.target.checked)}
            />
            Read replies aloud
          </label>
        </div>
      )}
    </div>
  );
}

export default ChatWidget;