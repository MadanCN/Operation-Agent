import React, { useEffect, useRef, useState } from "react";
import { X, Send, Loader2 } from "lucide-react";
import axios from "axios";

const SESSION_KEY = "oa_conversation";
const INITIAL_GREETING = {
  id: "sys-greeting",
  role: "assistant",
  text: "Hello — I'm the Operations Assistant. How can I help you today?",
  ts: new Date().toISOString(),
};

function timestampIso() {
  return new Date().toISOString();
}

export default function ChatDrawer({ open, onClose }) {
  const [messages, setMessages] = useState(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    return [INITIAL_GREETING];
  });

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState("Connected");
  const [error, setError] = useState(null);
  const listRef = useRef(null);

  const webhookUrl = import.meta.env.VITE_N8N_WEBHOOK_URL || "";

  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(messages));
    } catch {}
    // auto-scroll to bottom when messages change
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight + 200;
    }
  }, [messages]);

  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape" && open) {
        onClose();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // close on backdrop click handled in markup

  function addMessage(msg) {
    setMessages((m) => [...m, msg]);
  }

  async function sendToN8n(userMessage, attempt = 1) {
    if (!webhookUrl) {
      throw new Error("Webhook URL not configured.");
    }

    // basic payload; adapt as needed for your n8n flow
    const payload = {
      message: userMessage.text,
      conversationId: messages[0]?.conversationId || null,
      metadata: { client: "operations-assistant-ui", ts: timestampIso() },
    };

    try {
      const resp = await axios.post(webhookUrl, payload, {
        timeout: 20000,
        headers: {
          "Content-Type": "application/json",
        },
      });
      return resp.data;
    } catch (err) {
      if (attempt < 3) {
        // exponential backoff
        await new Promise((r) => setTimeout(r, 500 * attempt));
        return sendToN8n(userMessage, attempt + 1);
      }
      throw err;
    }
  }

  async function handleSend(e) {
    if (e) e.preventDefault();
    if (!input.trim() || loading) return;

    setError(null);
    const userMsg = {
      id: `u-${Date.now()}`,
      role: "user",
      text: input.trim(),
      ts: timestampIso(),
    };
    addMessage(userMsg);
    setInput("");
    setLoading(true);
    setStatusMessage("Sending...");

    try {
      const data = await sendToN8n(userMsg);
      // Expect data.reply or adapt
      const replyText =
        (data && (data.reply || data.text || data.message)) ||
        "No response returned from server.";
      const assistantMsg = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: replyText,
        ts: timestampIso(),
      };
      addMessage(assistantMsg);
      setStatusMessage("Connected");
    } catch (err) {
      console.error("n8n request failed:", err);
      setError("Failed to send message. Please try again.");
      setStatusMessage("Disconnected");
      // System message about failure
      addMessage({
        id: `err-${Date.now()}`,
        role: "system",
        text: "Failed to get a response from the assistant. Please try again.",
        ts: timestampIso(),
      });
    } finally {
      setLoading(false);
    }
  }

  function clearConversation() {
    const keep = [INITIAL_GREETING];
    setMessages(keep);
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(keep));
    } catch {}
  }

  return (
    <>
      {/* Backdrop */}
      <div
        aria-hidden={!open}
        onClick={onClose}
        className={`fixed inset-0 bg-black/40 transition-opacity z-50 ${open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}
      />

      {/* Drawer */}
      <aside
        className={`fixed top-0 right-0 h-full z-[60] flex flex-col bg-white shadow-2xl transition-transform duration-300 ease-in-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
        style={{ width: "min(100%, 420px)" }}
        role="dialog"
        aria-modal="true"
        aria-label="Operations Assistant"
      >
        <header className="flex items-center justify-between px-4 py-3 border-b">
          <div>
            <h2 className="text-lg font-semibold text-primary">Operations Assistant</h2>
            <p className="text-xs text-gray-500">{statusMessage}</p>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={clearConversation}
              title="Clear conversation"
              className="text-sm text-gray-500 hover:text-gray-700 px-2 py-1 rounded"
            >
              Clear
            </button>
            <button
              aria-label="Close chat"
              onClick={onClose}
              className="p-2 rounded hover:bg-gray-100"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-hidden flex flex-col">
          <div
            ref={listRef}
            className="flex-1 overflow-y-auto p-4 space-y-4 chat-scroll"
            style={{ backgroundColor: "#f8fafc" }}
          >
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[80%] break-words px-4 py-2 rounded-lg ${
                    m.role === "user"
                      ? "bg-accent text-white rounded-br-none"
                      : m.role === "assistant"
                      ? "bg-white text-gray-800 shadow"
                      : "bg-yellow-50 text-gray-800"
                  }`}
                >
                  <div className="text-sm whitespace-pre-wrap">{m.text}</div>
                  <div className="text-[10px] text-gray-400 mt-1 text-right">
                    {new Date(m.ts).toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {error && (
            <div className="px-4 py-2 text-sm text-red-600">{error}</div>
          )}

          <form onSubmit={handleSend} className="px-4 py-3 border-t bg-white">
            <div className="flex items-center gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                disabled={loading}
                placeholder="Type your message..."
                className="flex-1 px-3 py-2 bg-gray-50 border rounded focus:outline-none focus:ring-2 focus:ring-accent"
                aria-label="Type your message"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className={`inline-flex items-center px-3 py-2 rounded bg-accent text-white disabled:opacity-60`}
                aria-label="Send message"
              >
                {loading ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />}
              </button>
            </div>
            <div className="mt-2 text-xs text-gray-400">
              Press Enter to send • ESC to close
            </div>
          </form>
        </div>
      </aside>
    </>
  );
}