"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { subscribeScroll } from "@/lib/scrollStore";

interface ExtractedStrip {
  id: number;
  sourceLabel: string;
  pageLabel: string;
  cosine: string;
  sentence: string;
  sectionTag: string;
  // Relative position inside PDF window (0..1)
  pdfTopFrac: number;
  // Phase 1 waypoint offsets inside PDF frame for retriever cursor
  cursorStartXFrac: number;
  cursorEndXFrac: number;
  // Phase 2 stacked dock top fraction inside stage (0..1)
  dockTopFrac: number;
}

const EXTRACTED_STRIPS: ExtractedStrip[] = [
  {
    id: 1,
    sourceLabel: "SOURCE 01",
    pageLabel: "p.04",
    cosine: "0.94",
    sentence: "fastembed ONNX Runtime holds cold container RSS at 74.2 MB without PyTorch.",
    sectionTag: "ABSTRACT",
    pdfTopFrac: 0.25,
    cursorStartXFrac: 0.14,
    cursorEndXFrac: 0.84,
    dockTopFrac: 0.28,
  },
  {
    id: 2,
    sourceLabel: "SOURCE 02",
    pageLabel: "p.11",
    cosine: "0.91",
    sentence: "Rolling 8-chunk ingestion over 500-word sliding windows eliminates OOM upload spikes.",
    sectionTag: "II. METHODOLOGY",
    pdfTopFrac: 0.5,
    cursorStartXFrac: 0.14,
    cursorEndXFrac: 0.86,
    dockTopFrac: 0.49,
  },
  {
    id: 3,
    sourceLabel: "SOURCE 03",
    pageLabel: "p.17",
    cosine: "0.87",
    sentence: "Normalized NumPy cosine lookup feeds grounded 800 t/s Groq SSE inline citations.",
    sectionTag: "III. BENCHMARK",
    pdfTopFrac: 0.8,
    cursorStartXFrac: 0.14,
    cursorEndXFrac: 0.85,
    dockTopFrac: 0.7,
  },
];

const STREAM_SEGMENTS: ReadonlyArray<{ text: string; cite?: number }> = [
  {
    text: "Eliminating PyTorch and external ChromaDB lets fastembed ONNX Runtime execute normalized float32 embeddings inside a",
  },
  { text: "74.2 MB process footprint", cite: 1 },
  {
    text: "Uploaded technical documents split into 500-word sliding spans processed in rolling 8-chunk batches so ingestion RAM",
  },
  { text: "never spikes on free-tier CPUs", cite: 2 },
  {
    text: "Vector similarity queries resolve cleanly in NumPy and stream grounded answers over",
  },
  { text: "Groq 800 t/s SSE endpoints.", cite: 3 },
];

const BENCHMARK_ROWS = [
  { stack: "PyTorch + ChromaDB", ram: "512.0 MB", latency: "310 ms", highlight: false },
  { stack: "PaperChat ONNX + NumPy", ram: "74.2 MB", latency: "14 ms", highlight: true },
] as const;

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - clamp01(t), 3);
}

function easeInOutCubic(t: number) {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export default function PaperChatMacroRipLab({
  className = "",
}: {
  className?: string;
}) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const pdfWindowRef = useRef<HTMLDivElement | null>(null);
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const cursorCosRef = useRef<HTMLSpanElement | null>(null);
  const highlightBarRefs = useRef<Array<HTMLDivElement | null>>([]);
  const cutoutRefs = useRef<Array<HTMLDivElement | null>>([]);
  const peelStripRefs = useRef<Array<HTMLDivElement | null>>([]);
  const stripPortRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const terminalRef = useRef<HTMLDivElement | null>(null);
  const badgeRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const tetherGroupRefs = useRef<Record<number, SVGGElement | null>>({});
  const glowPathRefs = useRef<Record<number, SVGPathElement | null>>({});
  const corePathRefs = useRef<Record<number, SVGPathElement | null>>({});
  const startCircleRefs = useRef<Record<number, SVGCircleElement | null>>({});
  const endCircleRefs = useRef<Record<number, SVGCircleElement | null>>({});
  const dotRefs = useRef<Record<number, SVGCircleElement | null>>({});

  const progressRef = useRef(0);

  const [isDesktop, setIsDesktop] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [scrubPct, setScrubPct] = useState(0);
  const [streamedCount, setStreamedCount] = useState(0);
  const [sseRate, setSseRate] = useState(0);
  const [hoveredCite, setHoveredCite] = useState<number | null>(null);

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px) and (pointer: fine)", () => {
      setIsDesktop(true);
      return () => setIsDesktop(false);
    });
    return () => mm.revert();
  }, []);

  const allWords = STREAM_SEGMENTS.flatMap((seg) =>
    seg.text.split(" ").map((word, idx, arr) => ({
      word,
      cite: idx === arr.length - 1 ? seg.cite : undefined,
    }))
  );

  // Native scroll tracker -> progressRef + discrete React state buckets
  useEffect(() => {
    if (!isDesktop) return;
    let prevPhase = -1;
    let prevPct = -1;
    let prevWords = -1;
    let prevRate = -1;

    const unsub = subscribeScroll(({ vh }) => {
      const el = outerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = Math.max(1, el.offsetHeight - vh);
      const raw = clamp01(-rect.top / total);
      progressRef.current = raw;

      const phase = raw < 0.35 ? 0 : raw < 0.68 ? 1 : 2;
      if (phase !== prevPhase) {
        prevPhase = phase;
        setPhaseIdx(phase);
      }

      const pct = Math.round(raw * 100);
      if (pct !== prevPct) {
        prevPct = pct;
        setScrubPct(pct);
      }

      const tStream = clamp01((raw - 0.68) / 0.23);
      const wc = Math.round(tStream * allWords.length);
      if (wc !== prevWords) {
        prevWords = wc;
        setStreamedCount(wc);
      }

      const rate = tStream > 0.02 ? Math.round(lerp(640, 800, easeOutCubic(tStream))) : 0;
      if (rate !== prevRate) {
        prevRate = rate;
        setSseRate(rate);
      }
    });

    return unsub;
  }, [isDesktop, allWords.length]);

  // Desktop 60fps 2.5D UI Choreography Loop (Direct DOM transforms, zero GC allocations)
  useEffect(() => {
    if (!isDesktop) return;
    const outer = outerRef.current;
    const stage = stageRef.current;
    if (!outer || !stage) return;

    let isVisible = true;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    io.observe(outer);

    let smoothP = progressRef.current;
    let time = 0;
    let rafId = 0;

    const tick = () => {
      if (!document.hidden && isVisible) {
        time += 0.016;
        smoothP += (progressRef.current - smoothP) * 0.16;
        const p = smoothP;

        const sw = stage.clientWidth;
        const sh = stage.clientHeight;
        const pdfW = Math.min(640, sw * 0.56);
        const pdfH = Math.min(480, sh * 0.68);
        const pdfLeft = (sw - pdfW) * 0.5;
        const pdfTop = sh * 0.51 - pdfH * 0.5;

        const pScan = clamp01(p / 0.35);
        const pPeel = clamp01((p - 0.35) / 0.31);
        const pDockEase = easeInOutCubic(pPeel);
        const pSynth = easeOutCubic(clamp01((p - 0.67) / 0.2));

        // 1. Oversized Obsidian PDF Reader Window 2.5D depth transform
        const pdfEl = pdfWindowRef.current;
        if (pdfEl) {
          const zBack = lerp(0, -140, pDockEase);
          const rotX = lerp(0, 7, pDockEase);
          const rotY = lerp(0, -5, pDockEase);
          const scale = lerp(1, 0.84, pDockEase);
          const opacity = lerp(1, 0.28, pDockEase);
          pdfEl.style.transform = `translate3d(-50%, -50%, ${zBack.toFixed(
            1
          )}px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(
            2
          )}deg) scale(${scale.toFixed(3)})`;
          pdfEl.style.opacity = opacity.toFixed(3);
        }

        // 2. Phase 1 Autonomous Retriever Cursor & Gold Highlight Sweeps
        const cursorEl = cursorRef.current;
        const cosLabelEl = cursorCosRef.current;
        if (cursorEl) {
          const cursorFade = p < 0.35 ? 1 : 1 - clamp01((p - 0.35) / 0.05);
          if (cursorFade <= 0.02) {
            cursorEl.style.opacity = "0";
          } else {
            const subIdx = pScan < 0.34 ? 0 : pScan < 0.67 ? 1 : 2;
            const localT = clamp01((pScan - subIdx * 0.33) / 0.31);
            const strip = EXTRACTED_STRIPS[subIdx];

            const cx = pdfLeft + lerp(strip.cursorStartXFrac, strip.cursorEndXFrac, easeOutCubic(localT)) * pdfW;
            const cy = pdfTop + strip.pdfTopFrac * pdfH;

            cursorEl.style.opacity = cursorFade.toFixed(3);
            cursorEl.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 40px)`;
            if (cosLabelEl) {
              cosLabelEl.textContent = `RETRIEVER // K=3 · cos:${strip.cosine}`;
            }
          }
        }

        // Gold scan bars on PDF lines + exposed dark cutouts when lifted
        for (let i = 0; i < EXTRACTED_STRIPS.length; i++) {
          const barEl = highlightBarRefs.current[i];
          const cutEl = cutoutRefs.current[i];
          const scanLocal = clamp01((pScan - i * 0.33) / 0.28);

          if (barEl) {
            barEl.style.transform = `scaleX(${easeOutCubic(scanLocal).toFixed(3)})`;
            barEl.style.opacity = (scanLocal > 0.02 ? 1 - pDockEase : 0).toFixed(3);
          }

          if (cutEl) {
            cutEl.style.opacity = clamp01(pPeel * 1.4).toFixed(3);
          }
        }

        // 3. Phase 2 Physical 2.5D Strip Peel -> Left Grounded Context Dock
        const dockLeft = Math.max(36, sw * 0.045);
        const stripTargetW = Math.min(395, Math.max(300, sw * 0.31));
        const originW = pdfW * 0.84;

        for (let i = 0; i < EXTRACTED_STRIPS.length; i++) {
          const strip = EXTRACTED_STRIPS[i];
          const el = peelStripRefs.current[i];
          if (!el) continue;

          // Staggered lift for each strip
          const localPeel = clamp01((pPeel - i * 0.08) / 0.78);
          const eased = easeInOutCubic(localPeel);

          const startX = pdfLeft + pdfW * 0.08;
          const startY = pdfTop + strip.pdfTopFrac * pdfH - 22;
          const endX = dockLeft;
          const endY = sh * strip.dockTopFrac - 46;

          // Micro-recoil dock lock right after landing
          const settleImpulse =
            localPeel > 0.82 && localPeel < 1
              ? Math.sin(((localPeel - 0.82) / 0.18) * Math.PI) * -8
              : 0;

          const x = lerp(startX, endX, eased) + settleImpulse;
          const y = lerp(startY, endY, eased);
          const z = Math.sin(eased * Math.PI) * 110;
          const rx = Math.sin(eased * Math.PI) * 8;
          const ry = Math.sin(eased * Math.PI) * -10;
          const curW = lerp(originW, stripTargetW, eased);

          const showStrip = pPeel > 0.01;
          el.style.opacity = showStrip ? "1" : "0";
          el.style.width = `${curW.toFixed(1)}px`;
          el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(
            1
          )}px, ${z.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
          el.style.pointerEvents = localPeel > 0.85 ? "auto" : "none";
        }

        // 4. Phase 3 Right Synthesis Terminal slide-in
        const termEl = terminalRef.current;
        if (termEl) {
          const tx = lerp(56, 0, pSynth);
          termEl.style.opacity = pSynth.toFixed(3);
          termEl.style.transform = `translate3d(${tx.toFixed(1)}px, -50%, 0)`;
          termEl.style.pointerEvents = pSynth > 0.5 ? "auto" : "none";
        }

        // 5. Sub-pixel locked SVG Laser Tethers updated directly inside rAF from live DOM rects
        const sr = stage.getBoundingClientRect();
        for (let i = 0; i < EXTRACTED_STRIPS.length; i++) {
          const strip = EXTRACTED_STRIPS[i];
          const groupEl = tetherGroupRefs.current[strip.id];
          const portEl = stripPortRefs.current[i];
          const badgeEl = badgeRefs.current[strip.id];

          if (!groupEl || !portEl || !badgeEl || p < 0.68 || pSynth < 0.12) {
            if (groupEl) groupEl.style.visibility = "hidden";
            continue;
          }

          const pr = portEl.getBoundingClientRect();
          const br = badgeEl.getBoundingClientRect();
          if (pr.width === 0 || br.width === 0) {
            groupEl.style.visibility = "hidden";
            continue;
          }

          groupEl.style.visibility = "visible";

          const sx = pr.left + pr.width * 0.5 - sr.left;
          const sy = pr.top + pr.height * 0.5 - sr.top;
          const ex = br.left - sr.left - 3;
          const ey = br.top + br.height * 0.5 - sr.top;
          const midX = (sx + ex) * 0.5;
          const cx1 = lerp(sx, midX, 0.82);
          const cy1 = sy;
          const cx2 = lerp(midX, ex, 0.18);
          const cy2 = ey;

          const d = `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${cx1.toFixed(1)} ${cy1.toFixed(
            1
          )}, ${cx2.toFixed(1)} ${cy2.toFixed(1)}, ${ex.toFixed(1)} ${ey.toFixed(1)}`;

          const glowEl = glowPathRefs.current[strip.id];
          const coreEl = corePathRefs.current[strip.id];
          const startC = startCircleRefs.current[strip.id];
          const endC = endCircleRefs.current[strip.id];
          const dotEl = dotRefs.current[strip.id];

          if (glowEl) glowEl.setAttribute("d", d);
          if (coreEl) coreEl.setAttribute("d", d);
          if (startC) {
            startC.setAttribute("cx", sx.toFixed(1));
            startC.setAttribute("cy", sy.toFixed(1));
          }
          if (endC) {
            endC.setAttribute("cx", ex.toFixed(1));
            endC.setAttribute("cy", ey.toFixed(1));
          }

          if (dotEl) {
            const t = (time * 0.9 + i * 0.27) % 1;
            const inv = 1 - t;
            const px =
              inv * inv * inv * sx +
              3 * inv * inv * t * cx1 +
              3 * inv * t * t * cx2 +
              t * t * t * ex;
            const py =
              inv * inv * inv * sy +
              3 * inv * inv * t * cy1 +
              3 * inv * t * t * cy2 +
              t * t * t * ey;
            dotEl.setAttribute("cx", px.toFixed(1));
            dotEl.setAttribute("cy", py.toFixed(1));
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
    };
  }, [isDesktop]);

  return (
    <div className={className}>
      {isDesktop ? (
        <div ref={outerRef} className="relative h-[280vh] w-full">
          <div
            ref={stageRef}
            style={{ perspective: "1400px" }}
            className="sticky top-0 h-screen w-full overflow-hidden bg-[#060709]"
          >
            {/* Subtle Swiss architectural background grid */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-30"
              style={{
                backgroundImage:
                  "linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)",
                backgroundSize: "48px 48px",
              }}
            />

            {/* Top HUD Header Strip */}
            <div className="relative z-30 mx-auto flex w-full max-w-7xl items-center justify-between border-b border-white/[0.08] px-8 py-4">
              <div className="flex items-center gap-4">
                <span className="font-mono text-[10px] tracking-[0.2em] text-[#E5B869]">
                  OPTION B // MACRO UI RIP &amp; STITCH
                </span>
                <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.12em]">
                  {["01 EXTRACT", "02 PEEL & DOCK", "03 CITE STITCH"].map((label, idx) => (
                    <span
                      key={label}
                      className={`border px-2 py-0.5 transition-colors duration-200 ${
                        phaseIdx === idx
                          ? "border-[#38BDF8]/70 bg-[#38BDF8]/15 text-[#38BDF8]"
                          : "border-white/[0.08] bg-[#0C0E13]/80 text-[#8A909E]"
                      }`}
                    >
                      {label}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
                <span className="border border-[#E5B869]/40 bg-[#E5B869]/10 px-2.5 py-1 text-[#E5B869]">
                  RSS: 74.2 MB
                </span>
                <span className="border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-2.5 py-1 text-[#38BDF8]">
                  SCRUB: {String(scrubPct).padStart(3, "0")}%
                </span>
              </div>
            </div>

            {/* Oversized Obsidian PDF Reader Window */}
            <div
              ref={pdfWindowRef}
              style={{
                left: "50%",
                top: "51%",
                width: "min(640px, 56vw)",
                height: "min(480px, 68vh)",
                transformStyle: "preserve-3d",
                transform: "translate3d(-50%, -50%, 0)",
              }}
              className="absolute z-10 flex flex-col border border-white/[0.14] bg-[#0C0E13]/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]"
            >
              {/* PDF Reader Chrome */}
              <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#060709] px-4 py-2.5 font-mono text-[10px] tracking-[0.12em]">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#38BDF8]" />
                  <span className="text-[#F4F5F7]">SPEC_2025_ONNX_RAG.PDF</span>
                  <span className="text-[#8A909E]">P. 04-17</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[#8A909E]">MEM</span>
                  <span className="text-[#E5B869]">&lt;80 MB RAM</span>
                </div>
              </div>

              {/* Academic Document Body + Recessed Cutout Beds */}
              <div className="relative flex-1 overflow-hidden px-7 py-5">
                <div className="mb-3 border-b border-white/[0.08] pb-2">
                  <div className="font-mono text-[9px] tracking-[0.16em] text-[#38BDF8]">
                    ARXIV PREPRINT // SYSTEMS &amp; RETRIEVAL
                  </div>
                  <div className="mt-1 font-display text-base font-semibold tracking-[-0.02em] text-[#F4F5F7]">
                    Sub-80MB Grounded Document Retrieval with Quantized ONNX
                  </div>
                </div>

                {/* Strip 01 Bed & Gold Highlight */}
                <div className="relative my-2.5 border border-white/[0.05] bg-[#060709]/65 px-3 py-2">
                  <div className="font-mono text-[9px] tracking-[0.14em] text-[#8A909E]">
                    01 // ABSTRACT
                  </div>
                  <div className="relative mt-1">
                    <div
                      ref={(el) => {
                        highlightBarRefs.current[0] = el;
                      }}
                      className="pointer-events-none absolute inset-y-0 left-0 right-0 origin-left bg-[#E5B869]/20"
                      style={{ transform: "scaleX(0)", opacity: 0 }}
                    />
                    <p className="relative font-sans text-xs text-[#F4F5F7]/85">
                      {EXTRACTED_STRIPS[0].sentence}
                    </p>
                  </div>
                  <div
                    ref={(el) => {
                      cutoutRefs.current[0] = el;
                    }}
                    style={{ opacity: 0 }}
                    className="pointer-events-none absolute inset-0 flex items-center justify-between border border-dashed border-[#E5B869]/35 bg-[#060709] px-3 font-mono text-[9px] text-[#E5B869]"
                  >
                    <span>RECESSED CUTOUT // SOURCE 01 LIFTED</span>
                    <span>p.04 · 0.94</span>
                  </div>
                </div>

                {/* Strip 02 Bed & Methodology */}
                <div className="relative my-3 border border-white/[0.05] bg-[#060709]/65 px-3 py-2">
                  <div className="font-mono text-[9px] tracking-[0.14em] text-[#8A909E]">
                    02 // METHODOLOGY &amp; BATCHING
                  </div>
                  <div className="relative mt-1">
                    <div
                      ref={(el) => {
                        highlightBarRefs.current[1] = el;
                      }}
                      className="pointer-events-none absolute inset-y-0 left-0 right-0 origin-left bg-[#E5B869]/20"
                      style={{ transform: "scaleX(0)", opacity: 0 }}
                    />
                    <p className="relative font-sans text-xs text-[#F4F5F7]/85">
                      {EXTRACTED_STRIPS[1].sentence}
                    </p>
                  </div>
                  <div
                    ref={(el) => {
                      cutoutRefs.current[1] = el;
                    }}
                    style={{ opacity: 0 }}
                    className="pointer-events-none absolute inset-0 flex items-center justify-between border border-dashed border-[#E5B869]/35 bg-[#060709] px-3 font-mono text-[9px] text-[#E5B869]"
                  >
                    <span>RECESSED CUTOUT // SOURCE 02 LIFTED</span>
                    <span>p.11 · 0.91</span>
                  </div>
                </div>

                {/* Mini Academic Benchmark Table */}
                <div className="my-3 border border-white/[0.08] bg-[#060709]">
                  <div className="grid grid-cols-3 border-b border-white/[0.08] px-3 py-1 font-mono text-[9px] text-[#8A909E]">
                    <span>RUNTIME ENGINE</span>
                    <span>COLD RSS</span>
                    <span>QUERY COSINE</span>
                  </div>
                  {BENCHMARK_ROWS.map((row) => (
                    <div
                      key={row.stack}
                      className={`grid grid-cols-3 px-3 py-1.5 font-mono text-[10px] ${
                        row.highlight ? "text-[#E5B869]" : "text-[#8A909E]"
                      }`}
                    >
                      <span>{row.stack}</span>
                      <span>{row.ram}</span>
                      <span>{row.latency}</span>
                    </div>
                  ))}
                </div>

                {/* Strip 03 Bed */}
                <div className="relative mt-2 border border-white/[0.05] bg-[#060709]/65 px-3 py-2">
                  <div className="font-mono text-[9px] tracking-[0.14em] text-[#8A909E]">
                    03 // BENCHMARK &amp; STREAMING
                  </div>
                  <div className="relative mt-1">
                    <div
                      ref={(el) => {
                        highlightBarRefs.current[2] = el;
                      }}
                      className="pointer-events-none absolute inset-y-0 left-0 right-0 origin-left bg-[#E5B869]/20"
                      style={{ transform: "scaleX(0)", opacity: 0 }}
                    />
                    <p className="relative font-sans text-xs text-[#F4F5F7]/85">
                      {EXTRACTED_STRIPS[2].sentence}
                    </p>
                  </div>
                  <div
                    ref={(el) => {
                      cutoutRefs.current[2] = el;
                    }}
                    style={{ opacity: 0 }}
                    className="pointer-events-none absolute inset-0 flex items-center justify-between border border-dashed border-[#E5B869]/35 bg-[#060709] px-3 font-mono text-[9px] text-[#E5B869]"
                  >
                    <span>RECESSED CUTOUT // SOURCE 03 LIFTED</span>
                    <span>p.17 · 0.87</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Phase 1 Autonomous Retriever Cursor */}
            <div
              ref={cursorRef}
              style={{ opacity: 0 }}
              className="pointer-events-none absolute top-0 left-0 z-30 flex items-center gap-2"
            >
              <span className="h-3.5 w-3.5 rounded-full border border-[#38BDF8] bg-[#38BDF8]/30 shadow-[0_0_12px_#38BDF8]" />
              <span
                ref={cursorCosRef}
                className="border border-[#38BDF8]/80 bg-[#060709]/95 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[0.08em] text-[#38BDF8]"
              >
                RETRIEVER // K=3 · cos:0.94
              </span>
            </div>

            {/* Left Grounded Context Dock Header Label (Appears in Phase 2/3) */}
            {phaseIdx >= 1 && (
              <div
                style={{ left: "max(36px, 4.5%)", top: "17%" }}
                className="pointer-events-none absolute z-20 font-mono text-[10px] tracking-[0.16em] text-[#E5B869]"
              >
                GROUNDED CONTEXT DOCK // K=3
              </div>
            )}

            {/* 3 Physical 2.5D Peeled Glass Strips */}
            {EXTRACTED_STRIPS.map((strip, idx) => {
              const isHighlighted = hoveredCite === strip.id;
              const dimmed = hoveredCite !== null && hoveredCite !== strip.id;
              return (
                <div
                  key={strip.id}
                  ref={(el) => {
                    peelStripRefs.current[idx] = el;
                  }}
                  onMouseEnter={() => setHoveredCite(strip.id)}
                  onMouseLeave={() => setHoveredCite(null)}
                  style={{ opacity: 0, transformStyle: "preserve-3d" }}
                  className={`absolute top-0 left-0 z-20 cursor-pointer border bg-[#0C0E13]/95 p-3.5 shadow-[inset_0_1px_0_rgba(229,184,105,0.65)] transition-opacity duration-200 ${
                    isHighlighted
                      ? "border-[#38BDF8] shadow-[0_0_24px_rgba(56,189,248,0.22)]"
                      : "border-[#E5B869]/55"
                  } ${dimmed ? "opacity-30" : ""}`}
                >
                  <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] tracking-[0.12em]">
                    <span className="flex items-center gap-2">
                      <span className="border border-[#E5B869]/60 bg-[#E5B869]/15 px-1.5 py-0.5 font-semibold text-[#E5B869]">
                        {strip.sourceLabel} · {strip.pageLabel}
                      </span>
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums text-[#38BDF8]">cos:{strip.cosine}</span>
                      <span
                        ref={(el) => {
                          stripPortRefs.current[idx] = el;
                        }}
                        className="h-2.5 w-2.5 rounded-full border border-[#38BDF8] bg-[#060709]"
                      />
                    </div>
                  </div>
                  <p className="font-sans text-xs leading-relaxed text-[#F4F5F7]">
                    {strip.sentence}
                  </p>
                </div>
              );
            })}

            {/* Right Synthesis Terminal (Slides in during Phase 3) */}
            <div
              ref={terminalRef}
              style={{
                right: "max(36px, 4.5%)",
                top: "50%",
                width: "min(470px, 38vw)",
                opacity: 0,
              }}
              className="absolute z-20 border border-[#38BDF8]/45 bg-[#0C0E13]/95 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-md"
            >
              <div className="mb-3 flex items-center justify-between border-b border-white/[0.08] pb-2.5 font-mono text-[10px] tracking-[0.14em]">
                <span className="text-[#38BDF8]">SYNTHESIS TERMINAL // GROQ SSE</span>
                <span className="tabular-nums text-[#E5B869]">{sseRate} t/s SSE</span>
              </div>

              <div className="min-h-[185px]">
                <p className="font-sans text-[14.5px] leading-[1.7] text-[#F4F5F7]">
                  {allWords.slice(0, streamedCount).map((w, idx) => (
                    <span key={idx}>
                      {w.word}{" "}
                      {w.cite !== undefined && (
                        <button
                          ref={(el) => {
                            if (w.cite !== undefined) {
                              badgeRefs.current[w.cite] = el;
                            }
                          }}
                          type="button"
                          onMouseEnter={() => setHoveredCite(w.cite ?? null)}
                          onMouseLeave={() => setHoveredCite(null)}
                          className={`mx-0.5 inline-flex items-center border px-1.5 py-0.5 align-middle font-mono text-[10px] font-semibold transition-colors ${
                            hoveredCite === w.cite
                              ? "border-[#E5B869] bg-[#E5B869]/20 text-[#E5B869]"
                              : "border-[#38BDF8]/70 bg-[#38BDF8]/15 text-[#38BDF8]"
                          }`}
                        >
                          [{w.cite}]
                        </button>
                      )}{" "}
                    </span>
                  ))}
                  {streamedCount > 0 && streamedCount < allWords.length && (
                    <span className="inline-block h-3.5 w-1.5 animate-pulse bg-[#38BDF8] align-middle" />
                  )}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-white/[0.08] pt-3 font-mono text-[10px] tabular-nums tracking-[0.1em] text-[#8A909E]">
                <span>HOVER [1] [2] [3] TO ISOLATE TETHER</span>
                <span className="text-[#E5B869]">100% CITED</span>
              </div>
            </div>

            {/* Dynamic SVG Laser Tethers Overlay (Dock Port -> Inline Badge) */}
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[25] h-full w-full"
            >
              {EXTRACTED_STRIPS.map((strip) => {
                const isActive = hoveredCite === null || hoveredCite === strip.id;
                return (
                  <g
                    key={strip.id}
                    ref={(el) => {
                      tetherGroupRefs.current[strip.id] = el;
                    }}
                    style={{
                      visibility: "hidden",
                      opacity: isActive ? 1 : 0.22,
                      transition: "opacity 180ms ease-out",
                    }}
                  >
                    <path
                      ref={(el) => {
                        glowPathRefs.current[strip.id] = el;
                      }}
                      fill="none"
                      stroke="rgba(56, 189, 248, 0.2)"
                      strokeWidth={hoveredCite === strip.id ? 6 : 3.5}
                    />
                    <path
                      ref={(el) => {
                        corePathRefs.current[strip.id] = el;
                      }}
                      fill="none"
                      stroke={hoveredCite === strip.id ? "#E5B869" : "#38BDF8"}
                      strokeWidth={hoveredCite === strip.id ? 2 : 1.4}
                      strokeDasharray="6 4"
                    />
                    <circle
                      ref={(el) => {
                        startCircleRefs.current[strip.id] = el;
                      }}
                      r="3"
                      fill="#E5B869"
                    />
                    <circle
                      ref={(el) => {
                        endCircleRefs.current[strip.id] = el;
                      }}
                      r="3"
                      fill="#38BDF8"
                    />
                    <circle
                      ref={(el) => {
                        dotRefs.current[strip.id] = el;
                      }}
                      r={hoveredCite === strip.id ? "4" : "3"}
                      fill="#F4F5F7"
                    />
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      ) : (
        /* Mobile <768px Stepped Interactive Fallback */
        <div className="mx-auto max-w-xl px-4 py-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] tracking-[0.16em] text-[#E5B869]">
              OPTION B // MACRO UI RIP &amp; STITCH
            </span>
            <span className="font-mono text-[10px] tabular-nums text-[#38BDF8]">
              800 t/s SSE
            </span>
          </div>

          <div className="mb-4 grid grid-cols-3 gap-2">
            {["[ 01 SCAN ]", "[ 02 PEEL ]", "[ 03 CITE ]"].map((label, idx) => (
              <button
                key={label}
                type="button"
                onClick={() => setPhaseIdx(idx)}
                className={`border py-2 font-mono text-[10px] tracking-[0.08em] transition-colors ${
                  phaseIdx === idx
                    ? "border-[#E5B869] bg-[#E5B869]/15 text-[#E5B869]"
                    : "border-white/[0.1] bg-[#0C0E13] text-[#8A909E]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="space-y-2.5 border border-white/[0.1] bg-[#0C0E13] p-3.5">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-2 font-mono text-[10px] text-[#8A909E]">
              <span>SPEC_2025_ONNX_RAG.PDF</span>
              <span className="text-[#E5B869]">&lt;80 MB RAM</span>
            </div>

            {EXTRACTED_STRIPS.map((strip) => (
              <div
                key={strip.id}
                onClick={() => setHoveredCite(strip.id)}
                className={`border p-3 transition-transform duration-300 ${
                  phaseIdx >= 1
                    ? "translate-x-1 border-[#E5B869]/70 bg-[#060709]"
                    : "border-white/[0.08] bg-[#060709]/70"
                }`}
              >
                <div className="mb-1 flex items-center justify-between font-mono text-[10px]">
                  <span className="text-[#E5B869]">
                    {strip.sourceLabel} · {strip.pageLabel}
                  </span>
                  <span className="text-[#38BDF8]">cos:{strip.cosine}</span>
                </div>
                <p className="font-sans text-xs text-[#F4F5F7]">{strip.sentence}</p>
              </div>
            ))}

            {phaseIdx === 2 && (
              <div className="border border-[#38BDF8]/50 bg-[#060709] p-3">
                <div className="mb-1 font-mono text-[10px] text-[#38BDF8]">
                  GROUNDED SSE RESPONSE // 800 t/s
                </div>
                <p className="font-sans text-xs leading-relaxed text-[#F4F5F7]">
                  fastembed ONNX holds cold RSS at 74.2 MB{" "}
                  <span className="border border-[#38BDF8] px-1 font-mono text-[10px] text-[#38BDF8]">
                    [1]
                  </span>
                  , 8-chunk rolling batches avoid OOM spikes{" "}
                  <span className="border border-[#38BDF8] px-1 font-mono text-[10px] text-[#38BDF8]">
                    [2]
                  </span>
                  , and NumPy cosine streams cited answers over SSE{" "}
                  <span className="border border-[#38BDF8] px-1 font-mono text-[10px] text-[#38BDF8]">
                    [3]
                  </span>
                  .
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
