"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Play, RotateCcw } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

interface ModelSpan {
  text: string;
  kind?: "shared" | "outlier";
}

interface WorkerOutput {
  modelId: "llama" | "qwen" | "kimi";
  title: string;
  ttftMs: number;
  speedTps: number;
  score: string;
  spans: ModelSpan[];
}

interface PromptPreset {
  id: string;
  buttonLabel: string;
  prompt: string;
  jaccard: [
    { pair: string; pct: number },
    { pair: string; pct: number },
    { pair: string; pct: number }
  ];
  verdict: string;
  workers: [WorkerOutput, WorkerOutput, WorkerOutput];
}

const PRESETS: PromptPreset[] = [
  {
    id: "p1",
    buttonLabel: "[ P1: DISTRIBUTED CONSENSUS ]",
    prompt: "How does Raft prevent split-brain writes during network partitions?",
    jaccard: [
      { pair: "Llama vs Qwen", pct: 86 },
      { pair: "Qwen vs Kimi", pct: 81 },
      { pair: "Llama vs Kimi", pct: 84 },
    ],
    verdict:
      "Consensus Verdict (84% Jaccard): Raft blocks split-brain writes via strictly monotonic term epochs paired with strict majority commit quorums, while leader read-index leases bound stale reads cleanly.",
    workers: [
      {
        modelId: "llama",
        title: "LLAMA 3.3 70B",
        ttftMs: 112,
        speedTps: 780,
        score: "9.4 / 10",
        spans: [
          { text: "Raft enforces " },
          { text: "monotonic term epochs and strict majority quorums", kind: "shared" },
          { text: " so partitioned minorities cannot commit diverging log entries or elect competing leaders." },
        ],
      },
      {
        modelId: "qwen",
        title: "QWEN 3 32B",
        ttftMs: 128,
        speedTps: 640,
        score: "9.1 / 10",
        spans: [
          { text: "Split-brain prevention relies on " },
          { text: "strict majority commit quorums paired with monotonic terms", kind: "shared" },
          { text: " and leader heartbeat leases to prevent stale read responses." },
        ],
      },
      {
        modelId: "kimi",
        title: "KIMI K2",
        ttftMs: 119,
        speedTps: 710,
        score: "8.6 / 10",
        spans: [
          { text: "Majority voting with " },
          { text: "monotonic term epochs prevents split-brain commits", kind: "shared" },
          { text: ", while " },
          { text: "Byzantine 2-phase locks suspend minority followers.", kind: "outlier" },
        ],
      },
    ],
  },
  {
    id: "p2",
    buttonLabel: "[ P2: CUDA MEMORY BOTTLENECK ]",
    prompt: "Why do transformer decode steps stall on GPU memory bandwidth instead of FLOPs?",
    jaccard: [
      { pair: "Llama vs Qwen", pct: 88 },
      { pair: "Qwen vs Kimi", pct: 83 },
      { pair: "Llama vs Kimi", pct: 85 },
    ],
    verdict:
      "Consensus Verdict (85% Jaccard): Autoregressive token decode has low arithmetic intensity (batch=1), forcing repeated HBM KV-cache reads that saturate memory bandwidth before tensor cores approach peak FLOPs.",
    workers: [
      {
        modelId: "llama",
        title: "LLAMA 3.3 70B",
        ttftMs: 108,
        speedTps: 792,
        score: "9.5 / 10",
        spans: [
          { text: "Single-token autoregressive decode repeatedly streams " },
          { text: "KV-cache tensors across HBM bandwidth at low arithmetic intensity", kind: "shared" },
          { text: " leaving tensor cores compute-starved." },
        ],
      },
      {
        modelId: "qwen",
        title: "QWEN 3 32B",
        ttftMs: 131,
        speedTps: 635,
        score: "9.2 / 10",
        spans: [
          { text: "During decode, " },
          { text: "low arithmetic intensity saturates HBM memory bandwidth reading weights and KV-cache", kind: "shared" },
          { text: " well below compute saturation." },
        ],
      },
      {
        modelId: "kimi",
        title: "KIMI K2",
        ttftMs: 121,
        speedTps: 705,
        score: "8.7 / 10",
        spans: [
          { text: "HBM transfers of " },
          { text: "KV-cache weights bottleneck low-intensity decode steps", kind: "shared" },
          { text: " unless " },
          { text: "PCIe host paging replaces L2 SRAM.", kind: "outlier" },
        ],
      },
    ],
  },
  {
    id: "p3",
    buttonLabel: "[ P3: API RATE LIMIT DESIGN ]",
    prompt: "How should distributed microservices enforce bursts without clock drift skew?",
    jaccard: [
      { pair: "Llama vs Qwen", pct: 89 },
      { pair: "Qwen vs Kimi", pct: 84 },
      { pair: "Llama vs Kimi", pct: 86 },
    ],
    verdict:
      "Consensus Verdict (86% Jaccard): Atomic Redis Lua token buckets evaluated against monotonic Redis server TIME avoid node wall-clock drift while accommodating bounded traffic bursts cleanly.",
    workers: [
      {
        modelId: "llama",
        title: "LLAMA 3.3 70B",
        ttftMs: 105,
        speedTps: 804,
        score: "9.4 / 10",
        spans: [
          { text: "Execute " },
          { text: "atomic Redis Lua token buckets keyed to central Redis TIME", kind: "shared" },
          { text: " so burst allowances stay consistent across worker replicas." },
        ],
      },
      {
        modelId: "qwen",
        title: "QWEN 3 32B",
        ttftMs: 126,
        speedTps: 648,
        score: "9.3 / 10",
        spans: [
          { text: "Using " },
          { text: "atomic Lua scripts over Redis TIME eliminates worker clock skew", kind: "shared" },
          { text: " while permitting deterministic token burst limits." },
        ],
      },
      {
        modelId: "kimi",
        title: "KIMI K2",
        ttftMs: 118,
        speedTps: 718,
        score: "8.8 / 10",
        spans: [
          { text: "Centralized " },
          { text: "Redis Lua token buckets isolate burst limits from host clock drift", kind: "shared" },
          { text: ", aided by " },
          { text: "client-side jittered NTP polling every frame.", kind: "outlier" },
        ],
      },
    ],
  },
];

export default function LumenConsensusBench() {
  const benchRef = useRef<HTMLDivElement | null>(null);
  const autoPlayedRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const autoDelayRef = useRef<number | null>(null);

  const [presetIdx, setPresetIdx] = useState(0);
  const [stepTicks, setStepTicks] = useState(0);
  const [isStreaming, setIsStreaming] = useState(false);

  const preset = PRESETS[presetIdx];

  const tokenizeWorker = (w: WorkerOutput) =>
    w.spans.flatMap((span) =>
      span.text
        .split(" ")
        .filter((t) => t.length > 0)
        .map((word) => ({ word, kind: span.kind }))
    );

  const workerWords = preset.workers.map(tokenizeWorker);
  const maxWords = Math.max(...workerWords.map((arr) => arr.length));

  const stopTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const triggerDispatch = (idx = presetIdx) => {
    if (autoDelayRef.current !== null) {
      window.clearTimeout(autoDelayRef.current);
      autoDelayRef.current = null;
    }
    stopTimer();
    const targetPreset = PRESETS[idx];
    const targetMax = Math.max(
      ...targetPreset.workers.map((w) => tokenizeWorker(w).length)
    );

    setStepTicks(0);
    setIsStreaming(true);

    let tick = 0;
    timerRef.current = window.setInterval(() => {
      tick += 2;
      if (tick >= targetMax) {
        setStepTicks(targetMax);
        setIsStreaming(false);
        stopTimer();
      } else {
        setStepTicks(tick);
      }
    }, 26);
  };

  useEffect(() => {
    const el = benchRef.current;
    if (!el) return;

    const st = ScrollTrigger.create({
      trigger: el,
      start: "top 54%",
      once: true,
      refreshPriority: -1,
      onEnter: () => {
        if (!autoPlayedRef.current) {
          autoPlayedRef.current = true;
          autoDelayRef.current = window.setTimeout(() => {
            autoDelayRef.current = null;
            triggerDispatch(0);
          }, 150);
        }
      },
    });

    const rafRefresh = requestAnimationFrame(() => ScrollTrigger.refresh());
    const timerRefresh = window.setTimeout(() => ScrollTrigger.refresh(), 220);

    return () => {
      cancelAnimationFrame(rafRefresh);
      window.clearTimeout(timerRefresh);
      if (autoDelayRef.current !== null) {
        window.clearTimeout(autoDelayRef.current);
        autoDelayRef.current = null;
      }
      st.kill();
      stopTimer();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isComplete = stepTicks >= maxWords;

  return (
    <div
      ref={benchRef}
      className="border border-white/[0.1] bg-[#0C0E13] p-5 sm:p-7"
    >
      {/* Bench Top Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div>
          <p className="font-mono text-[10px] tracking-[0.18em] text-[#8A909E]">
            INTERACTIVE BENCH // 3-LANE SSE ROUTER &amp; JACCARD JUDGE
          </p>
          <h3 className="mt-1 font-display text-xl font-medium tracking-[-0.02em] text-[#F4F5F7]">
            Dispatch Concurrent Workers &amp; Inspect Pairwise Consensus
          </h3>
        </div>

        <button
          type="button"
          onClick={() => triggerDispatch(presetIdx)}
          className="inline-flex items-center gap-2 border border-[#38BDF8]/75 bg-[#38BDF8]/15 px-3.5 py-2 font-mono text-[11px] font-semibold tracking-[0.08em] text-[#38BDF8] transition-colors hover:bg-[#38BDF8]/20 hover:text-[#F4F5F7]"
        >
          {isComplete ? <RotateCcw className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          <span>[ DISPATCH 3-LANE SSE ]</span>
        </button>
      </div>

      {/* Preset Selector Tabs */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {PRESETS.map((p, idx) => {
          const active = idx === presetIdx;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setPresetIdx(idx);
                triggerDispatch(idx);
              }}
              className={`border px-3 py-1.5 font-mono text-[10px] tracking-[0.1em] transition-colors ${
                active
                  ? "border-[#E5B869] bg-[#E5B869]/15 text-[#E5B869]"
                  : "border-white/[0.1] bg-[#060709] text-[#8A909E] hover:border-white/[0.25] hover:text-[#F4F5F7]"
              }`}
            >
              {p.buttonLabel}
            </button>
          );
        })}
      </div>

      {/* Active Prompt Bar */}
      <div className="mt-4 border border-white/[0.08] bg-[#060709] px-4 py-3">
        <span className="font-mono text-[10px] tracking-[0.14em] text-[#38BDF8]">
          PROMPT PAYLOAD:{" "}
        </span>
        <span className="font-sans text-sm text-[#F4F5F7]">{preset.prompt}</span>
      </div>

      {/* 3-Column Parallel Streaming Stage */}
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
        {preset.workers.map((worker, wIdx) => {
          const words = workerWords[wIdx];
          // Slightly staggered per-model speed simulation
          const visibleCount = Math.min(
            words.length,
            wIdx === 0 ? stepTicks : wIdx === 1 ? Math.floor(stepTicks * 0.88) : Math.floor(stepTicks * 0.94)
          );
          const done = isComplete || visibleCount >= words.length;

          return (
            <div
              key={worker.modelId}
              className="flex flex-col justify-between border border-white/[0.08] bg-[#060709] p-4"
            >
              <div>
                <div className="mb-2.5 flex items-center justify-between border-b border-white/[0.08] pb-2 font-mono text-[10px] tracking-[0.1em]">
                  <span className="font-semibold text-[#38BDF8]">{worker.title}</span>
                  <span className="tabular-nums text-[#8A909E]">
                    TTFT {worker.ttftMs}ms · {worker.speedTps} t/s
                  </span>
                </div>

                <p className="min-h-[96px] font-sans text-xs leading-[1.65] text-[#F4F5F7]/90">
                  {words.slice(0, visibleCount).map((tok, tIdx) => (
                    <span
                      key={tIdx}
                      className={
                        tok.kind === "shared"
                          ? "bg-[#38BDF8]/15 text-[#38BDF8]"
                          : tok.kind === "outlier"
                          ? "bg-amber-500/15 text-amber-300"
                          : ""
                      }
                    >
                      {tok.word}{" "}
                    </span>
                  ))}
                  {isStreaming && !done && (
                    <span className="inline-block h-3.5 w-1.5 animate-pulse bg-[#38BDF8] align-middle" />
                  )}
                </p>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2.5 font-mono text-[10px] tabular-nums">
                <span className="text-[#8A909E]">TOKENS: {visibleCount}</span>
                <span className="text-[#E5B869]">
                  {done ? `RUBRIC ${worker.score}` : "STREAMING..."}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Jaccard Consensus Judge Panel */}
      <div className="mt-4 border border-[#E5B869]/45 bg-[#060709] p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-2.5 font-mono text-[10px] tracking-[0.14em]">
          <span className="text-[#E5B869]">
            JACCARD CONSENSUS JUDGE // PAIRWISE AGREEMENT MATRIX
          </span>
          <span className="text-[#38BDF8]">
            {isComplete ? "VERDICT LOCKED" : "AWAITING WORKER STREAM"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {preset.jaccard.map((pair) => {
            const pct = isComplete ? pair.pct : Math.round((stepTicks / Math.max(1, maxWords)) * pair.pct);
            return (
              <div
                key={pair.pair}
                className="border border-white/[0.08] bg-[#0C0E13] px-3 py-2.5 font-mono"
              >
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-[#8A909E]">{pair.pair}</span>
                  <span className="font-semibold tabular-nums text-[#E5B869]">{pct}%</span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden bg-white/[0.08]">
                  <div
                    className="h-full bg-[#E5B869] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-3.5 font-sans text-xs leading-relaxed text-[#F4F5F7]/90 sm:text-sm">
          {preset.verdict}
        </p>
      </div>
    </div>
  );
}
