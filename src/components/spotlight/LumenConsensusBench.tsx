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
  modelId: "gpt-oss" | "qwen" | "gemini";
  title: string;
  transportTag: string;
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
      { pair: "GPT-OSS vs Qwen", pct: 89 },
      { pair: "Qwen vs Gemini", pct: 87 },
      { pair: "GPT-OSS vs Gemini", pct: 84 },
    ],
    verdict:
      "Gemini Judge Verdict (87% Jaccard): Raft blocks split-brain writes via strictly monotonic term epochs paired with majority commit quorums, while leader read-index leases bound stale reads cleanly.",
    workers: [
      {
        modelId: "gpt-oss",
        title: "GPT-OSS 120B (GROQ)",
        transportTag: "GROQ · 30MS BATCH",
        score: "9.4 / 10",
        spans: [
          { text: "Raft enforces " },
          { text: "monotonic term epochs and strict majority quorums", kind: "shared" },
          { text: " so partitioned minorities cannot commit diverging log entries or elect competing leaders." },
        ],
      },
      {
        modelId: "qwen",
        title: "QWEN 3.8 27B (GROQ)",
        transportTag: "GROQ · 2048 MAX",
        score: "9.1 / 10",
        spans: [
          { text: "Split-brain prevention relies on " },
          { text: "strict majority commit quorums paired with monotonic terms", kind: "shared" },
          { text: " and leader heartbeat leases to prevent stale read responses." },
        ],
      },
      {
        modelId: "gemini",
        title: "GEMINI FLASH LITE",
        transportTag: "GEMINI HTTP · NO SDK",
        score: "8.7 / 10",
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
    buttonLabel: "[ P2: SINGLEFLIGHT LOCKS ]",
    prompt: "How should Redis singleflight prevent thundering herds without blocking healthy requests?",
    jaccard: [
      { pair: "GPT-OSS vs Qwen", pct: 90 },
      { pair: "Qwen vs Gemini", pct: 86 },
      { pair: "GPT-OSS vs Gemini", pct: 85 },
    ],
    verdict:
      "Gemini Judge Verdict (87% Jaccard): Pair atomic SET NX PX leases with leader heartbeats and owner-verified Lua releases, giving followers a bounded cache-poll wait that fails open independently.",
    workers: [
      {
        modelId: "gpt-oss",
        title: "GPT-OSS 120B (GROQ)",
        transportTag: "GROQ · 30MS BATCH",
        score: "9.5 / 10",
        spans: [
          { text: "Use " },
          { text: "atomic SET NX PX locks with heartbeat renewal and owner-checked Lua deletes", kind: "shared" },
          { text: " so slow leaders never delete a replacement leader's lock across replicas." },
        ],
      },
      {
        modelId: "qwen",
        title: "QWEN 3.8 27B (GROQ)",
        transportTag: "GROQ · 2048 MAX",
        score: "9.2 / 10",
        spans: [
          { text: "Bounded lease keys via " },
          { text: "SET NX PX and Lua owner-validated release scripts", kind: "shared" },
          { text: " let followers poll Redis cache while failing open on Redis outages." },
        ],
      },
      {
        modelId: "gemini",
        title: "GEMINI FLASH LITE",
        transportTag: "GEMINI HTTP · NO SDK",
        score: "8.8 / 10",
        spans: [
          { text: "Lease-backed " },
          { text: "SET NX PX locks plus owner-checked Lua cleanup", kind: "shared" },
          { text: " coalesce stampedes unless " },
          { text: "global process mutexes replace distributed leases.", kind: "outlier" },
        ],
      },
    ],
  },
  {
    id: "p3",
    buttonLabel: "[ P3: SSE FRAME BATCHING ]",
    prompt: "Why do per-token SSE writes saturate Node event loops under high concurrency?",
    jaccard: [
      { pair: "GPT-OSS vs Qwen", pct: 88 },
      { pair: "Qwen vs Gemini", pct: 85 },
      { pair: "GPT-OSS vs Gemini", pct: 84 },
    ],
    verdict:
      "Gemini Judge Verdict (86% Jaccard): Unbatched per-chunk socket writes trigger excessive writev syscalls and V8 heap churn; flushing buffered token text on a 30ms cadence cuts CPU and GC pressure.",
    workers: [
      {
        modelId: "gpt-oss",
        title: "GPT-OSS 120B (GROQ)",
        transportTag: "GROQ · 30MS BATCH",
        score: "9.4 / 10",
        spans: [
          { text: "Flushing every token individually multiplies " },
          { text: "writev socket syscalls and V8 garbage-collection churn", kind: "shared" },
          { text: " whereas 30ms SSE coalescing reduces CPU per stream cleanly." },
        ],
      },
      {
        modelId: "qwen",
        title: "QWEN 3.8 27B (GROQ)",
        transportTag: "GROQ · 2048 MAX",
        score: "9.3 / 10",
        spans: [
          { text: "Coalescing text deltas on a 30ms tick trims " },
          { text: "writev overhead and GC pressure on the Node event loop", kind: "shared" },
          { text: " while passing first tokens and structural events immediately." },
        ],
      },
      {
        modelId: "gemini",
        title: "GEMINI FLASH LITE",
        transportTag: "GEMINI HTTP · NO SDK",
        score: "8.7 / 10",
        spans: [
          { text: "Buffered SSE flushes lower " },
          { text: "socket writev syscalls and garbage collection CPU", kind: "shared" },
          { text: ", especially when " },
          { text: "UDP datagrams replace HTTP chunked transfer.", kind: "outlier" },
        ],
      },
    ],
  },
];

type BenchMode = "consensus" | "telemetry";
type TelemetryScenarioId = "singleflight" | "batching" | "faults" | "abuse";

const TELEMETRY_SCENARIOS: { id: TelemetryScenarioId; label: string }[] = [
  { id: "singleflight", label: "[ 01 // SINGLEFLIGHT HERD ]" },
  { id: "batching", label: "[ 02 // 30MS SSE BATCHING ]" },
  { id: "faults", label: "[ 03 // FAULT & BLUE/GREEN ]" },
  { id: "abuse", label: "[ 04 // ABUSE & RLS MATRIX ]" },
];

export default function LumenConsensusBench() {
  const benchRef = useRef<HTMLDivElement | null>(null);
  const autoPlayedRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const autoDelayRef = useRef<number | null>(null);

  const [mode, setMode] = useState<BenchMode>("consensus");
  const [presetIdx, setPresetIdx] = useState(0);
  const [stepTicks, setStepTicks] = useState(0);
  const [isStreaming, setIsStreaming] = useState(false);

  const [telemetryScenario, setTelemetryScenario] = useState<TelemetryScenarioId>("singleflight");
  const [coalescingOn, setCoalescingOn] = useState(true);
  const [sseBatchOn, setSseBatchOn] = useState(true);
  const [faultTab, setFaultTab] = useState<"redis" | "replica" | "drain">("redis");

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
      className="border border-white/[0.1] bg-[#0C0E13] p-4 sm:p-7"
    >
      {/* Bench Top Mode & Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div className="min-w-0">
          <p className="font-mono text-[10px] tracking-[0.18em] text-[#8A909E]">
            INTERACTIVE BENCH // GROQ + GEMINI SSE &amp; REDIS TELEMETRY
          </p>
          <h3 className="mt-1 font-display text-xl font-medium tracking-[-0.02em] text-[#F4F5F7]">
            {mode === "consensus"
              ? "Dispatch 3-Provider Council & Inspect Gemini Judge"
              : "Inspect k6 Loadtest, Outage & Abuse Hardening Telemetry"}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMode("consensus")}
            className={`min-h-[44px] border px-3.5 py-2 font-mono text-[10px] font-semibold tracking-[0.08em] transition-colors ${
              mode === "consensus"
                ? "border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]"
                : "border-white/[0.1] bg-[#060709] text-[#8A909E] hover:border-white/[0.25] hover:text-[#F4F5F7]"
            }`}
          >
            [ 01 // 3-LANE SSE + GEMINI JUDGE ]
          </button>
          <button
            type="button"
            onClick={() => setMode("telemetry")}
            className={`min-h-[44px] border px-3.5 py-2 font-mono text-[10px] font-semibold tracking-[0.08em] transition-colors ${
              mode === "telemetry"
                ? "border-[#E5B869] bg-[#E5B869]/15 text-[#E5B869]"
                : "border-white/[0.1] bg-[#060709] text-[#8A909E] hover:border-white/[0.25] hover:text-[#F4F5F7]"
            }`}
          >
            [ 02 // LOADTEST &amp; ABUSE TELEMETRY ]
          </button>
        </div>
      </div>

      {mode === "consensus" ? (
        <div>
          {/* Preset Selector Tabs & Dispatch Action */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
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
                    className={`min-h-[44px] border px-3 py-2 font-mono text-[10px] tracking-[0.08em] transition-colors ${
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

            <button
              type="button"
              onClick={() => triggerDispatch(presetIdx)}
              className="inline-flex min-h-[44px] items-center gap-2 border border-[#38BDF8]/75 bg-[#38BDF8]/15 px-3.5 py-2 font-mono text-[11px] font-semibold tracking-[0.08em] text-[#38BDF8] transition-colors hover:bg-[#38BDF8]/20 hover:text-[#F4F5F7]"
            >
              {isComplete ? <RotateCcw className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>[ DISPATCH 3-LANE SSE ]</span>
            </button>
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
              const visibleCount = Math.min(
                words.length,
                wIdx === 0
                  ? stepTicks
                  : wIdx === 1
                  ? Math.floor(stepTicks * 0.9)
                  : Math.floor(stepTicks * 0.94)
              );
              const done = isComplete || visibleCount >= words.length;

              return (
                <div
                  key={worker.modelId}
                  className="flex flex-col justify-between border border-white/[0.08] bg-[#060709] p-4"
                >
                  <div>
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-1.5 border-b border-white/[0.08] pb-2 font-mono text-[10px] tracking-[0.08em]">
                      <span className="font-semibold text-[#38BDF8]">{worker.title}</span>
                      <span className="tabular-nums text-[#8A909E]">{worker.transportTag}</span>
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
                    <span className="text-[#8A909E]">WORDS: {visibleCount}</span>
                    <span className="text-[#E5B869]">
                      {done ? `1-10 RUBRIC ${worker.score}` : "STREAMING..."}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Gemini Judge + Jaccard Panel */}
          <div className="mt-4 border border-[#E5B869]/45 bg-[#060709] p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-2.5 font-mono text-[10px] tracking-[0.14em]">
              <span className="text-[#E5B869]">
                GEMINI JUDGE // SEPARATE QUOTA VERDICT &amp; JACCARD MATRIX
              </span>
              <span className="text-[#38BDF8]">
                {isComplete ? "VERDICT LOCKED" : "AWAITING WORKER STREAM"}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {preset.jaccard.map((pair) => {
                const pct = isComplete
                  ? pair.pct
                  : Math.round((stepTicks / Math.max(1, maxWords)) * pair.pct);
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
      ) : (
        /* Mode 2: Verified Loadtest, Fault Tolerance & Abuse Matrix */
        <div className="mt-4">
          <div className="flex flex-wrap items-center gap-2">
            {TELEMETRY_SCENARIOS.map((item) => {
              const active = telemetryScenario === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTelemetryScenario(item.id)}
                  className={`min-h-[44px] border px-3 py-2 font-mono text-[10px] tracking-[0.08em] transition-colors ${
                    active
                      ? "border-[#E5B869] bg-[#E5B869]/15 text-[#E5B869]"
                      : "border-white/[0.1] bg-[#060709] text-[#8A909E] hover:border-white/[0.25] hover:text-[#F4F5F7]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {telemetryScenario === "singleflight" && (
            <div className="mt-4 border border-white/[0.08] bg-[#060709] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.14em] text-[#38BDF8]">
                    SCENARIO 3 &amp; 6 // THUNDERING HERD (20 CONCURRENT USERS x 15 BURSTS)
                  </p>
                  <p className="mt-1 font-sans text-xs text-[#8A909E]">
                    Measures how Redis SET NX PX leases + heartbeat collapse identical bursts across 1 or 2 replicas.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setCoalescingOn(true)}
                    className={`min-h-[44px] border px-3 py-2 font-mono text-[10px] tracking-[0.08em] ${
                      coalescingOn
                        ? "border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]"
                        : "border-white/[0.1] bg-[#0C0E13] text-[#8A909E]"
                    }`}
                  >
                    [ COALESCING ON ]
                  </button>
                  <button
                    type="button"
                    onClick={() => setCoalescingOn(false)}
                    className={`min-h-[44px] border px-3 py-2 font-mono text-[10px] tracking-[0.08em] ${
                      !coalescingOn
                        ? "border-[#E5B869] bg-[#E5B869]/15 text-[#E5B869]"
                        : "border-white/[0.1] bg-[#0C0E13] text-[#8A909E]"
                    }`}
                  >
                    [ COALESCING OFF ]
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div className="border border-white/[0.08] bg-[#0C0E13] p-3">
                  <p className="font-mono text-[10px] text-[#8A909E]">TOTAL REQUESTS</p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#F4F5F7]">
                    300
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-[#38BDF8]">0 FAILED</p>
                </div>
                <div className="border border-white/[0.08] bg-[#0C0E13] p-3">
                  <p className="font-mono text-[10px] text-[#8A909E]">MODEL RUNS COMPUTED</p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#E5B869]">
                    {coalescingOn ? "15" : "300"}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-[#8A909E]">
                    {coalescingOn ? "20x UPSTREAM SAVED" : "NO DEDUPLICATION"}
                  </p>
                </div>
                <div className="border border-white/[0.08] bg-[#0C0E13] p-3">
                  <p className="font-mono text-[10px] text-[#8A909E]">SERVED WAITING</p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#38BDF8]">
                    {coalescingOn ? "285" : "0"}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-[#8A909E]">
                    {coalescingOn ? "1 & 2 REPLICAS IDENTICAL" : "EVERY CALL HIT MOCK"}
                  </p>
                </div>
                <div className="border border-white/[0.08] bg-[#0C0E13] p-3">
                  <p className="font-mono text-[10px] text-[#8A909E]">MEDIAN / P95 LATENCY</p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#F4F5F7]">
                    {coalescingOn ? "684 / 717ms" : "740 / 786ms"}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-[#8A909E]">
                    {coalescingOn ? "2 REPLICAS: 694 / 734ms" : "BASELINE SINGLE REPLICA"}
                  </p>
                </div>
              </div>
            </div>
          )}

          {telemetryScenario === "batching" && (
            <div className="mt-4 border border-white/[0.08] bg-[#060709] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.14em] text-[#38BDF8]">
                    SCENARIO 1 CPU BENCHMARK // FIXED 300 REQ/S INTERLEAVED (5 + 5 RUNS)
                  </p>
                  <p className="mt-1 font-sans text-xs text-[#8A909E]">
                    Node --cpu-prof found 18.0% busy time in GC and 17.4% in writev/writeUtf8String before 30ms SSE batching.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSseBatchOn(true)}
                    className={`min-h-[44px] border px-3 py-2 font-mono text-[10px] tracking-[0.08em] ${
                      sseBatchOn
                        ? "border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]"
                        : "border-white/[0.1] bg-[#0C0E13] text-[#8A909E]"
                    }`}
                  >
                    [ SSE_FLUSH_MS=30 ]
                  </button>
                  <button
                    type="button"
                    onClick={() => setSseBatchOn(false)}
                    className={`min-h-[44px] border px-3 py-2 font-mono text-[10px] tracking-[0.08em] ${
                      !sseBatchOn
                        ? "border-[#E5B869] bg-[#E5B869]/15 text-[#E5B869]"
                        : "border-white/[0.1] bg-[#0C0E13] text-[#8A909E]"
                    }`}
                  >
                    [ SSE_FLUSH_MS=0 ]
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div className="border border-white/[0.08] bg-[#0C0E13] p-3">
                  <p className="font-mono text-[10px] text-[#8A909E]">MEDIAN CPU / REQUEST</p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#38BDF8]">
                    {sseBatchOn ? "3.00 ms" : "3.89 ms"}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-[#E5B869]">
                    {sseBatchOn ? "23% LOWER (ALL 5 RUNS)" : "ONE SOCKET WRITE / TOKEN"}
                  </p>
                </div>
                <div className="border border-white/[0.08] bg-[#0C0E13] p-3">
                  <p className="font-mono text-[10px] text-[#8A909E]">DERIVED CORE CAPACITY</p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#F4F5F7]">
                    {sseBatchOn ? "334 req/s" : "257 req/s"}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-[#8A909E]">1000 / MEDIAN CPU MS</p>
                </div>
                <div className="border border-white/[0.08] bg-[#0C0E13] p-3">
                  <p className="font-mono text-[10px] text-[#8A909E]">FULL-RATE RUNS (4 VS 2)</p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#E5B869]">
                    {sseBatchOn ? "2.98 ms" : "3.45 ms"}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-[#8A909E]">
                    {sseBatchOn ? "13% LOWER AT 300 REQ/S" : "HIGHER DROPPED SHARE"}
                  </p>
                </div>
                <div className="border border-white/[0.08] bg-[#0C0E13] p-3">
                  <p className="font-mono text-[10px] text-[#8A909E]">CLOSED-TAB ABORT</p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#38BDF8]">
                    18-19 ms
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-[#8A909E]">
                    30/30 THROUGH NGINX · 0 LEAKS
                  </p>
                </div>
              </div>
            </div>
          )}

          {telemetryScenario === "faults" && (
            <div className="mt-4 border border-white/[0.08] bg-[#060709] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.14em] text-[#38BDF8]">
                    SCENARIO 7 &amp; DEPLOY // CHAOS OUTAGES + BLUE/GREEN DRAIN
                  </p>
                  <p className="mt-1 font-sans text-xs text-[#8A909E]">
                    Steady 60 req/s traffic while killing Redis or a replica for 30s, plus 45s SIGTERM drain rehearsals.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: "redis" as const, label: "[ 30S REDIS OUTAGE ]" },
                    { id: "replica" as const, label: "[ 30S REPLICA KILL ]" },
                    { id: "drain" as const, label: "[ BLUE/GREEN DRAIN ]" },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setFaultTab(t.id)}
                      className={`min-h-[44px] border px-3 py-2 font-mono text-[10px] tracking-[0.08em] ${
                        faultTab === t.id
                          ? "border-[#E5B869] bg-[#E5B869]/15 text-[#E5B869]"
                          : "border-white/[0.1] bg-[#0C0E13] text-[#8A909E]"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {faultTab === "redis" && (
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="border border-white/[0.08] bg-[#0C0E13] p-3">
                    <p className="font-mono text-[10px] text-[#8A909E]">COMPLETED ANSWERS</p>
                    <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#38BDF8]">
                      6,001 / 6,001
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-[#E5B869]">0 FAILED · 0 CUT SHORT</p>
                  </div>
                  <div className="border border-white/[0.08] bg-[#0C0E13] p-3">
                    <p className="font-mono text-[10px] text-[#8A909E]">OUTAGE WINDOW (23.6S-53.9S)</p>
                    <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#F4F5F7]">
                      660-678 ms p95
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-[#8A909E]">AUTO MEMORY LIMITER FALLBACK</p>
                  </div>
                  <div className="border border-white/[0.08] bg-[#0C0E13] p-3">
                    <p className="font-mono text-[10px] text-[#8A909E]">REDIS RECOVERY</p>
                    <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#E5B869]">
                      &lt; 5s
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-[#8A909E]">306/306 BACK ON REDIS BY 60-65S</p>
                  </div>
                </div>
              )}

              {faultTab === "replica" && (
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="border border-white/[0.08] bg-[#0C0E13] p-3">
                    <p className="font-mono text-[10px] text-[#8A909E]">COMPLETED ANSWERS</p>
                    <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#38BDF8]">
                      5,836 / 5,836
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-[#E5B869]">0 FAILED · 0 CUT SHORT</p>
                  </div>
                  <div className="border border-white/[0.08] bg-[#0C0E13] p-3">
                    <p className="font-mono text-[10px] text-[#8A909E]">DOCKER STOP &amp; FAILOVER</p>
                    <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#F4F5F7]">
                      1.1s stop
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-[#8A909E]">NGINX SHIFTED LOAD TO SURVIVOR</p>
                  </div>
                  <div className="border border-white/[0.08] bg-[#0C0E13] p-3">
                    <p className="font-mono text-[10px] text-[#8A909E]">3-MIN MIX (80/20 AT 120 RPS)</p>
                    <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#E5B869]">
                      21,601 / 21,601
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-[#8A909E]">0 OPEN STREAMS AFTER RUN</p>
                  </div>
                </div>
              )}

              {faultTab === "drain" && (
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="border border-white/[0.08] bg-[#0C0E13] p-3">
                    <p className="font-mono text-[10px] text-[#8A909E]">NGINX HEALTH PROBES</p>
                    <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#38BDF8]">
                      78 / 78 PASS
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-[#E5B869]">0 FAILED DURING CUTOVER</p>
                  </div>
                  <div className="border border-white/[0.08] bg-[#0C0E13] p-3">
                    <p className="font-mono text-[10px] text-[#8A909E]">GRACEFUL SIGTERM DRAIN</p>
                    <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#F4F5F7]">
                      45s window
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-[#8A909E]">CLEAN NOTICE + DONE SENT</p>
                  </div>
                  <div className="border border-white/[0.08] bg-[#0C0E13] p-3">
                    <p className="font-mono text-[10px] text-[#8A909E]">AUTOMATED SUITE</p>
                    <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#E5B869]">
                      553 Tests
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-[#8A909E]">41 VITEST FILES + DOCKER-DRAIN.SH</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {telemetryScenario === "abuse" && (
            <div className="mt-4 border border-white/[0.08] bg-[#060709] p-4 sm:p-5">
              <div className="border-b border-white/[0.08] pb-3">
                <p className="font-mono text-[10px] tracking-[0.14em] text-[#E5B869]">
                  ADVERSARIAL FLOOD TEST &amp; SUPABASE SECURITY POSTURE
                </p>
                <p className="mt-1 font-sans text-xs text-[#8A909E]">
                  Verified against hostile bursts, malformed JSON, slowloris tricklers, and zero service-role DB isolation.
                </p>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="border border-white/[0.08] bg-[#0C0E13] p-3">
                  <p className="font-mono text-[10px] text-[#8A909E]">150-CONN FLOOD</p>
                  <p className="mt-1 font-display text-xl font-bold tabular-nums text-[#38BDF8]">
                    369,461 hits
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-[#8A909E]">ONLY 10 REACHED PROVIDERS</p>
                </div>
                <div className="border border-white/[0.08] bg-[#0C0E13] p-3">
                  <p className="font-mono text-[10px] text-[#8A909E]">OVERSIZED &amp; BAD JSON</p>
                  <p className="mt-1 font-display text-xl font-bold tabular-nums text-[#E5B869]">
                    400 / 1,801
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-[#8A909E]">0 &gt;64KB REACHED APP · REJECTED 400</p>
                </div>
                <div className="border border-white/[0.08] bg-[#0C0E13] p-3">
                  <p className="font-mono text-[10px] text-[#8A909E]">SLOWLORIS DEFENSE</p>
                  <p className="mt-1 font-display text-xl font-bold tabular-nums text-[#F4F5F7]">
                    400 / 400 @ 9.9s
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-[#8A909E]">DROPPED AT NGINX · HEALTH 200</p>
                </div>
                <div className="border border-white/[0.08] bg-[#0C0E13] p-3">
                  <p className="font-mono text-[10px] text-[#8A909E]">DB &amp; CSP HARDENING</p>
                  <p className="mt-1 font-display text-xl font-bold tabular-nums text-[#38BDF8]">
                    Zero Service Key
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-[#8A909E]">CALLER RLS + NONCE CSP</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
