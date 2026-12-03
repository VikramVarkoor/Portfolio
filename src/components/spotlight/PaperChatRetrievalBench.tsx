"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Play, RotateCcw } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

interface SourceChunk {
  citationId: number;
  chunkId: string;
  pageLabel: string;
  cosineScore: string;
  cosinePct: number;
  before: string;
  highlight: string;
  after: string;
}

interface AnswerSegment {
  text: string;
  citationId?: number;
}

interface SampleQueryPreset {
  id: string;
  buttonLabel: string;
  prompt: string;
  rssMb: string;
  rssPct: number;
  streamSpeed: number;
  segments: AnswerSegment[];
  chunks: SourceChunk[];
}

const SAMPLE_PRESETS: SampleQueryPreset[] = [
  {
    id: "q1",
    buttonLabel: "[ Q1: MEMORY ARCHITECTURE ]",
    prompt: "How does PaperChat run below 80MB RAM without PyTorch or ChromaDB?",
    rssMb: "74.2 MB",
    rssPct: 14.8,
    streamSpeed: 804,
    segments: [
      {
        text: "PaperChat strips out ~500MB of PyTorch and ChromaDB dependencies, executing BAAI/bge-small-en-v1.5 quantization through ",
      },
      { text: "fastembed ONNX Runtime ", citationId: 1 },
      {
        text: "inside FastAPI. Normalized 384-dim chunk embeddings remain resident as contiguous float32 arrays ranked via ",
      },
      { text: "pure NumPy cosine search ", citationId: 2 },
      {
        text: "so idle RSS holds steady near 74.2 MB on CPU free-tier containers ",
      },
      { text: "with zero cold OOM failures.", citationId: 3 },
    ],
    chunks: [
      {
        citationId: 1,
        chunkId: "CHUNK_14",
        pageLabel: "p. 04 // ONNX Runtime",
        cosineScore: "0.94",
        cosinePct: 94,
        before: "Replacing torch + sentence-transformers with ",
        highlight: "fastembed ONNX Runtime drops cold container footprint to 74.2 MB RSS",
        after: " while preserving identical cosine ranking fidelity.",
      },
      {
        citationId: 2,
        chunkId: "CHUNK_42",
        pageLabel: "p. 11 // NumPy Index",
        cosineScore: "0.91",
        cosinePct: 91,
        before: "Vector similarity queries run as ",
        highlight: "L2-normalized NumPy dot products over 384-dim arrays",
        after: " eliminating external database daemons entirely.",
      },
      {
        citationId: 3,
        chunkId: "CHUNK_89",
        pageLabel: "p. 17 // Free Tier SLA",
        cosineScore: "0.87",
        cosinePct: 87,
        before: "Across multi-document PDF uploads, worker RSS stays strictly ",
        highlight: "below the 80 MB ceiling under concurrent SSE queries",
        after: " at $0 monthly infrastructure cost.",
      },
    ],
  },
  {
    id: "q2",
    buttonLabel: "[ Q2: CHUNKING & OVERLAP ]",
    prompt: "How are dense multi-page PDFs split so upload spikes do not crash the container?",
    rssMb: "76.8 MB",
    rssPct: 15.4,
    streamSpeed: 792,
    segments: [
      {
        text: "Incoming PDFs are parsed sequentially and segmented into ",
      },
      { text: "500-word overlapping spans ", citationId: 1 },
      {
        text: "so clause boundaries stay intact across page breaks. FastAPI feeds those spans into ONNX Runtime using ",
      },
      { text: "rolling 8-chunk batches ", citationId: 2 },
      {
        text: "followed by explicit buffer release, keeping peak ingestion heap ",
      },
      { text: "flat across 100-page specs.", citationId: 3 },
    ],
    chunks: [
      {
        citationId: 1,
        chunkId: "CHUNK_21",
        pageLabel: "p. 06 // Span Tokenizer",
        cosineScore: "0.93",
        cosinePct: 93,
        before: "Documents split into ",
        highlight: "500-word windows with 80-word sliding overlap",
        after: " preventing split tables and truncated theorems.",
      },
      {
        citationId: 2,
        chunkId: "CHUNK_48",
        pageLabel: "p. 12 // Bounded Queue",
        cosineScore: "0.90",
        cosinePct: 90,
        before: "ONNX inference processes ",
        highlight: "bounded 8-chunk rolling micro-batches",
        after: " rather than allocating all page tensors at once.",
      },
      {
        citationId: 3,
        chunkId: "CHUNK_77",
        pageLabel: "p. 15 // Heap Profiling",
        cosineScore: "0.86",
        cosinePct: 86,
        before: "Memory profiling over 100-page RFCs confirms ",
        highlight: "zero transient RSS spikes above 78 MB",
        after: " throughout full-document indexing.",
      },
    ],
  },
  {
    id: "q3",
    buttonLabel: "[ Q3: CITATION GROUNDING ]",
    prompt: "How are 800 t/s Groq tokens synchronized with exact source citations?",
    rssMb: "73.9 MB",
    rssPct: 14.8,
    streamSpeed: 812,
    segments: [
      {
        text: "Top-K NumPy retrieval attaches chunk IDs and page metadata before inference starts, constraining Groq prompts to ",
      },
      { text: "retrieved context spans only ", citationId: 1 },
      {
        text: "to enforce zero hallucinated claims. FastAPI multiplexes chunk payloads ahead of ",
      },
      { text: "800 t/s SSE deltas ", citationId: 2 },
      {
        text: "so clicking any badge jumps directly to ",
      },
      { text: "its highlighted PDF paragraph.", citationId: 3 },
    ],
    chunks: [
      {
        citationId: 1,
        chunkId: "CHUNK_09",
        pageLabel: "p. 03 // Context Lock",
        cosineScore: "0.95",
        cosinePct: 95,
        before: "Prompt assembly binds system instructions to ",
        highlight: "top-K cosine spans with strict inline citation rules",
        after: " returning 0 ungrounded claims.",
      },
      {
        citationId: 2,
        chunkId: "CHUNK_55",
        pageLabel: "p. 14 // SSE Multiplexer",
        cosineScore: "0.91",
        cosinePct: 91,
        before: "Server-Sent Events transmit indexed span metadata before ",
        highlight: "streaming Groq output tokens at 800 t/s",
        after: " over persistent HTTP streams.",
      },
      {
        citationId: 3,
        chunkId: "CHUNK_93",
        pageLabel: "p. 19 // Client Tracer",
        cosineScore: "0.88",
        cosinePct: 88,
        before: "Next.js citation chips resolve in O(1) directly to ",
        highlight: "source page coordinates and verified cosine scores",
        after: " inside the side inspector panel.",
      },
    ],
  },
];

export default function PaperChatRetrievalBench() {
  const benchRef = useRef<HTMLDivElement | null>(null);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const badgeRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const chunkRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const autoPlayedRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const autoDelayRef = useRef<number | null>(null);
  const settleCiteTimerRef = useRef<number | null>(null);
  const userSelectedRef = useRef(false);

  const [presetIdx, setPresetIdx] = useState(0);
  const [revealedWordCount, setRevealedWordCount] = useState(0);
  const [isStreaming, setIsStreaming] = useState(false);
  const [activeCitation, setActiveCitation] = useState<number>(1);
  const [tetherPath, setTetherPath] = useState<{
    d: string;
    sx: number;
    sy: number;
    ex: number;
    ey: number;
  } | null>(null);

  const preset = SAMPLE_PRESETS[presetIdx];

  // Flatten segment words for fast SSE simulation
  const flatWords = preset.segments.flatMap((seg) =>
    seg.text
      .split(" ")
      .filter((w) => w.length > 0)
      .map((word, wIdx, arr) => ({
        word,
        citationId: wIdx === arr.length - 1 ? seg.citationId : undefined,
      }))
  );
  const totalWords = flatWords.length;

  const stopStreamTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (settleCiteTimerRef.current !== null) {
      window.clearTimeout(settleCiteTimerRef.current);
      settleCiteTimerRef.current = null;
    }
  };

  const handleSelectCitation = (id: number) => {
    userSelectedRef.current = true;
    setActiveCitation(id);
  };

  const triggerStream = (targetPresetIdx = presetIdx) => {
    if (autoDelayRef.current !== null) {
      window.clearTimeout(autoDelayRef.current);
      autoDelayRef.current = null;
    }
    stopStreamTimer();
    const targetWordsList = SAMPLE_PRESETS[targetPresetIdx].segments.flatMap((seg) =>
      seg.text
        .split(" ")
        .filter((w) => w.length > 0)
        .map((word, wIdx, arr) => ({
          word,
          citationId: wIdx === arr.length - 1 ? seg.citationId : undefined,
        }))
    );
    const targetWords = targetWordsList.length;
    const stepMs = Math.max(18, Math.round(1500 / Math.max(1, targetWords)));

    userSelectedRef.current = false;
    setRevealedWordCount(0);
    setIsStreaming(true);
    setActiveCitation(1);

    let count = 0;
    timerRef.current = window.setInterval(() => {
      count += 1;
      const justRevealed = targetWordsList[count - 1];
      if (justRevealed?.citationId !== undefined && !userSelectedRef.current) {
        setActiveCitation(justRevealed.citationId);
      }

      if (count >= targetWords) {
        setRevealedWordCount(targetWords);
        setIsStreaming(false);
        stopStreamTimer();
        settleCiteTimerRef.current = window.setTimeout(() => {
          settleCiteTimerRef.current = null;
          if (!userSelectedRef.current) {
            setActiveCitation(1);
          }
        }, 320);
      } else {
        setRevealedWordCount(count);
      }
    }, stepMs);
  };

  // Auto-stream Preset Q1 once when scrolled cleanly into middle view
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
            triggerStream(0);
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
      stopStreamTimer();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Recompute SVG laser tether path connecting active [n] chip -> right source chunk
  useEffect(() => {
    const updateTether = () => {
      const container = splitContainerRef.current;
      const badgeEl = badgeRefs.current[activeCitation];
      const chunkEl = chunkRefs.current[activeCitation];

      if (!container || !badgeEl || !chunkEl) {
        setTetherPath(null);
        return;
      }

      const cr = container.getBoundingClientRect();
      if (cr.width < 680) {
        setTetherPath(null);
        return;
      }

      const br = badgeEl.getBoundingClientRect();
      const kr = chunkEl.getBoundingClientRect();

      const sx = br.right - cr.left + 4;
      const sy = br.top - cr.top + br.height * 0.5;
      const ex = kr.left - cr.left - 4;
      const ey = kr.top - cr.top + 26;
      const ctrlX = (sx + ex) * 0.5;

      setTetherPath({
        d: `M ${sx} ${sy} C ${ctrlX} ${sy}, ${ctrlX} ${ey}, ${ex} ${ey}`,
        sx,
        sy,
        ex,
        ey,
      });
    };

    const raf = requestAnimationFrame(updateTether);
    window.addEventListener("resize", updateTether);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", updateTether);
    };
  }, [activeCitation, revealedWordCount, presetIdx]);

  const handleSelectPreset = (idx: number) => {
    setPresetIdx(idx);
    triggerStream(idx);
  };

  const isComplete = revealedWordCount >= totalWords;

  return (
    <div
      ref={benchRef}
      className="border border-white/[0.1] bg-[#0C0E13] p-5 sm:p-7"
    >
      {/* Bench Top Telemetry Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div>
          <p className="font-mono text-[10px] tracking-[0.18em] text-[#8A909E]">
            INTERACTIVE BENCH // GROUNDED CITATION TRACER
          </p>
          <h3 className="mt-1 font-display text-xl font-medium tracking-[-0.02em] text-[#F4F5F7]">
            Inspect 800 t/s SSE Grounding &amp; Cosine Links
          </h3>
        </div>

        {/* Live Telemetry Gauges */}
        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] tabular-nums">
          <div className="flex items-center gap-2 border border-[#E5B869]/35 bg-[#060709] px-3 py-1.5">
            <span className="text-[#8A909E]">RSS</span>
            <span className="font-semibold text-[#E5B869]">{preset.rssMb}</span>
            <div className="h-1.5 w-14 overflow-hidden bg-white/[0.08]">
              <div
                className="h-full bg-[#E5B869] transition-all duration-300"
                style={{ width: `${preset.rssPct}%` }}
              />
            </div>
            <span className="text-[10px] text-[#8A909E]">/ 500MB</span>
          </div>

          <div className="flex items-center gap-2 border border-[#38BDF8]/35 bg-[#060709] px-3 py-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />
            <span className="text-[#38BDF8]">
              {isStreaming ? `${preset.streamSpeed} t/s SSE` : isComplete ? `${preset.streamSpeed} t/s READY` : "SSE STANDBY"}
            </span>
          </div>
        </div>
      </div>

      {/* Query Preset Buttons + Stream Trigger */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {SAMPLE_PRESETS.map((q, idx) => {
            const active = idx === presetIdx;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => handleSelectPreset(idx)}
                className={`border px-3 py-1.5 font-mono text-[10px] tracking-[0.1em] transition-colors ${
                  active
                    ? "border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]"
                    : "border-white/[0.1] bg-[#060709] text-[#8A909E] hover:border-white/[0.25] hover:text-[#F4F5F7]"
                }`}
              >
                {q.buttonLabel}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => triggerStream(presetIdx)}
          className="inline-flex items-center gap-2 border border-[#38BDF8]/70 bg-[#38BDF8]/15 px-3.5 py-1.5 font-mono text-[11px] font-semibold tracking-[0.08em] text-[#38BDF8] transition-colors hover:bg-[#38BDF8]/20 hover:text-[#F4F5F7]"
        >
          {isComplete ? <RotateCcw className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          <span>[ STREAM 800 t/s RESPONSE ]</span>
        </button>
      </div>

      {/* Split-Pane Workspace with Dynamic Citation Tether SVG Overlay */}
      <div
        ref={splitContainerRef}
        className="relative mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8"
      >
        {/* Dynamic Desktop Laser Tether Overlay */}
        {tetherPath && (
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 hidden h-full w-full lg:block"
          >
            <path
              d={tetherPath.d}
              fill="none"
              stroke="rgba(56, 189, 248, 0.25)"
              strokeWidth="4"
            />
            <path
              d={tetherPath.d}
              fill="none"
              stroke="#38BDF8"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
            <circle cx={tetherPath.sx} cy={tetherPath.sy} r="3.5" fill="#38BDF8" />
            <circle cx={tetherPath.ex} cy={tetherPath.ey} r="3.5" fill="#E5B869" />
          </svg>
        )}

        {/* Left Pane: Prompt & Grounded Streaming Response */}
        <div className="flex flex-col justify-between border border-white/[0.08] bg-[#060709] p-5 lg:col-span-6">
          <div>
            <div className="mb-3 flex items-center justify-between border-b border-white/[0.08] pb-2 font-mono text-[10px] tracking-[0.14em] text-[#8A909E]">
              <span>USER QUERY // TOP-K = 3</span>
              <span className="text-[#38BDF8]">GROQ LLAMA-3 SSE</span>
            </div>
            <p className="font-sans text-sm font-medium text-[#F4F5F7]">
              {preset.prompt}
            </p>

            <div className="mt-4 border-t border-white/[0.08] pt-4">
              <p className="font-sans text-[15px] leading-[1.7] text-[#F4F5F7]/90">
                {flatWords.slice(0, revealedWordCount).map((item, idx) => (
                  <span key={idx}>
                    {item.word}{" "}
                    {item.citationId !== undefined && (
                      <button
                        ref={(el) => {
                          if (item.citationId !== undefined) {
                            badgeRefs.current[item.citationId] = el;
                          }
                        }}
                        type="button"
                        onClick={() =>
                          item.citationId !== undefined &&
                          handleSelectCitation(item.citationId)
                        }
                        onMouseEnter={() =>
                          item.citationId !== undefined &&
                          handleSelectCitation(item.citationId)
                        }
                        className={`mx-0.5 inline-flex items-center border px-1.5 py-0.5 align-middle font-mono text-[10px] font-semibold transition-colors ${
                          activeCitation === item.citationId
                            ? "border-[#38BDF8] bg-[#38BDF8]/20 text-[#38BDF8]"
                            : "border-[#38BDF8]/40 bg-[#0C0E13] text-[#38BDF8] hover:border-[#38BDF8]"
                        }`}
                      >
                        [{item.citationId}]
                      </button>
                    )}
                  </span>
                ))}
                {isStreaming && (
                  <span className="ml-1 inline-block h-4 w-2 animate-pulse bg-[#38BDF8] align-middle" />
                )}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3 font-mono text-[10px] tracking-[0.1em] text-[#8A909E]">
            <span>HOVER OR CLICK [1] [2] [3] TO TRACE CHUNK</span>
            <span className="text-[#E5B869]">0 UNGROUNDED SPANS</span>
          </div>
        </div>

        {/* Right Pane: Retrieved Top-K PDF Source Chunks */}
        <div className="flex flex-col gap-3 lg:col-span-6">
          <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.14em] text-[#8A909E]">
            <span>RETRIEVED PDF SOURCE SPANS (NUMPY COSINE)</span>
            <span className="text-[#E5B869]">ACTIVE: [{activeCitation}]</span>
          </div>

          {preset.chunks.map((chunk) => {
            const isActive = chunk.citationId === activeCitation;
            return (
              <div
                key={chunk.chunkId}
                ref={(el) => {
                  chunkRefs.current[chunk.citationId] = el;
                }}
                onMouseEnter={() => handleSelectCitation(chunk.citationId)}
                onClick={() => handleSelectCitation(chunk.citationId)}
                className={`cursor-pointer border p-4 transition-colors duration-200 ${
                  isActive
                    ? "border-[#38BDF8]/75 bg-[#060709]"
                    : "border-white/[0.08] bg-[#060709]/65 hover:border-white/[0.2]"
                }`}
              >
                <div className="mb-2 flex items-center justify-between gap-2 font-mono text-[10px] tracking-[0.1em]">
                  <div className="flex items-center gap-2">
                    <span
                      className={`border px-1.5 py-0.5 font-semibold ${
                        isActive
                          ? "border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]"
                          : "border-white/[0.14] text-[#8A909E]"
                      }`}
                    >
                      [{chunk.citationId}]
                    </span>
                    <span className="text-[#F4F5F7]">{chunk.chunkId}</span>
                    <span className="text-[#8A909E]">{chunk.pageLabel}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-1 w-12 overflow-hidden bg-white/[0.08]">
                      <div
                        className="h-full bg-[#38BDF8]"
                        style={{ width: `${chunk.cosinePct}%` }}
                      />
                    </div>
                    <span className="text-[#38BDF8]">cos:{chunk.cosineScore}</span>
                  </div>
                </div>

                <p className="font-sans text-xs leading-relaxed text-[#8A909E]">
                  {chunk.before}
                  <span className="bg-[#E5B869]/20 px-1 text-[#E5B869]">
                    {chunk.highlight}
                  </span>
                  {chunk.after}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
