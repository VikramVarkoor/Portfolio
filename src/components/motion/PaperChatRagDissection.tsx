"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { subscribeScroll } from "@/lib/scrollStore";

interface AtomParticle {
  // Paper origin (-0.5..0.5 inside miniature sheet)
  ou: number;
  ov: number;
  // 3D Vector Sphere unit coordinates
  sx: number;
  sy: number;
  sz: number;
  // Macro PDF Reader window rectangular map target (-0.5..0.5)
  ru: number;
  rv: number;
  // Soft ambient dispersion coordinates
  nx: number;
  ny: number;
  seed: number;
  size: number;
  tone: number; // 0 = white, 1 = cyan, 2 = gold
}

interface ExtractedStrip {
  id: number;
  sourceLabel: string;
  pageLabel: string;
  cosine: string;
  sentence: string;
  pdfTopFrac: number;
  cursorStartXFrac: number;
  cursorEndXFrac: number;
  dockTopFrac: number;
}

const EXTRACTED_STRIPS: ExtractedStrip[] = [
  {
    id: 1,
    sourceLabel: "SOURCE 01",
    pageLabel: "p.04",
    cosine: "0.94",
    sentence: "fastembed ONNX Runtime holds cold container RSS at 74.2 MB without PyTorch.",
    pdfTopFrac: 0.25,
    cursorStartXFrac: 0.14,
    cursorEndXFrac: 0.84,
    dockTopFrac: 0.24,
  },
  {
    id: 2,
    sourceLabel: "SOURCE 02",
    pageLabel: "p.11",
    cosine: "0.91",
    sentence: "Rolling 8-chunk ingestion over 500-word sliding windows eliminates OOM upload spikes.",
    pdfTopFrac: 0.5,
    cursorStartXFrac: 0.14,
    cursorEndXFrac: 0.86,
    dockTopFrac: 0.5,
  },
  {
    id: 3,
    sourceLabel: "SOURCE 03",
    pageLabel: "p.17",
    cosine: "0.87",
    sentence: "Normalized NumPy cosine lookup feeds grounded 800 t/s Groq SSE inline citations.",
    pdfTopFrac: 0.8,
    cursorStartXFrac: 0.14,
    cursorEndXFrac: 0.85,
    dockTopFrac: 0.76,
  },
];

const STREAM_SEGMENTS: ReadonlyArray<{ text: string; cite?: number }> = [
  {
    text: "Eliminating PyTorch and ChromaDB lets fastembed ONNX Runtime execute normalized float32 embeddings inside a",
  },
  { text: "74.2 MB process footprint", cite: 1 },
  {
    text: "Uploaded PDFs split into 500-word sliding spans processed in rolling 8-chunk batches so ingestion RAM",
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

const PROOF_PLATES = [
  {
    tag: "MEMORY CEILING",
    value: "<80 MB RAM FOOTPRINT",
    sub: "fastembed ONNX + NumPy vs 500MB+ PyTorch",
    accent: "#E5B869",
  },
  {
    tag: "INFERENCE THROUGHPUT",
    value: "800 t/s SSE STREAM",
    sub: "Groq token relay over FastAPI Server-Sent Events",
    accent: "#38BDF8",
  },
  {
    tag: "ATTRIBUTION LOCK",
    value: "100% INLINE CITATION TRACE",
    sub: "Zero ungrounded claims across retrieved spans",
    accent: "#38BDF8",
  },
] as const;

const PARTICLE_COUNT = 2200;
const MOBILE_PARTICLE_COUNT = 600;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

function seededRand(i: number, salt: number) {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

// Pre-allocated deterministic 2,200 particle atlas: Paper -> Fibonacci 3D Sphere -> Reader Frame
const PARTICLES: AtomParticle[] = Array.from({ length: PARTICLE_COUNT }, (_, i) => {
  const zone = seededRand(i, 1);
  let ou = 0;
  let ov = 0;
  let tone = 0;

  if (zone < 0.12) {
    const line = Math.floor(seededRand(i, 2) * 3);
    ou = -0.38 + seededRand(i, 3) * 0.76;
    ov = -0.4 + line * 0.032 + (seededRand(i, 4) - 0.5) * 0.008;
    tone = line === 0 ? 1 : 0;
  } else if (zone < 0.24) {
    const line = Math.floor(seededRand(i, 5) * 4);
    ou = -0.36 + seededRand(i, 6) * 0.72;
    ov = -0.26 + line * 0.025 + (seededRand(i, 7) - 0.5) * 0.006;
  } else if (zone < 0.58) {
    const line = Math.floor(seededRand(i, 8) * 11);
    ou = -0.38 + seededRand(i, 10) * 0.34;
    ov = -0.1 + line * 0.044 + (seededRand(i, 11) - 0.5) * 0.007;
    tone = line === 3 || line === 7 ? 2 : 0;
  } else if (zone < 0.85) {
    const line = Math.floor(seededRand(i, 12) * 8);
    ou = 0.04 + seededRand(i, 13) * 0.34;
    ov = 0.06 + line * 0.044 + (seededRand(i, 14) - 0.5) * 0.007;
    tone = line === 4 ? 2 : 0;
  } else {
    ou = 0.07 + seededRand(i, 15) * 0.28;
    ov = -0.09 + (seededRand(i, 16) - 0.5) * 0.05;
    tone = 1;
  }

  // Uniform Fibonacci distribution on a 3D unit sphere
  const t = 1 - (2 * (i + 0.5)) / PARTICLE_COUNT;
  const rFlat = Math.sqrt(Math.max(0, 1 - t * t));
  const phi = i * GOLDEN_ANGLE;
  const shellScale = 0.86 + seededRand(i, 18) * 0.2;
  const sx = Math.cos(phi) * rFlat * shellScale;
  const sy = t * shellScale;
  const sz = Math.sin(phi) * rFlat * shellScale;

  // Map 45% of particles onto perimeter of Macro PDF Reader Window, 55% to internal grid rows
  let ru = 0;
  let rv = 0;
  if (i % 9 < 4) {
    const edge = i % 4;
    const pEdge = seededRand(i, 19) - 0.5;
    if (edge === 0) {
      ru = pEdge;
      rv = -0.5;
    } else if (edge === 1) {
      ru = pEdge;
      rv = 0.5;
    } else if (edge === 2) {
      ru = -0.5;
      rv = pEdge;
    } else {
      ru = 0.5;
      rv = pEdge;
    }
  } else {
    const row = Math.floor(seededRand(i, 20) * 9);
    ru = -0.43 + seededRand(i, 21) * 0.86;
    rv = -0.36 + row * 0.09 + (seededRand(i, 22) - 0.5) * 0.018;
  }

  if (i % 13 === 0) tone = 2;
  else if (i % 7 === 0) tone = 1;

  return {
    ou,
    ov,
    sx,
    sy,
    sz,
    ru,
    rv,
    nx: 0.05 + seededRand(i, 23) * 0.9,
    ny: 0.06 + seededRand(i, 24) * 0.88,
    seed: seededRand(i, 25) * Math.PI * 2,
    size: 0.85 + seededRand(i, 26) * 1.65,
    tone,
  };
});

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

const HUD_PHASES = [
  "01 ATOMIZE & SPHERE",
  "02 INDEX MATERIALIZE",
  "03 MACRO PEEL & DOCK",
  "04 800 t/s LASER STITCH",
] as const;

const MOBILE_TABS = ["[ 01 SPHERE ]", "[ 02 READER ]", "[ 03 PEEL ]", "[ 04 CITE ]"] as const;

export default function PaperChatRagDissection({
  className = "",
}: {
  className?: string;
}) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const centralStageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mobileCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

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
  const pointerRef = useRef({ x: 0.5, y: 0.5, active: false });

  const [isDesktop, setIsDesktop] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [scrubPct, setScrubPct] = useState(0);
  const [streamedCount, setStreamedCount] = useState(0);
  const [sseRate, setSseRate] = useState(0);
  const [groundedPct, setGroundedPct] = useState(0);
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

  // Native scroll tracker -> progressRef + discrete UI counters
  useEffect(() => {
    if (!isDesktop) return;
    let prevPhase = -1;
    let prevPct = -1;
    let prevWords = -1;
    let prevRate = -1;
    let prevGround = -1;

    const unsub = subscribeScroll(({ vh }) => {
      const el = outerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = Math.max(1, el.offsetHeight - vh);
      const raw = clamp01(-rect.top / total);
      progressRef.current = raw;

      const phase = raw < 0.24 ? 0 : raw < 0.4 ? 1 : raw < 0.72 ? 2 : 3;
      if (phase !== prevPhase) {
        prevPhase = phase;
        setPhaseIdx(phase);
      }

      const pct = Math.round(raw * 100);
      if (pct !== prevPct) {
        prevPct = pct;
        setScrubPct(pct);
      }

      const tStream = clamp01((raw - 0.72) / 0.2);
      const wc = Math.round(tStream * allWords.length);
      if (wc !== prevWords) {
        prevWords = wc;
        setStreamedCount(wc);
      }

      const rate =
        raw >= 0.72 ? Math.round(lerp(640, 800, easeOutCubic(tStream))) : 0;
      if (rate !== prevRate) {
        prevRate = rate;
        setSseRate(rate);
      }

      const gPct =
        raw >= 0.72 ? Math.round(tStream * 100) : raw >= 0.4 ? Math.round(clamp01((raw - 0.4) / 0.32) * 35) : 0;
      if (gPct !== prevGround) {
        prevGround = gPct;
        setGroundedPct(gPct);
      }
    });

    return unsub;
  }, [isDesktop, allWords.length]);

  // Desktop 60fps Unified 4-Act Engine (2,200 Canvas Particles + Macro PDF Rip/Stitch + Live SVG Tethers)
  useEffect(() => {
    if (!isDesktop) return;
    const outer = outerRef.current;
    const stage = centralStageRef.current;
    const canvas = canvasRef.current;
    if (!outer || !stage || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let sw = stage.clientWidth;
    let sh = stage.clientHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      sw = stage.clientWidth;
      sh = stage.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(sw * dpr));
      canvas.height = Math.max(1, Math.floor(sh * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(stage);

    let isVisible = true;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    io.observe(outer);

    const handlePointerMove = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      pointerRef.current.x = clamp01((e.clientX - rect.left) / Math.max(1, rect.width));
      pointerRef.current.y = clamp01((e.clientY - rect.top) / Math.max(1, rect.height));
      pointerRef.current.active = true;
    };
    const handlePointerLeave = () => {
      pointerRef.current.active = false;
    };

    stage.addEventListener("pointermove", handlePointerMove, { passive: true });
    stage.addEventListener("pointerleave", handlePointerLeave);

    let smoothP = progressRef.current;
    let time = 0;
    let rafId = 0;

    const render = () => {
      if (!document.hidden && isVisible && sw > 0 && sh > 0) {
        time += 0.016;
        smoothP += (progressRef.current - smoothP) * 0.16;
        const p = smoothP;

        if (progressBarRef.current) {
          progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
        }

        // Phase timelines across 0..1
        const pScanPaper = clamp01(p / 0.14); // Act 1a: optical laser scan 0..14%
        const pSphere = easeInOutCubic(clamp01((p - 0.11) / 0.1)); // Act 1b: condense into 3D sphere 11..21%
        const pShock = clamp01((p - 0.24) / 0.1); // Act 2a: shockwave ring 24..34%
        const pUnfold = easeOutCubic(clamp01((p - 0.25) / 0.11)); // Act 2b: unfold onto Reader frame 25..36%
        const pReaderFocus = easeOutCubic(clamp01((p - 0.29) / 0.09)); // Act 2c: DOM Macro PDF focus 29..38%
        const pAmbientFade = clamp01((p - 0.34) / 0.12); // Fade mapped dust softly behind UI
        const pReticle = clamp01((p - 0.4) / 0.16); // Act 3a: reticle scan 40..56%
        const pPeel = clamp01((p - 0.56) / 0.12); // Act 3b: peel & dock 56..68%
        const pDockEase = easeInOutCubic(pPeel);
        const pSynth = easeOutCubic(clamp01((p - 0.72) / 0.12)); // Act 4: synthesis terminal slide 72..84%

        // Geometry constants centered inside centralStageRef
        const cx = sw * 0.5;
        const cy = sh * 0.5;
        const miniW = Math.min(320, sw * 0.28);
        const miniH = Math.min(400, sh * 0.72);
        const pdfW = Math.min(630, sw * 0.54);
        const pdfH = Math.min(430, sh * 0.74);
        const pdfLeft = (sw - pdfW) * 0.5;
        const pdfTop = cy - pdfH * 0.5;

        const laserV = pScanPaper < 0.99 ? lerp(-0.52, 0.56, pScanPaper) : 0.62;
        const laserScreenY = cy + laserV * miniH;

        ctx.clearRect(0, 0, sw, sh);

        // Engineering architectural hairline grid
        ctx.strokeStyle = "rgba(255, 255, 255, 0.03)";
        ctx.lineWidth = 1;
        const step = 48;
        ctx.beginPath();
        for (let gx = (sw % step) * 0.5; gx < sw; gx += step) {
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, sh);
        }
        for (let gy = (sh % step) * 0.5; gy < sh; gy += step) {
          ctx.moveTo(0, gy);
          ctx.lineTo(sw, gy);
        }
        ctx.stroke();

        // Act 1a: Miniature obsidian PDF clipped strictly below optical laser line
        if (p < 0.16 && laserV < 0.55) {
          const fadeOut = p > 0.13 ? 1 - clamp01((p - 0.13) / 0.03) : 1;
          ctx.save();
          ctx.globalAlpha = fadeOut;
          ctx.beginPath();
          ctx.rect(0, Math.max(0, laserScreenY), sw, sh);
          ctx.clip();

          ctx.translate(cx, cy);
          ctx.transform(1, -0.018, 0.024, 1, 0, 0);
          const hw = miniW * 0.5;
          const hh = miniH * 0.5;

          ctx.fillStyle = "rgba(12, 14, 19, 0.95)";
          ctx.fillRect(-hw, -hh, miniW, miniH);
          ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
          ctx.lineWidth = 1;
          ctx.strokeRect(-hw, -hh, miniW, miniH);

          ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
          ctx.beginPath();
          ctx.moveTo(-hw, -hh);
          ctx.lineTo(hw, -hh);
          ctx.stroke();

          ctx.fillStyle = "#38BDF8";
          ctx.font = '600 9px "Geist Mono", ui-monospace, monospace';
          ctx.fillText("SPEC_2025 // LIGHTWEIGHT ONNX RAG", -hw + 18, -hh + 24);

          ctx.fillStyle = "#F4F5F7";
          ctx.fillRect(-hw + 18, -hh + 34, miniW * 0.68, 4);
          ctx.fillStyle = "rgba(138, 144, 158, 0.42)";
          for (let l = 0; l < 4; l++) {
            ctx.fillRect(-hw + 18, -hh + 56 + l * 10, miniW - 36 - (l === 3 ? 40 : 0), 2);
          }
          for (let l = 0; l < 11; l++) {
            ctx.fillStyle =
              l === 3 || l === 7 ? "rgba(229, 184, 105, 0.65)" : "rgba(244, 245, 247, 0.34)";
            ctx.fillRect(-hw + 18, -hh + 114 + l * 16, miniW * 0.38, 2.2);
          }

          ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
          ctx.strokeRect(10, -hh + 114, miniW * 0.38, 34);
          ctx.fillStyle = "#38BDF8";
          ctx.fillText("cos(q,d) = q·d / |q||d|", 16, -hh + 134);

          for (let b = 0; b < 4; b++) {
            ctx.fillStyle = b === 3 ? "rgba(229, 184, 105, 0.85)" : "rgba(56, 189, 248, 0.45)";
            ctx.fillRect(14, -hh + 172 + b * 11, 20 + b * 18, 5);
          }
          ctx.restore();
        }

        // Act 1a: Signal Cyan sweeping optical laser bar
        if (pScanPaper > 0.005 && pScanPaper < 0.995 && p < 0.15) {
          const halfW = miniW * 0.65;
          const grad = ctx.createLinearGradient(0, laserScreenY - 22, 0, laserScreenY + 22);
          grad.addColorStop(0, "rgba(56, 189, 248, 0)");
          grad.addColorStop(0.5, "rgba(56, 189, 248, 0.34)");
          grad.addColorStop(1, "rgba(56, 189, 248, 0)");
          ctx.fillStyle = grad;
          ctx.fillRect(cx - halfW, laserScreenY - 22, halfW * 2, 44);

          ctx.strokeStyle = "#38BDF8";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx - halfW, laserScreenY);
          ctx.lineTo(cx + halfW, laserScreenY);
          ctx.stroke();
        }

        // Act 2a: Radial Signal Cyan query shockwave punching from sphere center
        if (pShock > 0.01 && pShock < 0.99) {
          const r = lerp(24, Math.max(sw, sh) * 0.55, easeOutCubic(pShock));
          const a = (1 - pShock) * 0.85;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(56, 189, 248, ${a.toFixed(3)})`;
          ctx.lineWidth = 2.4;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(229, 184, 105, ${(a * 0.45).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        // Volumetric core aura behind rotating 3D Vector Sphere
        if (p > 0.1 && p < 0.36) {
          const sphereGlow = pSphere * (1 - pUnfold * 0.75);
          const spGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.min(sw, sh) * 0.34);
          spGrad.addColorStop(0, `rgba(229, 184, 105, ${(0.18 * sphereGlow).toFixed(3)})`);
          spGrad.addColorStop(0.5, `rgba(56, 189, 248, ${(0.08 * sphereGlow).toFixed(3)})`);
          spGrad.addColorStop(1, "rgba(6, 7, 9, 0)");
          ctx.fillStyle = spGrad;
          ctx.fillRect(0, 0, sw, sh);
        }

        // Sphere rotation angles + pointer parallax
        const parX = pointerRef.current.active ? (pointerRef.current.x - 0.5) * 0.5 : 0;
        const parY = pointerRef.current.active ? (pointerRef.current.y - 0.5) * 0.35 : 0;
        const rotY = time * 0.55 + parX;
        const rotX = 0.28 + Math.sin(time * 0.3) * 0.1 + parY;
        const cosY = Math.cos(rotY);
        const sinY = Math.sin(rotY);
        const cosX = Math.cos(rotX);
        const sinX = Math.sin(rotX);
        const sphereR = Math.min(sw, sh) * 0.27;

        // Render all 2,200 micro-particles across Acts 1-4
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const pt = PARTICLES[i];
          const passDelta = laserV - pt.ov;
          if (passDelta <= 0 && p < 0.14) continue;

          // Position at Act 1a: Atomizing out of miniature paper
          const atomize = p >= 0.14 ? 1 : easeOutCubic(clamp01(passDelta / 0.22));
          const ox = cx + pt.ou * miniW;
          const oy = cy + pt.ov * miniH;
          const burstX = cx + Math.cos(pt.seed) * 210 * atomize + Math.sin(time + pt.seed) * 18;
          const burstY = cy + Math.sin(pt.seed) * 180 * atomize + Math.cos(time + pt.seed) * 16;
          let px = lerp(ox, burstX, atomize);
          let py = lerp(oy, burstY, atomize);
          let depthScale = 1;

          // Position at Act 1b: Condense into rotating 3D Vector Sphere
          if (pSphere > 0.005) {
            const x1 = pt.sx * cosY - pt.sz * sinY;
            const z1 = pt.sx * sinY + pt.sz * cosY;
            const y2 = pt.sy * cosX - z1 * sinX;
            const z2 = pt.sy * sinX + z1 * cosX;

            const persp = 540 / (540 - z2 * sphereR);
            const spX = cx + x1 * sphereR * persp;
            const spY = cy + y2 * sphereR * persp;

            px = lerp(px, spX, pSphere);
            py = lerp(py, spY, pSphere);
            depthScale = lerp(1, clamp01(0.55 + z2 * 0.45), pSphere);
          }

          // Position at Act 2: Shockwave unfold into Macro PDF Reader window frame & typography grid
          if (pUnfold > 0.005) {
            const readerX = cx + pt.ru * pdfW;
            const readerY = cy + pt.rv * pdfH;
            const ambX = pt.nx * sw + Math.sin(time * 0.5 + pt.seed) * 14;
            const ambY = pt.ny * sh + Math.cos(time * 0.45 + pt.seed) * 12;
            const settledTargetX = lerp(readerX, ambX, pAmbientFade);
            const settledTargetY = lerp(readerY, ambY, pAmbientFade);

            px = lerp(px, settledTargetX, pUnfold);
            py = lerp(py, settledTargetY, pUnfold);
            depthScale = lerp(depthScale, 1, pUnfold);
          }

          // Opacity fades softly behind UI once Reader is sharp, leaving clean ambient dust
          const alphaMul =
            (pUnfold > 0.2 ? lerp(0.95, 0.22, pAmbientFade) : 0.95) * (0.45 + depthScale * 0.55);
          if (alphaMul < 0.03) continue;

          const r = pt.size * (0.6 + depthScale * 0.6);
          if (pt.tone === 2) {
            ctx.fillStyle = `rgba(229, 184, 105, ${Math.min(0.95, alphaMul).toFixed(3)})`;
          } else if (pt.tone === 1) {
            ctx.fillStyle = `rgba(56, 189, 248, ${Math.min(0.92, alphaMul * 0.92).toFixed(3)})`;
          } else {
            ctx.fillStyle = `rgba(244, 245, 247, ${Math.min(0.85, alphaMul * 0.72).toFixed(3)})`;
          }

          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }

        // --- ACT 2 -> ACT 4 DOM CHOREOGRAPHY (MACRO READER, PEEL STRIPS, TERMINAL, SVG TETHERS) ---

        // 1. Macro Obsidian PDF Reader Window Focus & Act 3 Tilt-back
        const pdfEl = pdfWindowRef.current;
        if (pdfEl) {
          const zBack = lerp(0, -135, pDockEase);
          const rotX = lerp(0, 6.5, pDockEase);
          const rotY = lerp(0, -4.5, pDockEase);
          const focusScale = lerp(0.94, 1, pReaderFocus);
          const scale = pDockEase > 0.01 ? lerp(1, 0.88, pDockEase) : focusScale;
          const opacity = pDockEase > 0.01 ? lerp(1, 0.36, pDockEase) : pReaderFocus;
          const blurPx = (1 - pReaderFocus) * 12;

          pdfEl.style.opacity = opacity.toFixed(3);
          pdfEl.style.transform = `translate3d(-50%, -50%, ${zBack.toFixed(
            1
          )}px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(
            2
          )}deg) scale(${scale.toFixed(3)})`;
          pdfEl.style.filter = blurPx > 0.25 ? `blur(${blurPx.toFixed(1)}px)` : "none";
          pdfEl.style.willChange =
            pReaderFocus > 0.02 && pReaderFocus < 0.99 ? "transform, filter, opacity" : "auto";
          pdfEl.style.pointerEvents = pReaderFocus > 0.65 && pDockEase < 0.4 ? "auto" : "none";
        }

        // 2. Act 3 Autonomous Signal Cyan Reticle Cursor & Gold Highlight Sweeps
        const cursorEl = cursorRef.current;
        const cosLabelEl = cursorCosRef.current;
        if (cursorEl) {
          const reticleIn = clamp01((p - 0.39) / 0.025);
          const reticleOut = p < 0.56 ? 1 : 1 - clamp01((p - 0.56) / 0.035);
          const cursorAlpha = Math.min(reticleIn, reticleOut);
          if (cursorAlpha <= 0.02) {
            cursorEl.style.opacity = "0";
          } else {
            const subIdx = pReticle < 0.34 ? 0 : pReticle < 0.67 ? 1 : 2;
            const localT = clamp01((pReticle - subIdx * 0.33) / 0.31);
            const strip = EXTRACTED_STRIPS[subIdx];

            const curX =
              pdfLeft +
              lerp(strip.cursorStartXFrac, strip.cursorEndXFrac, easeOutCubic(localT)) * pdfW;
            const curY = pdfTop + strip.pdfTopFrac * pdfH;

            cursorEl.style.opacity = cursorAlpha.toFixed(3);
            cursorEl.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 40px)`;
            if (cosLabelEl) {
              cosLabelEl.textContent = `RETRIEVER // K=3 · cos:${strip.cosine}`;
            }
          }
        }

        // Gold highlight sweeps + recessed cutouts on PDF
        for (let i = 0; i < EXTRACTED_STRIPS.length; i++) {
          const barEl = highlightBarRefs.current[i];
          const cutEl = cutoutRefs.current[i];
          const scanLocal = clamp01((pReticle - i * 0.33) / 0.28);

          if (barEl) {
            barEl.style.transform = `scaleX(${easeOutCubic(scanLocal).toFixed(3)})`;
            barEl.style.opacity = (scanLocal > 0.02 ? 1 - pDockEase : 0).toFixed(3);
          }
          if (cutEl) {
            cutEl.style.opacity = clamp01(pPeel * 1.4).toFixed(3);
          }
        }

        // 3. Act 3 Physical 2.5D Strip Peel -> Left Grounded Context Dock
        const dockLeft = Math.max(36, sw * 0.045);
        const stripTargetW = Math.min(390, Math.max(295, sw * 0.31));
        const originW = pdfW * 0.84;

        for (let i = 0; i < EXTRACTED_STRIPS.length; i++) {
          const strip = EXTRACTED_STRIPS[i];
          const el = peelStripRefs.current[i];
          if (!el) continue;

          const localPeel = clamp01((pPeel - i * 0.08) / 0.78);
          const eased = easeInOutCubic(localPeel);

          const startX = pdfLeft + pdfW * 0.08;
          const startY = pdfTop + strip.pdfTopFrac * pdfH - 22;
          const endX = dockLeft;
          const endY = sh * strip.dockTopFrac - 46;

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

        // 4. Act 4 Right Synthesis Terminal Slide-In
        const termEl = terminalRef.current;
        if (termEl) {
          const tx = lerp(52, 0, pSynth);
          termEl.style.opacity = pSynth.toFixed(3);
          termEl.style.transform = `translate3d(${tx.toFixed(1)}px, -50%, 0)`;
          termEl.style.pointerEvents = pSynth > 0.5 ? "auto" : "none";
        }

        // 5. Sub-pixel locked SVG Laser Tethers updated directly inside rAF
        const sr = stage.getBoundingClientRect();
        for (let i = 0; i < EXTRACTED_STRIPS.length; i++) {
          const strip = EXTRACTED_STRIPS[i];
          const groupEl = tetherGroupRefs.current[strip.id];
          const portEl = stripPortRefs.current[i];
          const badgeEl = badgeRefs.current[strip.id];

          if (!groupEl || !portEl || !badgeEl || p < 0.72 || pSynth < 0.15) {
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

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      stage.removeEventListener("pointermove", handlePointerMove);
      stage.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, [isDesktop]);

  // Mobile (<768px) lightweight 600-particle 30fps canvas preview driven by 4 interactive tabs
  useEffect(() => {
    if (isDesktop) return;
    const canvas = mobileCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    const width = canvas.clientWidth || 350;
    const height = 240;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let lastTick = 0;
    let time = 0;
    let rafId = 0;
    let isVisible = true;
    let smoothMode = 0;

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(canvas);

    const draw = (now: number) => {
      if (now - lastTick >= 33 && !document.hidden && isVisible) {
        lastTick = now;
        time += 0.03;
        smoothMode += (phaseIdx - smoothMode) * 0.14;
        ctx.clearRect(0, 0, width, height);

        const cx = width * 0.5;
        const cy = height * 0.5;
        const sphereR = 78;
        const cosY = Math.cos(time * 0.5);
        const sinY = Math.sin(time * 0.5);

        const tUnfold = clamp01(smoothMode);

        for (let i = 0; i < MOBILE_PARTICLE_COUNT; i++) {
          const pt = PARTICLES[i * 3];
          const x1 = pt.sx * cosY - pt.sz * sinY;
          const z1 = pt.sx * sinY + pt.sz * cosY;
          const persp = 420 / (420 - z1 * sphereR);
          const spX = cx + x1 * sphereR * persp;
          const spY = cy + pt.sy * sphereR * persp;

          const rectX = cx + pt.ru * (width * 0.72);
          const rectY = cy + pt.rv * (height * 0.74);

          const px = lerp(spX, rectX, tUnfold);
          const py = lerp(spY, rectY, tUnfold);

          const alpha = tUnfold > 0.5 ? 0.28 : 0.35 + (z1 + 1) * 0.25;
          ctx.fillStyle =
            pt.tone === 2
              ? `rgba(229, 184, 105, ${alpha.toFixed(2)})`
              : pt.tone === 1
              ? `rgba(56, 189, 248, ${alpha.toFixed(2)})`
              : `rgba(244, 245, 247, ${(alpha * 0.7).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(px, py, pt.size * 0.85, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
    };
  }, [isDesktop, phaseIdx]);

  return (
    <div className={className}>
      {isDesktop ? (
        <div ref={outerRef} className="relative h-[350vh] w-full">
          <div className="sticky top-0 flex h-screen w-full flex-col justify-between overflow-hidden bg-[#060709]">
            {/* Compact Top HUD Strip */}
            <div className="relative z-30 flex-shrink-0 border-b border-white/[0.08] bg-[#060709]/90 px-6 py-3 backdrop-blur-sm xl:px-10">
              <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] tracking-[0.11em]">
                  {HUD_PHASES.map((label, idx) => {
                    const active = phaseIdx === idx;
                    return (
                      <span
                        key={label}
                        className={`border px-2 py-0.5 transition-colors duration-200 ${
                          active
                            ? idx === 0 || idx === 2
                              ? "border-[#E5B869]/75 bg-[#E5B869]/15 text-[#E5B869]"
                              : "border-[#38BDF8]/75 bg-[#38BDF8]/15 text-[#38BDF8]"
                            : "border-white/[0.08] bg-[#0C0E13]/70 text-[#8A909E]"
                        }`}
                      >
                        {label}
                      </span>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2.5 font-mono text-[10.5px] tabular-nums tracking-[0.08em]">
                  <span className="border border-[#E5B869]/35 bg-[#0C0E13] px-2.5 py-1 text-[#E5B869]">
                    MEMORY: 74.2 MB
                  </span>
                  <span className="border border-[#38BDF8]/35 bg-[#0C0E13] px-2.5 py-1 text-[#38BDF8]">
                    STREAM: {sseRate} t/s
                  </span>
                  <span className="border border-white/[0.1] bg-[#0C0E13] px-2.5 py-1 text-[#F4F5F7]">
                    GROUNDED: {groundedPct}%
                  </span>
                  <span className="border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-2 py-1 text-[#38BDF8]">
                    {String(scrubPct).padStart(3, "0")}%
                  </span>
                </div>
              </div>

              {/* 2px Progress Hairline */}
              <div className="absolute right-0 bottom-0 left-0 h-[2px] bg-white/[0.04]">
                <div
                  ref={progressBarRef}
                  className="h-full origin-left bg-gradient-to-r from-[#E5B869] via-[#38BDF8] to-[#38BDF8]"
                  style={{ transform: "scaleX(0)" }}
                />
              </div>
            </div>

            {/* Central 2.5D + Canvas Interactive Stage */}
            <div
              ref={centralStageRef}
              style={{ perspective: "1400px" }}
              className="relative flex-1 overflow-hidden"
            >
              {/* Full-stage 2,200 particle engine canvas */}
              <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

              {/* Act 2->4 Oversized Obsidian PDF Reader Window */}
              <div
                ref={pdfWindowRef}
                style={{
                  left: "50%",
                  top: "50%",
                  width: "min(630px, 54vw)",
                  height: "min(430px, 74%)",
                  transformStyle: "preserve-3d",
                  transform: "translate3d(-50%, -50%, 0) scale(0.94)",
                  opacity: 0,
                }}
                className="absolute z-10 flex flex-col border border-white/[0.14] bg-[#0C0E13]/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]"
              >
                <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#060709] px-4 py-2 font-mono text-[10px] tracking-[0.12em]">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[#38BDF8]" />
                    <span className="text-[#F4F5F7]">SPEC_2025_ONNX_RAG.PDF</span>
                    <span className="text-[#8A909E]">P. 04-17</span>
                  </div>
                  <span className="text-[#E5B869]">&lt;80 MB RAM</span>
                </div>

                <div className="relative flex-1 overflow-hidden px-6 py-4">
                  <div className="mb-2.5 border-b border-white/[0.08] pb-2">
                    <div className="font-mono text-[9px] tracking-[0.16em] text-[#38BDF8]">
                      ARXIV PREPRINT // SYSTEMS &amp; RETRIEVAL
                    </div>
                    <div className="mt-0.5 font-display text-sm font-semibold tracking-[-0.02em] text-[#F4F5F7]">
                      Sub-80MB Grounded Document Retrieval with Quantized ONNX
                    </div>
                  </div>

                  {/* Strip 01 Bed */}
                  <div className="relative my-2 border border-white/[0.05] bg-[#060709]/65 px-3 py-2">
                    <div className="font-mono text-[9px] tracking-[0.14em] text-[#8A909E]">
                      01 // ABSTRACT
                    </div>
                    <div className="relative mt-1">
                      <div
                        ref={(el) => {
                          highlightBarRefs.current[0] = el;
                        }}
                        className="pointer-events-none absolute inset-y-0 right-0 left-0 origin-left bg-[#E5B869]/20"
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

                  {/* Strip 02 Bed */}
                  <div className="relative my-2 border border-white/[0.05] bg-[#060709]/65 px-3 py-2">
                    <div className="font-mono text-[9px] tracking-[0.14em] text-[#8A909E]">
                      02 // METHODOLOGY &amp; BATCHING
                    </div>
                    <div className="relative mt-1">
                      <div
                        ref={(el) => {
                          highlightBarRefs.current[1] = el;
                        }}
                        className="pointer-events-none absolute inset-y-0 right-0 left-0 origin-left bg-[#E5B869]/20"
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

                  {/* Mini Benchmark Table */}
                  <div className="my-2 border border-white/[0.08] bg-[#060709]">
                    <div className="grid grid-cols-3 border-b border-white/[0.08] px-3 py-1 font-mono text-[9px] text-[#8A909E]">
                      <span>RUNTIME ENGINE</span>
                      <span>COLD RSS</span>
                      <span>QUERY COSINE</span>
                    </div>
                    {BENCHMARK_ROWS.map((row) => (
                      <div
                        key={row.stack}
                        className={`grid grid-cols-3 px-3 py-1 font-mono text-[10px] ${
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
                        className="pointer-events-none absolute inset-y-0 right-0 left-0 origin-left bg-[#E5B869]/20"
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

              {/* Act 3 Autonomous Signal Cyan Reticle */}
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

              {/* Left Grounded Context Dock Header Label */}
              {phaseIdx >= 2 && (
                <div
                  style={{ left: "max(36px, 4.5%)", top: "10%" }}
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
                      <span className="border border-[#E5B869]/60 bg-[#E5B869]/15 px-1.5 py-0.5 font-semibold text-[#E5B869]">
                        {strip.sourceLabel} · {strip.pageLabel}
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

              {/* Act 4 Right Synthesis Terminal */}
              <div
                ref={terminalRef}
                style={{
                  right: "max(36px, 4.5%)",
                  top: "50%",
                  width: "min(460px, 37vw)",
                  opacity: 0,
                }}
                className="absolute z-20 border border-[#38BDF8]/45 bg-[#0C0E13]/95 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-md"
              >
                <div className="mb-3 flex items-center justify-between border-b border-white/[0.08] pb-2.5 font-mono text-[10px] tracking-[0.14em]">
                  <span className="text-[#38BDF8]">SYNTHESIS TERMINAL // GROQ SSE</span>
                  <span className="tabular-nums text-[#E5B869]">{sseRate} t/s SSE</span>
                </div>

                <div className="min-h-[176px]">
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

              {/* Sub-pixel Locked SVG Laser Tethers Overlay */}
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

            {/* Bottom 3 Proof Plates Rail */}
            <div className="relative z-30 flex-shrink-0 border-t border-white/[0.08] bg-[#060709]/95 px-6 py-2.5 xl:px-10">
              <div className="mx-auto grid w-full max-w-7xl grid-cols-3 gap-3">
                {PROOF_PLATES.map((plate) => (
                  <div
                    key={plate.tag}
                    className="flex items-center justify-between gap-3 border border-white/[0.08] bg-[#0C0E13] px-3.5 py-2"
                  >
                    <div>
                      <p className="font-mono text-[9px] tracking-[0.16em] text-[#8A909E]">
                        {plate.tag}
                      </p>
                      <p className="font-sans text-[11px] text-[#8A909E]">{plate.sub}</p>
                    </div>
                    <p
                      className="font-mono text-xs font-semibold whitespace-nowrap tracking-[0.06em]"
                      style={{ color: plate.accent }}
                    >
                      {plate.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Mobile Safari (<768px) Fallback: 600-particle 30fps preview + 4 toggle tabs */
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
          <div className="mb-3">
            <p className="font-mono text-[10px] tracking-[0.18em] text-[#8A909E]">
              SECTION 02 // VECTOR SPHERE &amp; GROUNDED CITATION STITCH
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold tracking-[-0.03em] text-[#F4F5F7]">
              Optical Dust Sphere to 800 t/s Synthesis
            </h2>
          </div>

          <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {MOBILE_TABS.map((label, idx) => (
              <button
                key={label}
                type="button"
                onClick={() => setPhaseIdx(idx)}
                className={`border py-2 font-mono text-[10px] tracking-[0.08em] transition-colors ${
                  phaseIdx === idx
                    ? idx === 0 || idx === 2
                      ? "border-[#E5B869] bg-[#E5B869]/15 text-[#E5B869]"
                      : "border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]"
                    : "border-white/[0.1] bg-[#0C0E13] text-[#8A909E]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="overflow-hidden border border-white/[0.08] bg-[#060709]">
            <canvas ref={mobileCanvasRef} className="h-[240px] w-full" />
          </div>

          <div className="mt-3 space-y-2">
            {phaseIdx >= 1 && (
              <div className="border border-white/[0.1] bg-[#0C0E13] p-3">
                <div className="mb-2 flex items-center justify-between font-mono text-[10px] text-[#8A909E]">
                  <span>SPEC_2025_ONNX_RAG.PDF</span>
                  <span className="text-[#E5B869]">74.2 MB RAM</span>
                </div>
                <div className="space-y-2">
                  {EXTRACTED_STRIPS.map((strip) => (
                    <div
                      key={strip.id}
                      className={`border p-2.5 transition-transform duration-300 ${
                        phaseIdx >= 2
                          ? "translate-x-1 border-[#E5B869]/70 bg-[#060709]"
                          : "border-white/[0.08] bg-[#060709]/70"
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-[10px]">
                        <span className="text-[#E5B869]">
                          {strip.sourceLabel} · {strip.pageLabel}
                        </span>
                        <span className="text-[#38BDF8]">cos:{strip.cosine}</span>
                      </div>
                      <p className="mt-1 font-sans text-xs text-[#F4F5F7]">{strip.sentence}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {phaseIdx === 3 && (
              <div className="border border-[#38BDF8]/50 bg-[#0C0E13] p-3.5">
                <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-[#38BDF8]">
                  <span>SYNTHESIS TERMINAL // GROQ SSE</span>
                  <span className="text-[#E5B869]">800 t/s SSE</span>
                </div>
                <p className="font-sans text-xs leading-relaxed text-[#F4F5F7]">
                  fastembed ONNX holds cold RSS at 74.2 MB{" "}
                  <span className="border border-[#38BDF8] px-1 font-mono text-[10px] text-[#38BDF8]">
                    [1]
                  </span>
                  , rolling 8-chunk batches avoid OOM spikes{" "}
                  <span className="border border-[#38BDF8] px-1 font-mono text-[10px] text-[#38BDF8]">
                    [2]
                  </span>
                  , and NumPy cosine feeds grounded answers over SSE{" "}
                  <span className="border border-[#38BDF8] px-1 font-mono text-[10px] text-[#38BDF8]">
                    [3]
                  </span>
                  .
                </p>
              </div>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2">
            {PROOF_PLATES.map((plate) => (
              <div
                key={plate.tag}
                className="flex items-center justify-between border border-white/[0.08] bg-[#0C0E13] px-3.5 py-2.5"
              >
                <span className="font-mono text-[10px] tracking-[0.12em] text-[#8A909E]">
                  {plate.tag}
                </span>
                <span
                  className="font-mono text-[11px] font-semibold"
                  style={{ color: plate.accent }}
                >
                  {plate.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
