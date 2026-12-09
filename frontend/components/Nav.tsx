"use client";

import { Menu, MessageSquare } from "lucide-react";
import { useAppSelector } from "@/redux/hooks";

interface NavProps {
  onMobileMenuClick: () => void;
}

function Nav({ onMobileMenuClick }: NavProps) {
  const selectedConversation = useAppSelector(
    (state) => state.conversation.selectedConversation
  );

  const messages = useAppSelector((state) => state.message.messages);

  return (
    <header className="flex h-[56px] shrink-0 items-center justify-between gap-2 border-b border-white/[0.07] px-3 sm:h-[60px] sm:px-6">
      <div className="flex min-w-0 items-center gap-2">
        {/* Mobile hamburger */}
        <button
          type="button"
          onClick={onMobileMenuClick}
          aria-label="Open menu"
          className="rounded-lg p-2 text-zinc-400 transition hover:bg-white/[0.06] hover:text-white md:hidden"
        >
          <Menu size={20} />
        </button>

        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-indigo-400">
          {selectedConversation ? (
            <MessageSquare size={16} />
          ) : (
            <img src="/ai.webp" alt="logo" className="h-9 w-9 object-contain" />
          )}
        </div>

        <div className="min-w-0">
          <h2 className="truncate text-xs font-medium text-zinc-200 sm:text-sm">
            {selectedConversation?.title || "New conversation"}
          </h2>
          <p className="hidden text-[10px] text-zinc-500 sm:block">Nirnaaya AI</p>
        </div>
      </div>

      <span className="shrink-0 rounded-full border border-white/[0.07] bg-white/[0.03] px-2.5 py-1 text-[10px] text-zinc-500 sm:text-xs">
        {messages.length} {messages.length === 1 ? "message" : "messages"}
      </span>
    </header>
  );
}

export default Nav;