import React, { useEffect, useState } from "react";
import FloatingChatButton from "./components/FloatingChatButton";
import ChatDrawer from "./components/ChatDrawer";

/**
 * Root App: holds global state for drawer open/close so it can be persisted in sessionStorage.
 */
export default function App() {
  const [open, setOpen] = useState(() => {
    try {
      const saved = sessionStorage.getItem("oa_drawer_open");
      return saved ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      sessionStorage.setItem("oa_drawer_open", JSON.stringify(open));
    } catch {}
  }, [open]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Main page content placeholder */}
      <main className="p-8">
        <h1 className="text-2xl font-semibold text-primary mb-4">
          Operations Dashboard (placeholder)
        </h1>
        <p className="text-gray-600">This is a demo page. Click the chat button at bottom-right to open the Operations Assistant.</p>
      </main>

      <FloatingChatButton onOpen={() => setOpen(true)} />

      <ChatDrawer open={open} onClose={() => setOpen(false)} />
    </div>
  );
}