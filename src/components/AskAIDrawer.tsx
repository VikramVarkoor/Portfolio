"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
  id: number;
  role: "user" | "assistant";
  content: string;
  thinking?: boolean;
  thoughtSeconds?: string;
  streaming?: boolean;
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

const THINKING_STEPS = [
  "Scanning portfolio index",
  "Cross-referencing telemetry",
  "Composing grounded reply",
] as const;

function splitSourceTag(
  content: string,
  isStreaming?: boolean
): { body: string; source: string | null } {
  const fullMatch = content.match(/\s*(\[source:[^\]]+\])\s*$/i);
  if (fullMatch) {
    return {
      body: content.slice(0, fullMatch.index).trimEnd(),
      source: fullMatch[1],
    };
  }
  if (isStreaming) {
    const partialMatch = content.match(/\s*\[source:[^\]]*$/i);
    if (partialMatch && partialMatch.index !== undefined) {
      return {
        body: content.slice(0, partialMatch.index).trimEnd(),
        source: null,
      };
    }
  }
  return { body: content, source: null };
}

export default function AskAIDrawer({ open, onClose }: AskAIDrawerProps) {
  const { activeDrawer, renderedDrawer, isDesktopPush, closeAll } =
    useShellDrawer();
  const isOpen = open ?? activeDrawer === "ai";
  const handleClose = onClose ?? closeAll;

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 0,
      role: "assistant",
      content:
        "Ask me anything about Vikram's FPGA accelerators, forecasting pipelines, RAG systems, or how his work fits your team's workflow.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [thinkingStepIdx, setThinkingStepIdx] = useState(0);

  const [webgpuSupported, setWebgpuSupported] = useState(false);
  const [engineMode, setEngineMode] = useState<EngineMode>("local");
  const [webgpuStatus, setWebgpuStatus] = useState<WebGPUStatus>("idle");
  const [loadProgress, setLoadProgress] = useState(0);
  const [loadStage, setLoadStage] = useState<WebGPUStage>("FETCHING WEIGHTS");
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);

  const drawerRootRef = useRef<HTMLElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const msgIdRef = useRef(1);
  const sessionIdRef = useRef(0);
  const thinkTimeoutRef = useRef<number | null>(null);
  const stepIntervalRef = useRef<number | null>(null);
  const streamIntervalRef = useRef<number | null>(null);

  const clearLocalTimers = useCallback(() => {
    if (thinkTimeoutRef.current !== null) {
      window.clearTimeout(thinkTimeoutRef.current);
      thinkTimeoutRef.current = null;
    }
    if (stepIntervalRef.current !== null) {
      window.clearInterval(stepIntervalRef.current);
      stepIntervalRef.current = null;
    }
    if (streamIntervalRef.current !== null) {
      window.clearInterval(streamIntervalRef.current);
      streamIntervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      sessionIdRef.current += 1;
      clearLocalTimers();
    };
  }, [clearLocalTimers]);

  useEffect(() => {
    setWebgpuSupported(isDesktopWebGPUAvailable());
    if (isWebGPUReady()) {
      setWebgpuStatus("ready");
    }
  }, []);

  useEffect(() => {
    const scrollEl = scrollContainerRef.current;
    if (!scrollEl || !isOpen) return;
    scrollEl.scrollTop = scrollEl.scrollHeight;
  }, [messages, thinkingStepIdx, isOpen]);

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

    clearLocalTimers();
    const currentSession = ++sessionIdRef.current;

    const userMsg: Message = {
      id: msgIdRef.current++,
      role: "user",
      content: trimmed,
    };
    const assistantId = msgIdRef.current++;
    const grounded = answerFromLocalContext(trimmed);
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    setInput("");
    setFallbackNotice(null);
    setThinkingStepIdx(0);

    if (engineMode !== "webgpu" || !isWebGPUReady()) {
      if (reducedMotion) {
        setMessages((prev) => [
          ...prev,
          userMsg,
          { id: assistantId, role: "assistant", content: grounded },
        ]);
        return;
      }

      const thinkDurationMs = 1100 + Math.floor(Math.random() * 501);
      const thoughtSecs = (thinkDurationMs / 1000).toFixed(1);

      setMessages((prev) => [
        ...prev,
        userMsg,
        {
          id: assistantId,
          role: "assistant",
          content: "",
          thinking: true,
        },
      ]);

      stepIntervalRef.current = window.setInterval(() => {
        if (sessionIdRef.current !== currentSession) return;
        setThinkingStepIdx((prev) => (prev + 1) % THINKING_STEPS.length);
      }, 420);

      thinkTimeoutRef.current = window.setTimeout(() => {
        if (sessionIdRef.current !== currentSession) return;
        if (stepIntervalRef.current !== null) {
          window.clearInterval(stepIntervalRef.current);
          stepIntervalRef.current = null;
        }
        thinkTimeoutRef.current = null;

        const tokens = grounded.split(/(\s+)/);
        const step = Math.max(2, Math.ceil(tokens.length / 36));
        let cursor = step;

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  thinking: false,
                  thoughtSeconds: thoughtSecs,
                  streaming: cursor < tokens.length,
                  content: tokens.slice(0, cursor).join(""),
                }
              : m
          )
        );

        if (cursor >= tokens.length) return;

        streamIntervalRef.current = window.setInterval(() => {
          if (sessionIdRef.current !== currentSession) return;
          cursor += step;
          const done = cursor >= tokens.length;

          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    streaming: !done,
                    content: done ? grounded : tokens.slice(0, cursor).join(""),
                  }
                : m
            )
          );

          if (done && streamIntervalRef.current !== null) {
            window.clearInterval(streamIntervalRef.current);
            streamIntervalRef.current = null;
          }
        }, 14);
      }, thinkDurationMs);

      return;
    }

    setLoading(true);
    const gpuThinkStart = Date.now();
    let receivedFirstToken = false;

    setMessages((prev) => [
      ...prev,
      userMsg,
      {
        id: assistantId,
        role: "assistant",
        content: "",
        thinking: !reducedMotion,
      },
    ]);

    if (!reducedMotion) {
      stepIntervalRef.current = window.setInterval(() => {
        if (sessionIdRef.current !== currentSession) return;
        setThinkingStepIdx((prev) => (prev + 1) % THINKING_STEPS.length);
      }, 420);
    }

    try {
      const streamed = await streamWebGPUReply(trimmed, grounded, (partial) => {
        if (!receivedFirstToken && partial.length > 0) {
          receivedFirstToken = true;
          if (stepIntervalRef.current !== null) {
            window.clearInterval(stepIntervalRef.current);
            stepIntervalRef.current = null;
          }
        }
        const thoughtSeconds = ((Date.now() - gpuThinkStart) / 1000).toFixed(1);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  thinking: false,
                  thoughtSeconds: m.thoughtSeconds ?? thoughtSeconds,
                  streaming: true,
                  content: partial,
                }
              : m
          )
        );
      });

      if (stepIntervalRef.current !== null) {
        window.clearInterval(stepIntervalRef.current);
        stepIntervalRef.current = null;
      }

      const finalThoughtSeconds = ((Date.now() - gpuThinkStart) / 1000).toFixed(1);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                thinking: false,
                thoughtSeconds: m.thoughtSeconds ?? finalThoughtSeconds,
                streaming: false,
                content: streamed,
              }
            : m
        )
      );
    } catch {
      if (stepIntervalRef.current !== null) {
        window.clearInterval(stepIntervalRef.current);
        stepIntervalRef.current = null;
      }
      setEngineMode("local");
      setWebgpuStatus("error");
      setFallbackNotice("WEBGPU FALLBACK // LOCAL INDEX ACTIVE");
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                thinking: false,
                streaming: false,
                content: grounded,
              }
            : m
        )
      );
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
        ref={scrollContainerRef}
        data-drawer-scroll="true"
        className="mt-3.5 flex-1 space-y-4 overflow-y-auto overscroll-contain pr-1"
      >
        {messages.map((m) => {
          const parsed =
            m.role === "assistant"
              ? splitSourceTag(m.content, m.streaming)
              : { body: m.content, source: null };

          return (
            <div
              key={m.id}
              className={`rounded-xl px-4 py-3.5 font-sans text-[15px] leading-[1.68] text-[#ECEFF4] ${
                m.role === "user"
                  ? "ml-6 border border-[#E5B869]/30 bg-[#E5B869]/10"
                  : "mr-4 border border-white/10 bg-[#060709]/85"
              }`}
            >
              {m.role === "assistant" && m.thinking ? (
                <div className="flex items-start gap-2.5 py-0.5">
                  <Sparkles className="mt-1 h-4 w-4 shrink-0 animate-pulse text-[#E5B869]" />
                  <div className="min-w-0">
                    <div className="animate-pulse text-[14px] font-medium text-[#E5B869]/90">
                      Thinking...
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] tracking-[0.04em] text-[#8A909E]">
                      {THINKING_STEPS[thinkingStepIdx]}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {m.role === "assistant" && m.thoughtSeconds && (
                    <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] tracking-[0.03em] text-[#8A909E]">
                      <Sparkles className="h-3 w-3 text-[#E5B869]/75" />
                      <span>Thought for {m.thoughtSeconds}s</span>
                    </div>
                  )}

                  <div className="break-words">
                    {parsed.body || (loading && !m.thinking ? "Generating on GPU..." : "")}
                    {m.streaming && (
                      <span
                        aria-hidden="true"
                        className="ml-1 inline-block h-3.5 w-1.5 animate-pulse bg-[#E5B869] align-middle"
                      />
                    )}
                  </div>

                  {parsed.source && (
                    <div className="mt-2.5 inline-flex border border-white/[0.08] bg-[#0C0E13] px-2 py-0.5 font-mono text-[11px] tracking-[0.04em] text-[#8A909E]">
                      {parsed.source}
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {STARTERS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendMessage(q)}
            className="rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-2 text-left text-[13px] leading-snug text-[#8A909E] transition-colors hover:border-[#E5B869]/40 hover:text-[#ECEFF4]"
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
          className="flex-1 rounded-full border border-white/15 bg-[#060709] px-4 py-2.5 font-sans text-base text-[#ECEFF4] placeholder:text-[#8A909E] focus:border-[#E5B869]/60 focus:outline-none sm:text-[15px]"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E5B869] text-[#060709] transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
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
