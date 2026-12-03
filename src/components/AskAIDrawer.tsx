"use client";

import { useEffect, useRef, useState } from "react";
import { Send, Sparkles, X } from "lucide-react";
import { useShellDrawer } from "@/components/shell/ShellDrawerContext";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface AskAIDrawerProps {
  open?: boolean;
  onClose?: () => void;
}

const STARTERS = [
  "How does Synapse.PL hit 17s on a $269 FPGA?",
  "What did the Ad Measurement Study prove?",
  "Summarize Vikram's AI & data engineering stack.",
];

export default function AskAIDrawer({ open, onClose }: AskAIDrawerProps) {
  const { activeDrawer, renderedDrawer, isDesktopPush, closeAll } = useShellDrawer();
  const isOpen = open ?? activeDrawer === "ai";
  const handleClose = onClose ?? closeAll;

  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "Ask me anything about Vikram's FPGA accelerators, forecasting pipelines, RAG systems, or how his work fits your team's workflow.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const drawerRootRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const rootEl = drawerRootRef.current;
    if (!rootEl) return;

    let lastTouchY = 0;

    const shouldBlockScroll = (target: EventTarget | null, deltaY: number): boolean => {
      const targetEl = target instanceof Element ? target : null;
      const scrollEl = targetEl?.closest('[data-drawer-scroll="true"]') as HTMLElement | null;
      if (!scrollEl) return true;

      const { scrollTop, scrollHeight, clientHeight } = scrollEl;
      if (scrollHeight <= clientHeight) return true;

      const atTop = scrollTop <= 0;
      const atBottom = scrollTop + clientHeight >= scrollHeight - 1;
      if ((atTop && deltaY < 0) || (atBottom && deltaY > 0)) {
        return true;
      }
      return false;
    };

    const handleWheel = (e: WheelEvent) => {
      e.stopPropagation();
      if (shouldBlockScroll(e.target, e.deltaY)) {
        e.preventDefault();
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        lastTouchY = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      e.stopPropagation();
      const currentY = e.touches[0]?.clientY ?? lastTouchY;
      const deltaY = lastTouchY - currentY;
      lastTouchY = currentY;
      if (shouldBlockScroll(e.target, deltaY)) {
        e.preventDefault();
      }
    };

    rootEl.addEventListener("wheel", handleWheel, { passive: false });
    rootEl.addEventListener("touchstart", handleTouchStart, { passive: true });
    rootEl.addEventListener("touchmove", handleTouchMove, { passive: false });

    return () => {
      rootEl.removeEventListener("wheel", handleWheel);
      rootEl.removeEventListener("touchstart", handleTouchStart);
      rootEl.removeEventListener("touchmove", handleTouchMove);
    };
  }, [isOpen, isDesktopPush]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const nextMessages: Message[] = [...messages, { role: "user", content: trimmed }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: messages.map((m) => ({
            role: m.role === "user" ? "user" : "assistant",
            text: m.content,
          })),
        }),
      });

      if (!res.ok) throw new Error("API error");
      const data = await res.json();
      const reply = data.reply || data.message || data.content || "No response returned.";
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "Couldn't reach /api/chat right now (check your local .env API key). You can still inspect all 16 case studies and download the CV directly.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const drawerInner = (
    <>
      <div className="flex items-center justify-between border-b border-white/10 pb-4">
        <div className="flex items-center gap-2 font-mono-tech text-xs text-[#E5B869]">
          <Sparkles className="h-4 w-4" />
          <span>ASK AI</span>
        </div>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close Ask AI"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-[#8A909E] hover:text-[#F4F5F7]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div
        data-drawer-scroll="true"
        className="mt-4 flex-1 space-y-3 overflow-y-auto overscroll-contain pr-1"
      >
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`rounded-xl px-4 py-3 text-xs leading-relaxed ${
              m.role === "user"
                ? "ml-8 border border-[#E5B869]/30 bg-[#E5B869]/10 text-[#F4F5F7]"
                : "mr-6 border border-white/10 bg-[#060709]/80 text-[#F4F5F7]/85"
            }`}
          >
            {m.content}
          </div>
        ))}
        {loading && (
          <div className="mr-6 rounded-xl border border-white/10 bg-[#060709]/80 px-4 py-3 font-mono-tech text-[11px] text-[#38BDF8]">
            Thinking...
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {STARTERS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendMessage(q)}
            className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[10px] text-[#8A909E] hover:border-[#E5B869]/40 hover:text-[#F4F5F7]"
          >
            {q}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="mt-3 flex items-center gap-2 border-t border-white/10 pt-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about a project or workflow..."
          className="flex-1 rounded-full border border-white/15 bg-[#060709] px-4 py-2 text-xs text-[#F4F5F7] placeholder:text-[#8A909E] focus:border-[#E5B869]/60 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#E5B869] text-[#060709] transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </>
  );

  if (isDesktopPush) {
    const isVisible = renderedDrawer === "ai";
    return (
      <aside
        ref={(el) => {
          drawerRootRef.current = el;
        }}
        aria-label="Ask AI"
        aria-hidden={!isOpen}
        data-ask-ai-bay
        data-drawer-root="true"
        className={`fixed top-0 right-0 z-10 flex h-screen w-[420px] flex-col border-l border-white/10 bg-[#060709] p-5 transition-opacity duration-200 ${
          isVisible ? "visible opacity-100" : "invisible pointer-events-none opacity-0"
        } ${isOpen ? "pointer-events-auto" : "pointer-events-none"}`}
      >
        {drawerInner}
      </aside>
    );
  }

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm"
      onClick={handleClose}
    >
      <div
        ref={(el) => {
          drawerRootRef.current = el;
        }}
        data-drawer-root="true"
        className="obsidian-card flex h-full w-full max-w-md flex-col border-l border-white/15 p-5"
        onClick={(e) => e.stopPropagation()}
      >
        {drawerInner}
      </div>
    </div>
  );
}
