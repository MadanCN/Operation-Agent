import React from "react";
import { MessageSquare } from "lucide-react";

export default function FloatingChatButton({ onOpen, badgeCount = 0 }) {
  return (
    <button
      aria-label="Open Operations Assistant"
      onClick={onOpen}
      className="fixed right-6 bottom-6 z-[60] flex items-center justify-center w-14 h-14 rounded-full bg-accent text-white shadow-lg hover:shadow-2xl transition-transform transform hover:-translate-y-0.5 focus:outline-none"
    >
      <MessageSquare size={22} />
      {badgeCount > 0 && (
        <span className="absolute top-3 right-3 inline-flex items-center justify-center px-2 py-0.5 rounded-full text-xs font-semibold bg-red-500">
          {badgeCount}
        </span>
      )}
    </button>
  );
}