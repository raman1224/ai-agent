"use client";

import { useMemo } from "react";
import MessageBubble from "./MessageBubble";
import { useAppSelector } from "@/redux/hooks";
import { Code2, Lightbulb } from "lucide-react";

const SUGGESTIONS = [
  {
    icon: Code2,
    title: "Write some code",
    description: "Build something or fix a coding problem.",
  },
  {
    icon: Lightbulb,
    title: "Explain something",
    description: "Understand a difficult topic simply.",
  },
];

function MessageList() {
  const messages = useAppSelector((state) => state.message.messages);

  const isEmpty = messages.length === 0;

  const renderedMessages = useMemo(
    () =>
      messages.map((message, index) => (
        <div key={message._id ?? `${message.role}-${index}`} className="w-full">
          <MessageBubble
            role={message.role}
            content={message.content}
            images={message.images || []}
          />
        </div>
      )),
    [messages]
  );

  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-smooth px-3 sm:px-5">
      {isEmpty ? (
        <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col items-center justify-center px-2 text-center">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg text-indigo-400 sm:h-16 sm:w-16">
            <img src="/ai.webp" alt="logo" className="h-full w-full object-contain" />
          </div>

          <p className="mt-4 mb-2 text-[10px] font-medium uppercase tracking-[0.18em] text-indigo-400 sm:text-xs">
            Your AI workspace
          </p>

          <h1 className="text-xl font-semibold tracking-tight text-zinc-100 sm:text-2xl md:text-3xl">
            What can I help you with?
          </h1>

          <p className="mt-2 max-w-md text-xs leading-5 text-zinc-500 sm:mt-3 sm:text-sm sm:leading-6">
            Ask a question, work on an idea, write some code or explore
            something new. Let&apos;s get started.
          </p>

          <div className="mt-6 grid w-full grid-cols-1 gap-2.5 sm:mt-8 sm:grid-cols-2">
            {SUGGESTIONS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="group rounded-xl border border-white/[0.07] bg-[#17181e] p-3 text-left transition hover:border-indigo-400/30 hover:bg-[#1c1d25] sm:p-3.5"
                >
                  <div className="mb-2.5 flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.05] text-zinc-400 transition group-hover:bg-indigo-500/10 group-hover:text-indigo-300 sm:mb-3 sm:h-9 sm:w-9">
                    <Icon size={16} />
                  </div>
                  <h3 className="text-xs font-medium text-zinc-200 sm:text-sm">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-[11px] leading-4 text-zinc-500 sm:text-xs sm:leading-5">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>

          <p className="mt-6 text-[10px] text-zinc-600 sm:mt-8 sm:text-[11px]">
            Built to help you think, create and build.
          </p>
        </div>
      ) : (
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 py-4 sm:gap-6 sm:py-8">
          {renderedMessages}
        </div>
      )}
    </div>
  );
}

export default MessageList;