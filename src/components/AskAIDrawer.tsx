"use client";

import { useEffect, useRef, useState } from "react";
import { Send, Sparkles, X } from "lucide-react";
import { useShellDrawer } from "@/components/shell/ShellDrawerContext";
import { answerFromLocalContext } from "@/app/lib/chat-context";
import {
  isDesktopWebGPUAvailable,
  isWebGPUReady,
  loadWebGPUEngine,
  streamWebGPUReply,
  type WebGPUStage,
} from "@/lib/webgpu-llm";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface AskAIDrawerProps {
  open?: boolean;
  onClose?: () => void;
}

type EngineMode = "local" | "webgpu";
type WebGPUStatus = "idle" | "loading" | "ready" | "error";

const STARTERS = [
  "How does Synapse.PL hit 17s on a $269 FPGA?",
  "What did the Ad Measurement Study prove?",
  "Summarize Vikram's AI & data engineering stack.",
];

export default function AskAIDrawer({ open, onClose }: AskAIDrawerProps) {
  const { activeDrawer, renderedDrawer, isDesktopPush, closeAll } =
    useShellDrawer();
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

  const [webgpuSupported, setWebgpuSupported] = useState(false);
  const [engineMode, setEngineMode] = useState<EngineMode>("local");
  const [webgpuStatus, setWebgpuStatus] = useState<WebGPUStatus>("idle");
  const [loadProgress, setLoadProgress] = useState(0);
  const [loadStage, setLoadStage] = useState<WebGPUStage>("FETCHING WEIGHTS");
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);

  const drawerRootRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setWebgpuSupported(isDesktopWebGPUAvailable());
    if (isWebGPUReady()) {
      setWebgpuStatus("ready");
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const rootEl = drawerRootRef.current;
    if (!rootEl) return;

    let lastTouchY = 0;

    const shouldBlockScroll = (
      target: EventTarget | null,
      deltaY: number
    ): boolean => {
      const targetEl = target instanceof Element ? target : null;
      const scrollEl = targetEl?.closest(
        '[data-drawer-scroll="true"]'
      ) as HTMLElement | null;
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

  const handleEnableWebGPU = async () => {
    if (webgpuStatus === "loading") return;
    if (isWebGPUReady()) {
      setWebgpuStatus("ready");
      setEngineMode("webgpu");
      setFallbackNotice(null);
      return;
    }

    setWebgpuStatus("loading");
    setLoadProgress(2);
    setLoadStage("FETCHING WEIGHTS");
    setFallbackNotice(null);

    try {
      await loadWebGPUEngine((report) => {
        setLoadProgress(report.progress);
        setLoadStage(report.stage);
      });
      setWebgpuStatus("ready");
      setEngineMode("webgpu");
    } catch {
      setWebgpuStatus("error");
      setEngineMode("local");
      setFallbackNotice("WEBGPU UNAVAILABLE // LOCAL INDEX ACTIVE");
    }
  };

  const sendMessage = async (text: string) => {
    const trimmed = text.slice(0, 500).trim();
    if (!trimmed || loading) return;

    const userMsg: Message = { role: "user", content: trimmed };
    const grounded = answerFromLocalContext(trimmed);

    setInput("");
    setFallbackNotice(null);

    if (engineMode !== "webgpu" || !isWebGPUReady()) {
      setMessages((prev) => [
        ...prev,
        userMsg,
        { role: "assistant", content: grounded },
      ]);
      return;
    }

    setLoading(true);
    setMessages((prev) => [
      ...prev,
      userMsg,
      { role: "assistant", content: "" },
    ]);

    try {
      const streamed = await streamWebGPUReply(trimmed, grounded, (partial) => {
        setMessages((prev) => {
          const updated = [...prev];
          const lastIdx = updated.length - 1;
          if (lastIdx >= 0 && updated[lastIdx].role === "assistant") {
            updated[lastIdx] = { role: "assistant", content: partial };
          }
          return updated;
        });
      });

      setMessages((prev) => {
        const updated = [...prev];
        const lastIdx = updated.length - 1;
        if (lastIdx >= 0 && updated[lastIdx].role === "assistant") {
          updated[lastIdx] = { role: "assistant", content: streamed };
        }
        return updated;
      });
    } catch {
      setEngineMode("local");
      setWebgpuStatus("error");
      setFallbackNotice("WEBGPU FALLBACK // LOCAL INDEX ACTIVE");
      setMessages((prev) => {
        const updated = [...prev];
        const lastIdx = updated.length - 1;
        if (lastIdx >= 0 && updated[lastIdx].role === "assistant") {
          updated[lastIdx] = { role: "assistant", content: grounded };
        }
        return updated;
      });
    } finally {
      setLoading(false);
    }
  };

  const isWebGPUActive = engineMode === "webgpu" && webgpuStatus === "ready";

  const drawerInner = (
    <>
      <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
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

      {/* Zero-API Engine Status & Desktop WebGPU Bar */}
      <div
        data-ai-engine-bar="true"
        className="mt-2.5 border border-white/[0.08] bg-[#0C0E13] px-2.5 py-2 font-mono text-[9.5px] tracking-[0.05em] tabular-nums"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 shrink-0 ${
                isWebGPUActive ? "bg-[#E5B869]" : "bg-[#38BDF8]"
              }`}
            />
            <span className="uppercase text-[#F4F5F7]/90">
              {webgpuStatus === "loading"
                ? `LOADING WEBGPU // ${loadProgress}%`
                : isWebGPUActive
                  ? "ENGINE // WEBGPU ON-DEVICE"
                  : "ENGINE // LOCAL INDEX (0 API CALLS)"}
            </span>
          </div>

          {webgpuSupported && webgpuStatus !== "loading" && (
            <>
              {isWebGPUActive ? (
                <button
                  type="button"
                  onClick={() => setEngineMode("local")}
                  className="shrink-0 border border-white/[0.12] bg-[#060709] px-2 py-1 text-[9px] uppercase text-[#8A909E] transition-colors hover:border-white/30 hover:text-[#F4F5F7]"
                >
                  [ SWITCH TO INSTANT ]
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleEnableWebGPU}
                  title="One-time ~350-650 MB browser cache download, runs on your GPU"
                  className="shrink-0 border border-[#38BDF8]/35 bg-[#38BDF8]/[0.08] px-2 py-1 text-[9px] uppercase text-[#38BDF8] transition-colors hover:border-[#38BDF8]/70 hover:bg-[#38BDF8]/15"
                >
                  {webgpuStatus === "ready"
                    ? "[ USE WEBGPU ]"
                    : "[ LOAD WEBGPU LLM ]"}
                </button>
              )}
            </>
          )}
        </div>

        {webgpuStatus === "loading" && (
          <div className="mt-2 space-y-1">
            <div className="h-[2px] w-full bg-white/[0.08]">
              <div
                className="h-full w-full origin-left bg-[#38BDF8] transition-transform duration-150"
                style={{ transform: `scaleX(${Math.max(0.02, loadProgress / 100)})` }}
              />
            </div>
            <div className="text-[9px] uppercase text-[#8A909E]">
              {loadStage} (INSTANT LOCAL Q&amp;A READY BELOW)
            </div>
          </div>
        )}

        {webgpuSupported && webgpuStatus === "idle" && (
          <div className="mt-1 text-[9px] text-[#8A909E]">
            OPT-IN GPU CACHE (~350-650 MB, ZERO EXTERNAL API)
          </div>
        )}

        {fallbackNotice && (
          <div className="mt-1 text-[9px] text-[#E5B869]">{fallbackNotice}</div>
        )}
      </div>

      <div
        data-drawer-scroll="true"
        className="mt-3.5 flex-1 space-y-3 overflow-y-auto overscroll-contain pr-1"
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
            {m.content || (loading && idx === messages.length - 1 ? "Generating on GPU..." : "")}
          </div>
        ))}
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
