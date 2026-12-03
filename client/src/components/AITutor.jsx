import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { sendTutorMessage } from "../services/api";
import "./AITutor.css";

const suggestions = [
  {
    icon: "💻",
    title: "Programming & Algorithms",
    prompt: "Explain algorithms and time complexity with simple examples.",
  },
  {
    icon: "🌐",
    title: "Computer Networking",
    prompt: "Explain the difference between TCP and UDP.",
  },
  {
    icon: "🧠",
    title: "Theory of Computation",
    prompt: "Teach me the difference between DFA and NFA.",
  },
  {
    icon: "⚙️",
    title: "System Development",
    prompt: "Explain the Software Development Life Cycle.",
  },
];

function AITutor() {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hello! Welcome to your CS ExitPrep AI Tutor. I am here to help you understand Computer Science concepts, practice exam questions, and prepare for your National Exit Exam. What would you like to learn today?",
    },
  ]);

  // Automatically scroll to the latest chat message
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, loading]);
  async function sendMessage() {
    const trimmedMessage = message.trim();

    if (!trimmedMessage || loading) return;

    // Get previous conversation messages.
    // Skip the initial welcome message.
    const conversationHistory = messages.slice(1).map(({ role, text }) => ({
      role,
      text,
    }));

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        text: trimmedMessage,
      },
    ]);

    setMessage("");
    setLoading(true);
    setError("");

    try {
      const data = await sendTutorMessage(trimmedMessage, conversationHistory);

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          text: data.response,
        },
      ]);
    } catch (error) {
      setError(
        error.message || "Unable to contact the AI Tutor. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSuggestion(prompt) {
    setMessage(prompt);
  }

  return (
    <section className="ai-tutor">
      {/* Heading */}
      <div className="ai-heading">
        <div>
          <span className="ai-eyebrow">YOUR PERSONAL LEARNING ASSISTANT</span>
          <h1>AI Tutor</h1>
          <p>Learn smarter. Understand deeper. Prepare with confidence.</p>
        </div>

        <div className="ai-status">
          <span className="ai-status-dot" />
          AI ASSISTANT
        </div>
      </div>

      {/* Welcome Banner */}
      <div className="ai-welcome-banner">
        <div className="ai-welcome-content">
          <span>CS EXITPREP INTELLIGENT LEARNING</span>
          <h2>Your Computer Science learning partner.</h2>
          <p>
            Explore difficult concepts, understand algorithms, and strengthen
            your knowledge for the National Exit Exam.
          </p>
        </div>

        <div className="ai-welcome-visual">
          <div className="ai-orbit orbit-one" />
          <div className="ai-orbit orbit-two" />
          <div className="ai-brain-icon">✧</div>
          <span className="ai-spark spark-one">✦</span>
          <span className="ai-spark spark-two">✧</span>
        </div>
      </div>

      {/* Main Chat Workspace */}
      <div className="ai-workspace">
        <div className="ai-chat-header">
          <div className="ai-chat-profile">
            <div className="ai-avatar">✦</div>

            <div>
              <h3>CS ExitPrep Assistant</h3>
              <span>
                <span className="ai-online-dot" />
                Ready to help you learn
              </span>
            </div>
          </div>

          <div className="ai-chat-label">LEARNING SESSION</div>
        </div>

        {/* Messages */}
        <div className="ai-chat-messages">
          {messages.map((item, index) => (
            <div key={index} className={`ai-message-row ${item.role}`}>
              {item.role === "assistant" && (
                <div className="ai-message-avatar">✦</div>
              )}

              <div className="ai-message-content">
                <span className="ai-message-author">
                  {item.role === "assistant" ? "CS ExitPrep Tutor" : "You"}
                </span>

                <div className="ai-message-bubble">
                  {item.role === "assistant" ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {item.text}
                    </ReactMarkdown>
                  ) : (
                    item.text
                  )}
                </div>
              </div>

              {item.role === "user" && <div className="ai-user-avatar">U</div>}
            </div>
          ))}

          {loading && (
            <div className="ai-message-row assistant">
              <div className="ai-message-avatar">✦</div>

              <div className="ai-message-content">
                <span className="ai-message-author">CS ExitPrep Tutor</span>

                <div className="ai-message-bubble">
                  Thinking about your question...
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
        {error && <div className="ai-error-message">{error}</div>}

        {/* Suggested Questions */}
        {messages.length === 1 && (
          <div className="ai-suggestions">
            <div className="ai-suggestions-heading">
              <span>✦</span>
              TRY ASKING ABOUT
            </div>

            <div className="ai-suggestion-grid">
              {suggestions.map((item) => (
                <button
                  className="ai-suggestion-card"
                  key={item.title}
                  onClick={() => handleSuggestion(item.prompt)}
                  type="button"
                >
                  <span>{item.icon}</span>
                  <strong>{item.title}</strong>
                  <small>Explore topic →</small>
                </button>
              ))}
            </div>
          </div>
        )}
        {/* Message Input */}
        <div className="ai-input-area">
          <div className="ai-input-wrapper">
            <input
              type="text"
              placeholder="Ask your Computer Science question..."
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") sendMessage();
              }}
              disabled={loading}
            />

            <button
              className="ai-send-button"
              onClick={sendMessage}
              disabled={!message.trim() || loading}
              type="button"
            >
              <span>Send</span>
              <span>➤</span>
            </button>
          </div>

          <p className="ai-input-note">
            Your CS ExitPrep learning assistant is ready to help you practice.
          </p>
        </div>
      </div>

      {/* Footer */}
      <div className="ai-footer">
        <span>✦</span>
        Every difficult concept becomes easier when you understand it step by
        step.
      </div>
    </section>
  );
}

export default AITutor;
