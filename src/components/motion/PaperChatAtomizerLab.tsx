"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { subscribeScroll } from "@/lib/scrollStore";

interface AtomizerParticle {
  // Normalized ink position inside paper frame (-0.5..0.5)
  ou: number;
  ov: number;
  // Target 3D bokeh nebula coordinates across viewport (0..1, depth 0.35..1.65)
  nx: number;
  ny: number;
  nz: number;
  // Curl/orbital noise seed
  seed: number;
  // Swarm assignment: -1 = background nebula, 0..2 = condensed gold excerpt card
  swarmId: number;
  // Local offset inside target swarm card
  su: number;
  sv: number;
  size: number;
  tone: number; // 0 = cool ink, 1 = cyan accent
}

interface ExcerptQuote {
  id: number;
  badge: string;
  page: string;
  cosine: string;
  quote: string;
  anchorYFrac: number;
}

const EXCERPT_QUOTES: ExcerptQuote[] = [
  {
    id: 1,
    badge: "[1]",
    page: "p. 04",
    cosine: "0.94",
    quote: "fastembed ONNX Runtime holds cold RSS at 74.2 MB without PyTorch.",
    anchorYFrac: 0.3,
  },
  {
    id: 2,
    badge: "[2]",
    page: "p. 11",
    cosine: "0.91",
    quote: "Rolling 8-chunk ingestion over 500-word spans eliminates OOM spikes.",
    anchorYFrac: 0.51,
  },
  {
    id: 3,
    badge: "[3]",
    page: "p. 17",
    cosine: "0.87",
    quote: "Normalized NumPy cosine lookup feeds 800 t/s Groq SSE grounding.",
    anchorYFrac: 0.72,
  },
];

const SYNTHESIS_SEGMENTS: ReadonlyArray<{ text: string; cite?: number }> = [
  {
    text: "PaperChat removes 500MB+ PyTorch dependencies by executing quantized bge-small embeddings through fastembed ONNX Runtime",
  },
  { text: "keeping cold RSS near 74.2 MB", cite: 1 },
  {
    text: "Incoming technical PDFs fracture into 500-word sliding windows ingested in rolling 8-chunk batches",
  },
  { text: "with zero OOM spikes", cite: 2 },
  {
    text: "L2-normalized NumPy cosine similarity retrieves exact spans ahead of",
  },
  { text: "an 800 t/s Groq SSE synthesis stream.", cite: 3 },
];

const PARTICLE_COUNT = 2200;

function seededRand(i: number, salt: number) {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

// Deterministic paper ink sampler generating realistic two-column document particle origins
const PARTICLES: AtomizerParticle[] = Array.from({ length: PARTICLE_COUNT }, (_, i) => {
  const zone = seededRand(i, 1);
  let ou = 0;
  let ov = 0;
  let tone = 0;

  if (zone < 0.1) {
    // Title banner & rule lines
    const line = Math.floor(seededRand(i, 2) * 3);
    ou = -0.38 + seededRand(i, 3) * 0.76;
    ov = -0.4 + line * 0.032 + (seededRand(i, 4) - 0.5) * 0.008;
    tone = line === 0 ? 1 : 0;
  } else if (zone < 0.22) {
    // Abstract block
    const line = Math.floor(seededRand(i, 5) * 4);
    ou = -0.36 + seededRand(i, 6) * 0.72;
    ov = -0.26 + line * 0.025 + (seededRand(i, 7) - 0.5) * 0.006;
  } else if (zone < 0.56) {
    // Left text column (11 dense typographic lines)
    const line = Math.floor(seededRand(i, 8) * 11);
    const lenFactor = line === 10 ? 0.6 : 0.92 + seededRand(i, 9) * 0.08;
    ou = -0.38 + seededRand(i, 10) * 0.34 * lenFactor;
    ov = -0.1 + line * 0.044 + (seededRand(i, 11) - 0.5) * 0.007;
  } else if (zone < 0.8) {
    // Right text column lower paragraph + top lines
    const line = Math.floor(seededRand(i, 12) * 7);
    ou = 0.04 + seededRand(i, 13) * 0.34;
    ov = 0.1 + line * 0.042 + (seededRand(i, 14) - 0.5) * 0.007;
  } else if (zone < 0.89) {
    // Equation block in right column
    ou = 0.08 + seededRand(i, 15) * 0.26;
    ov = -0.09 + (seededRand(i, 16) - 0.5) * 0.045;
    tone = 1;
  } else {
    // Figure / benchmark bars in right column top
    const bar = Math.floor(seededRand(i, 17) * 4);
    ou = 0.06 + seededRand(i, 18) * (0.08 + bar * 0.06);
    ov = -0.02 + bar * 0.022 + (seededRand(i, 19) - 0.5) * 0.01;
    tone = bar === 3 ? 1 : 0;
  }

  // First 660 particles belong to 3 golden condensation swarms (220 each)
  const swarmId = i < 660 ? Math.floor(i / 220) : -1;

  // Spread particles across full 3D bokeh nebula space
  const angle = seededRand(i, 21) * Math.PI * 2;
  const rad = Math.pow(seededRand(i, 22), 0.62);
  const nx = Math.max(0.04, Math.min(0.96, 0.5 + Math.cos(angle) * rad * 0.46));
  const ny = Math.max(0.08, Math.min(0.92, 0.5 + Math.sin(angle) * rad * 0.41));
  const nz = 0.38 + seededRand(i, 23) * 1.24;

  // Border/frame clustering for condensed quote cards
  const onEdge = seededRand(i, 24) > 0.35;
  let su = (seededRand(i, 25) - 0.5) * 2;
  let sv = (seededRand(i, 26) - 0.5) * 2;
  if (onEdge) {
    const edgeChoice = Math.floor(seededRand(i, 27) * 4);
    if (edgeChoice === 0) sv = -0.96 + (seededRand(i, 28) - 0.5) * 0.1;
    else if (edgeChoice === 1) sv = 0.96 + (seededRand(i, 28) - 0.5) * 0.1;
    else if (edgeChoice === 2) su = -0.98 + (seededRand(i, 28) - 0.5) * 0.08;
    else su = 0.98 + (seededRand(i, 28) - 0.5) * 0.08;
  }

  return {
    ou,
    ov,
    nx,
    ny,
    nz,
    seed: seededRand(i, 29) * Math.PI * 2,
    swarmId,
    su,
    sv,
    size: 0.9 + seededRand(i, 30) * 1.8,
    tone,
  };
});

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - clamp01(t), 3);
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export default function PaperChatAtomizerLab({
  className = "",
}: {
  className?: string;
}) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mobileCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const chassisRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const proseMaskRef = useRef<HTMLDivElement | null>(null);

  const progressRef = useRef(0);
  const pointerRef = useRef({ x: 0.5, y: 0.5, active: false });
  const hoveredCiteRef = useRef<number | null>(null);

  const [isDesktop, setIsDesktop] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [scrubPct, setScrubPct] = useState(0);
  const [hoveredCite, setHoveredCite] = useState<number | null>(null);
  const [streamedCount, setStreamedCount] = useState(0);
  const [liveTokensSec, setLiveTokensSec] = useState(0);

  hoveredCiteRef.current = hoveredCite;

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px) and (pointer: fine)", () => {
      setIsDesktop(true);
      return () => setIsDesktop(false);
    });
    return () => mm.revert();
  }, []);

  // Flatten synthesis words for progressive Phase 3 reveal
  const allWords = SYNTHESIS_SEGMENTS.flatMap((seg) =>
    seg.text.split(" ").map((word, idx, arr) => ({
      word,
      cite: idx === arr.length - 1 ? seg.cite : undefined,
    }))
  );

  // Desktop scroll subscription -> ref + discrete state buckets
  useEffect(() => {
    if (!isDesktop) return;
    let prevPhase = -1;
    let prevPct = -1;
    let prevWordCount = -1;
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

      const synthT = clamp01((raw - 0.68) / 0.24);
      const wc = Math.round(synthT * allWords.length);
      if (wc !== prevWordCount) {
        prevWordCount = wc;
        setStreamedCount(wc);
      }

      const rate = synthT > 0.02 ? Math.round(lerp(620, 804, easeOutCubic(synthT))) : 0;
      if (rate !== prevRate) {
        prevRate = rate;
        setLiveTokensSec(rate);
      }
    });

    return unsub;
  }, [isDesktop, allWords.length]);

  // Desktop 60fps 2,200-particle engine + DOM focus reveals
  useEffect(() => {
    if (!isDesktop) return;
    const canvas = canvasRef.current;
    const outer = outerRef.current;
    const stage = stageRef.current;
    if (!canvas || !outer || !stage) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = stage.clientWidth;
    let height = stage.clientHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = stage.clientWidth;
      height = stage.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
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

    // Pre-compute condensed card targets (matching DOM card geometry)
    const getCardLeftWidth = (w: number) => Math.min(390, Math.max(290, w * 0.31));

    const render = () => {
      if (!document.hidden && isVisible && width > 0 && height > 0) {
        time += 0.016;
        smoothP += (progressRef.current - smoothP) * 0.14;
        const p = smoothP;

        const pScan = clamp01(p / 0.35); // 0..1 across Phase 1
        const pShock = clamp01((p - 0.35) / 0.14); // expanding query shockwave ring
        const pCondense = clamp01((p - 0.38) / 0.14); // 0..1 particles lock to 3 gold clusters
        const pSynth = clamp01((p - 0.68) / 0.24); // 0..1 optical splines + answer stream

        const paperCx = width * 0.5;
        const paperCy = height * 0.52;
        const paperW = Math.min(340, width * 0.29);
        const paperH = Math.min(430, height * 0.58);

        // Laser scans from top (-0.52) to bottom (+0.55) during Phase 1
        const laserV = pScan < 0.99 ? lerp(-0.52, 0.56, pScan) : 0.62;
        const laserScreenY = paperCy + laserV * paperH;

        ctx.clearRect(0, 0, width, height);

        // Subtle volumetric center backdrop glow
        const bgAura = ctx.createRadialGradient(
          paperCx,
          paperCy,
          20,
          paperCx,
          paperCy,
          width * 0.45
        );
        bgAura.addColorStop(0, "rgba(56, 189, 248, 0.07)");
        bgAura.addColorStop(0.55, "rgba(229, 184, 105, 0.025)");
        bgAura.addColorStop(1, "rgba(6, 7, 9, 0)");
        ctx.fillStyle = bgAura;
        ctx.fillRect(0, 0, width, height);

        // Draw un-atomized miniature obsidian research paper clipped below laser line
        const paperVisible = p < 0.38 && laserV < 0.55;
        if (paperVisible) {
          const fadeOut = p > 0.33 ? 1 - clamp01((p - 0.33) / 0.05) : 1;
          ctx.save();
          ctx.globalAlpha = fadeOut;

          // Clip strictly below laser line
          ctx.beginPath();
          ctx.rect(0, Math.max(0, laserScreenY), width, height);
          ctx.clip();

          // Slightly tilted obsidian sheet
          ctx.translate(paperCx, paperCy);
          ctx.transform(1, -0.018, 0.024, 1, 0, 0);

          const hw = paperW * 0.5;
          const hh = paperH * 0.5;

          ctx.fillStyle = "rgba(12, 14, 19, 0.95)";
          ctx.fillRect(-hw, -hh, paperW, paperH);
          ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
          ctx.lineWidth = 1;
          ctx.strokeRect(-hw, -hh, paperW, paperH);

          // Top specular edge
          ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
          ctx.beginPath();
          ctx.moveTo(-hw, -hh);
          ctx.lineTo(hw, -hh);
          ctx.stroke();

          // Realistic paper header, columns, equation box, mini benchmark graphic
          ctx.fillStyle = "rgba(56, 189, 248, 0.9)";
          ctx.font = '600 9px "Geist Mono", ui-monospace, monospace';
          ctx.fillText("SPEC_2025 // LIGHTWEIGHT ONNX RAG", -hw + 20, -hh + 26);

          ctx.fillStyle = "#F4F5F7";
          ctx.fillRect(-hw + 20, -hh + 36, paperW * 0.68, 4);
          ctx.fillStyle = "rgba(244, 245, 247, 0.45)";
          ctx.fillRect(-hw + 20, -hh + 46, paperW * 0.52, 2.5);

          // Abstract lines
          ctx.fillStyle = "rgba(138, 144, 158, 0.38)";
          for (let l = 0; l < 4; l++) {
            ctx.fillRect(-hw + 20, -hh + 68 + l * 10, paperW - 40 - (l === 3 ? 45 : 0), 2);
          }

          // Divider hairline
          ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
          ctx.fillRect(-hw + 20, -hh + 114, paperW - 40, 1);

          // Left typographic column lines
          for (let l = 0; l < 11; l++) {
            ctx.fillStyle =
              l === 3 || l === 7 ? "rgba(229, 184, 105, 0.58)" : "rgba(244, 245, 247, 0.32)";
            ctx.fillRect(
              -hw + 20,
              -hh + 130 + l * 17,
              paperW * 0.38 - (l === 10 ? 32 : 0),
              2.2
            );
          }

          // Right column equation block
          const eqX = 12;
          const eqY = -hh + 130;
          ctx.fillStyle = "rgba(6, 7, 9, 0.9)";
          ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
          ctx.fillRect(eqX, eqY, paperW * 0.38, 36);
          ctx.strokeRect(eqX, eqY, paperW * 0.38, 36);
          ctx.fillStyle = "#38BDF8";
          ctx.font = '500 9px "Geist Mono", ui-monospace, monospace';
          ctx.fillText("cos(q,d) = q·d / |q||d|", eqX + 8, eqY + 21);

          // Right column figure box
          const figY = -hh + 180;
          ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
          ctx.strokeRect(eqX, figY, paperW * 0.38, 62);
          for (let b = 0; b < 4; b++) {
            ctx.fillStyle = b === 3 ? "rgba(229, 184, 105, 0.85)" : "rgba(56, 189, 248, 0.45)";
            ctx.fillRect(eqX + 10, figY + 12 + b * 11, 22 + b * 20, 5);
          }

          // Right lower paragraph lines
          for (let l = 0; l < 7; l++) {
            ctx.fillStyle = l === 4 ? "rgba(229, 184, 105, 0.58)" : "rgba(244, 245, 247, 0.32)";
            ctx.fillRect(eqX, -hh + 258 + l * 16, paperW * 0.38 - (l === 6 ? 24 : 0), 2.2);
          }

          ctx.restore();
        }

        // Render Signal Cyan optical scanning laser across Phase 1
        if (pScan > 0.005 && pScan < 0.995 && p < 0.37) {
          const beamHalf = paperW * 0.62;
          const glowH = 26;
          const laserGrad = ctx.createLinearGradient(
            0,
            laserScreenY - glowH,
            0,
            laserScreenY + glowH
          );
          laserGrad.addColorStop(0, "rgba(56, 189, 248, 0)");
          laserGrad.addColorStop(0.5, "rgba(56, 189, 248, 0.34)");
          laserGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
          ctx.fillStyle = laserGrad;
          ctx.fillRect(paperCx - beamHalf, laserScreenY - glowH, beamHalf * 2, glowH * 2);

          ctx.strokeStyle = "#38BDF8";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(paperCx - beamHalf, laserScreenY);
          ctx.lineTo(paperCx + beamHalf, laserScreenY);
          ctx.stroke();

          ctx.strokeStyle = "#F4F5F7";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(paperCx - beamHalf * 0.72, laserScreenY);
          ctx.lineTo(paperCx + beamHalf * 0.72, laserScreenY);
          ctx.stroke();
        }

        // Phase 2 Expanding Radial Query Shockwave Ring
        const queryOriginX = width * 0.5;
        const queryOriginY = height * 0.5;
        if (pShock > 0.01 && pShock < 0.99) {
          const ringR = lerp(18, Math.max(width, height) * 0.56, easeOutCubic(pShock));
          const ringAlpha = (1 - pShock) * 0.85;
          ctx.beginPath();
          ctx.arc(queryOriginX, queryOriginY, ringR, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(56, 189, 248, ${ringAlpha.toFixed(3)})`;
          ctx.lineWidth = 2.2;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(queryOriginX, queryOriginY, ringR * 0.94, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(229, 184, 105, ${(ringAlpha * 0.45).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        // Pointer physics center in pixels
        const ptrX = pointerRef.current.x * width;
        const ptrY = pointerRef.current.y * height;
        const leftCardX = Math.max(36, width * 0.055);
        const leftCardW = getCardLeftWidth(width);

        // Render all 2,200 micro-particles
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const pt = PARTICLES[i];

          // How long has the laser passed this particle's original row?
          const passDelta = laserV - pt.ov;
          if (passDelta <= 0 && p < 0.35) {
            continue; // Still un-atomized crisp paper ink
          }

          const localAtomize =
            p >= 0.35 ? 1 : easeOutCubic(clamp01(passDelta / 0.24));

          const ox = paperCx + pt.ou * paperW;
          const oy = paperCy + pt.ov * paperH;

          // Curl-like float in 3D nebula
          const driftX = Math.sin(time * 0.75 + pt.seed) * 16 * pt.nz;
          const driftY = Math.cos(time * 0.62 + pt.seed * 1.3) * 14 * pt.nz;
          const nebX = pt.nx * width + driftX;
          const nebY = pt.ny * height + driftY;

          let px = lerp(ox, nebX, localAtomize);
          let py = lerp(oy, nebY, localAtomize);

          // Apply query shockwave displacement bump as ring passes particle
          if (pShock > 0.01 && pShock < 0.98) {
            const dx = px - queryOriginX;
            const dy = py - queryOriginY;
            const dist = Math.max(1, Math.hypot(dx, dy));
            const ringR = lerp(18, Math.max(width, height) * 0.56, easeOutCubic(pShock));
            const band = Math.exp(-Math.pow((dist - ringR) / 56, 2));
            const push = band * 32 * (1 - pShock * 0.5);
            px += (dx / dist) * push;
            py += (dy / dist) * push;
          }

          // Swarm condensation into the 3 gold excerpt coordinates
          const isSwarm = pt.swarmId >= 0;
          const cardCollapse = isSwarm ? easeOutCubic(pCondense) : 0;
          if (isSwarm && cardCollapse > 0.005) {
            const quote = EXCERPT_QUOTES[pt.swarmId];
            const cardCenterX = leftCardX + leftCardW * 0.5;
            const cardCenterY = height * quote.anchorYFrac;
            const tx = cardCenterX + pt.su * (leftCardW * 0.49);
            const ty = cardCenterY + pt.sv * 43;

            // Subtle swirl spiral on collapse
            const swirl = (1 - cardCollapse) * 34;
            px = lerp(px, tx + Math.cos(pt.seed + time * 2) * swirl, cardCollapse);
            py = lerp(py, ty + Math.sin(pt.seed + time * 2) * swirl, cardCollapse);
          }

          // Interactive cursor bokeh repulsion / sharpening probe
          let hoverSharpen = 0;
          if (pointerRef.current.active) {
            const mdx = px - ptrX;
            const mdy = py - ptrY;
            const md = Math.hypot(mdx, mdy);
            if (md < 140 && md > 1) {
              const factor = 1 - md / 140;
              hoverSharpen = factor;
              px += (mdx / md) * factor * 18;
              py += (mdy / md) * factor * 18;
            }
          }

          // Particle radius & color transitions
          const r = pt.size * (0.65 + pt.nz * 0.35 + hoverSharpen * 0.45);
          const freshIgnite = clamp01(1 - Math.abs(passDelta) / 0.08) * (p < 0.36 ? 1 : 0);

          if (isSwarm && pCondense > 0.08) {
            // Gold swarm fades gently once glass cards settle cleanly in Phase 3
            const hoverDim =
              hoveredCiteRef.current !== null && hoveredCiteRef.current !== pt.swarmId + 1
                ? 0.28
                : 1;
            const alpha = clamp01(0.28 + cardCollapse * 0.6) * hoverDim * (1 - pSynth * 0.45);
            ctx.fillStyle = `rgba(229, 184, 105, ${alpha.toFixed(3)})`;
          } else if (freshIgnite > 0.2 || pt.tone === 1) {
            const alpha = Math.min(0.95, 0.25 + freshIgnite * 0.7 + hoverSharpen * 0.35);
            ctx.fillStyle = `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
          } else {
            const bgDim = 1 - clamp01(pSynth) * 0.45;
            const alpha = (0.14 + 0.16 * (1 - Math.abs(pt.nz - 1)) + hoverSharpen * 0.3) * bgDim;
            ctx.fillStyle = `rgba(244, 245, 247, ${alpha.toFixed(3)})`;
          }

          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Phase 3: Optical Light Packet Splines linking the 3 Gold Excerpt Cards -> Right Answer Chassis
        if (pSynth > 0.02) {
          const rightBoxX = width - Math.max(40, width * 0.055) - Math.min(460, width * 0.37);
          const chassisY = height * 0.5;
          const activeHover = hoveredCiteRef.current;

          EXCERPT_QUOTES.forEach((quote, idx) => {
            const startX = leftCardX + leftCardW + 4;
            const startY = height * quote.anchorYFrac;
            const endX = rightBoxX - 4;
            const endY = chassisY - 58 + idx * 58;
            const ctrlX1 = lerp(startX, endX, 0.42);
            const ctrlX2 = lerp(startX, endX, 0.58);

            const isHighlighted = activeHover === null || activeHover === quote.id;
            const splineAlpha = pSynth * (isHighlighted ? 0.85 : 0.16);

            ctx.save();
            // Soft outer optical bloom
            ctx.beginPath();
            ctx.moveTo(startX, startY);
            ctx.bezierCurveTo(ctrlX1, startY, ctrlX2, endY, endX, endY);
            ctx.strokeStyle = `rgba(56, 189, 248, ${(splineAlpha * 0.22).toFixed(3)})`;
            ctx.lineWidth = activeHover === quote.id ? 6 : 3.5;
            ctx.stroke();

            // Crisp optical core filament
            ctx.beginPath();
            ctx.moveTo(startX, startY);
            ctx.bezierCurveTo(ctrlX1, startY, ctrlX2, endY, endX, endY);
            ctx.strokeStyle =
              activeHover === quote.id
                ? `rgba(229, 184, 105, ${splineAlpha.toFixed(3)})`
                : `rgba(56, 189, 248, ${splineAlpha.toFixed(3)})`;
            ctx.lineWidth = activeHover === quote.id ? 2 : 1.25;
            ctx.stroke();

            // Two high-speed travelling light packets along each cubic Bezier
            if (isHighlighted && pSynth > 0.12) {
              for (let pkt = 0; pkt < 2; pkt++) {
                const t = (time * 0.95 + idx * 0.29 + pkt * 0.5) % 1;
                const inv = 1 - t;
                const px =
                  inv * inv * inv * startX +
                  3 * inv * inv * t * ctrlX1 +
                  3 * inv * t * t * ctrlX2 +
                  t * t * t * endX;
                const py =
                  inv * inv * inv * startY +
                  3 * inv * inv * t * startY +
                  3 * inv * t * t * endY +
                  t * t * t * endY;

                ctx.beginPath();
                ctx.arc(px, py, activeHover === quote.id ? 3.5 : 2.6, 0, Math.PI * 2);
                ctx.fillStyle = pkt === 0 ? "#E5B869" : "#38BDF8";
                ctx.fill();
              }
            }

            // Terminal anchor nodes
            ctx.beginPath();
            ctx.arc(startX, startY, 3, 0, Math.PI * 2);
            ctx.fillStyle = "#E5B869";
            ctx.fill();

            ctx.beginPath();
            ctx.arc(endX, endY, 3, 0, Math.PI * 2);
            ctx.fillStyle = "#38BDF8";
            ctx.fill();
            ctx.restore();
          });
        }

        // Subtle pointer bokeh probe ring on desktop
        if (pointerRef.current.active) {
          ctx.beginPath();
          ctx.arc(ptrX, ptrY, 26, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        // Update DOM overlay optical focus transforms smoothly without React renders
        EXCERPT_QUOTES.forEach((quote, idx) => {
          const cardEl = cardRefs.current[idx];
          if (!cardEl) return;
          const reveal = easeOutCubic(clamp01((p - (0.41 + idx * 0.025)) / 0.075));
          const blurPx = (1 - reveal) * 12;
          const scale = 0.92 + reveal * 0.08;
          const ty = (1 - reveal) * 14;
          const hoverOpacity =
            hoveredCiteRef.current !== null && hoveredCiteRef.current !== quote.id ? 0.35 : 1;

          cardEl.style.opacity = (reveal * hoverOpacity).toFixed(3);
          cardEl.style.transform = `translate3d(0, calc(-50% + ${ty.toFixed(1)}px), 0) scale(${scale.toFixed(3)})`;
          cardEl.style.filter = blurPx > 0.25 ? `blur(${blurPx.toFixed(1)}px)` : "none";
          cardEl.style.willChange = reveal > 0.01 && reveal < 0.99 ? "transform, filter, opacity" : "auto";
          cardEl.style.pointerEvents = reveal > 0.6 ? "auto" : "none";
        });

        const chassisEl = chassisRef.current;
        if (chassisEl) {
          const reveal = easeOutCubic(clamp01((p - 0.67) / 0.14));
          const blurPx = (1 - reveal) * 12;
          const scale = 0.94 + reveal * 0.06;
          chassisEl.style.opacity = reveal.toFixed(3);
          chassisEl.style.transform = `translate3d(0, -50%, 0) scale(${scale.toFixed(3)})`;
          chassisEl.style.filter = blurPx > 0.25 ? `blur(${blurPx.toFixed(1)}px)` : "none";
          chassisEl.style.willChange = reveal > 0.01 && reveal < 0.99 ? "transform, filter, opacity" : "auto";
          chassisEl.style.pointerEvents = reveal > 0.55 ? "auto" : "none";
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

  // Mobile (<768px) 800-particle 30fps canvas stage switcher
  useEffect(() => {
    if (isDesktop) return;
    const canvas = mobileCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    const width = canvas.clientWidth || 350;
    const height = 280;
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

    const mobileCount = 800;

    const draw = (now: number) => {
      if (now - lastTick >= 33 && !document.hidden && isVisible) {
        lastTick = now;
        time += 0.032;
        smoothMode += (phaseIdx - smoothMode) * 0.14;

        ctx.clearRect(0, 0, width, height);

        const paperCx = width * 0.5;
        const paperCy = height * 0.5;
        const laserY = 40 + ((Math.sin(time * 1.4) * 0.5 + 0.5) * (height - 80));

        if (phaseIdx === 0) {
          ctx.strokeStyle = "rgba(56,189,248,0.85)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(width * 0.16, laserY);
          ctx.lineTo(width * 0.84, laserY);
          ctx.stroke();
        }

        for (let i = 0; i < mobileCount; i++) {
          const pt = PARTICLES[i * 2];
          const ox = paperCx + pt.ou * (width * 0.55);
          const oy = paperCy + pt.ov * (height * 0.72);
          const nebX = pt.nx * width + Math.sin(time + pt.seed) * 10;
          const nebY = pt.ny * height + Math.cos(time + pt.seed) * 10;

          let px = lerp(ox, nebX, clamp01(smoothMode + 0.35));
          let py = lerp(oy, nebY, clamp01(smoothMode + 0.35));

          if (pt.swarmId >= 0 && smoothMode > 0.5) {
            const cond = clamp01(smoothMode - 0.5);
            const tx = width * (0.24 + pt.swarmId * 0.26) + pt.su * 36;
            const ty = height * 0.5 + pt.sv * 24;
            px = lerp(px, tx, cond);
            py = lerp(py, ty, cond);
            ctx.fillStyle = `rgba(229,184,105,${(0.4 + cond * 0.5).toFixed(2)})`;
          } else {
            ctx.fillStyle =
              pt.tone === 1 ? "rgba(56,189,248,0.5)" : "rgba(244,245,247,0.22)";
          }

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
        <div ref={outerRef} className="relative h-[280vh] w-full">
          <div
            ref={stageRef}
            className="sticky top-0 h-screen w-full overflow-hidden bg-[#060709]"
          >
            {/* Full-bleed 2,200 particle 2D canvas */}
            <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

            {/* Subtle Edge HUD Header */}
            <div className="pointer-events-none relative z-20 mx-auto flex w-full max-w-7xl items-center justify-between border-b border-white/[0.08] px-8 py-4">
              <div className="flex items-center gap-4">
                <span className="font-mono text-[10px] tracking-[0.2em] text-[#38BDF8]">
                  OPTION A // OPTICAL PDF ATOMIZER
                </span>
                <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.12em]">
                  {["01 SCAN", "02 CONDENSE", "03 SYNTHESIZE"].map((label, idx) => (
                    <span
                      key={label}
                      className={`border px-2 py-0.5 transition-colors duration-200 ${
                        phaseIdx === idx
                          ? "border-[#E5B869]/70 bg-[#E5B869]/15 text-[#E5B869]"
                          : "border-white/[0.08] bg-[#0C0E13]/70 text-[#8A909E]"
                      }`}
                    >
                      {label}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
                <span className="border border-white/[0.1] bg-[#0C0E13]/90 px-2.5 py-1 text-[#8A909E]">
                  PARTICLES: 2,200
                </span>
                <span className="border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-2.5 py-1 text-[#38BDF8]">
                  SCRUB: {String(scrubPct).padStart(3, "0")}%
                </span>
              </div>
            </div>

            {/* 3 Left-Side Condensed Glass Excerpt Cards (Anchor AI Optical Focus) */}
            {EXCERPT_QUOTES.map((quote, idx) => {
              const isHighlighted = hoveredCite === quote.id;
              return (
                <div
                  key={quote.id}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  onMouseEnter={() => setHoveredCite(quote.id)}
                  onMouseLeave={() => setHoveredCite(null)}
                  style={{
                    left: "max(36px, 5.5%)",
                    top: `${quote.anchorYFrac * 100}%`,
                    width: "clamp(290px, 31vw, 390px)",
                    opacity: 0,
                  }}
                  className={`absolute z-20 cursor-pointer border bg-[#0C0E13]/90 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-md transition-colors duration-200 ${
                    isHighlighted
                      ? "border-[#E5B869] shadow-[0_0_24px_rgba(229,184,105,0.2)]"
                      : "border-[#E5B869]/45 hover:border-[#E5B869]"
                  }`}
                >
                  <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] tracking-[0.12em]">
                    <span className="flex items-center gap-2">
                      <span className="border border-[#E5B869]/60 bg-[#E5B869]/15 px-1.5 py-0.5 font-semibold text-[#E5B869]">
                        {quote.badge}
                      </span>
                      <span className="text-[#8A909E]">{quote.page}</span>
                    </span>
                    <span className="tabular-nums text-[#38BDF8]">cos: {quote.cosine}</span>
                  </div>
                  <p className="font-sans text-xs leading-relaxed text-[#F4F5F7]">
                    &ldquo;{quote.quote}&rdquo;
                  </p>
                </div>
              );
            })}

            {/* Right-Side Grounded Answer Synthesis Chassis */}
            <div
              ref={chassisRef}
              style={{
                right: "max(40px, 5.5%)",
                top: "50%",
                width: "clamp(360px, 37vw, 460px)",
                opacity: 0,
              }}
              className="absolute z-20 border border-[#38BDF8]/40 bg-[#0C0E13]/90 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-md"
            >
              <div className="mb-3 flex items-center justify-between border-b border-white/[0.08] pb-2.5 font-mono text-[10px] tracking-[0.14em]">
                <span className="text-[#38BDF8]">GROUNDED SYNTHESIS // SSE STREAM</span>
                <span className="text-[#E5B869]">0 HALLUCINATIONS</span>
              </div>

              <div ref={proseMaskRef} className="min-h-[168px]">
                <p className="font-sans text-[14.5px] leading-[1.7] text-[#F4F5F7]">
                  {allWords.slice(0, streamedCount).map((w, idx) => (
                    <span key={idx}>
                      {w.word}{" "}
                      {w.cite !== undefined && (
                        <button
                          type="button"
                          onMouseEnter={() => setHoveredCite(w.cite ?? null)}
                          onMouseLeave={() => setHoveredCite(null)}
                          className={`mx-0.5 inline-flex items-center border px-1.5 py-0.5 align-middle font-mono text-[10px] font-semibold transition-colors ${
                            hoveredCite === w.cite
                              ? "border-[#E5B869] bg-[#E5B869]/20 text-[#E5B869]"
                              : "border-[#38BDF8]/60 bg-[#38BDF8]/15 text-[#38BDF8]"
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

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3 font-mono text-[10px] tabular-nums tracking-[0.08em]">
                <span className="text-[#E5B869]">74.2 MB RAM</span>
                <span className="text-[#38BDF8]">{liveTokensSec} t/s SSE</span>
                <span className="text-[#8A909E]">0 HALLUCINATIONS</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Mobile <768px Fallback */
        <div className="mx-auto max-w-xl px-4 py-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] tracking-[0.16em] text-[#38BDF8]">
              OPTION A // OPTICAL PDF ATOMIZER
            </span>
            <span className="font-mono text-[10px] tabular-nums text-[#E5B869]">
              74.2 MB · 800 t/s
            </span>
          </div>

          <div className="mb-3 grid grid-cols-3 gap-2">
            {["01 Atomize", "02 Condense", "03 Cite"].map((label, idx) => (
              <button
                key={label}
                type="button"
                onClick={() => setPhaseIdx(idx)}
                className={`border py-2 font-mono text-[10px] tracking-[0.08em] transition-colors ${
                  phaseIdx === idx
                    ? "border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]"
                    : "border-white/[0.1] bg-[#0C0E13] text-[#8A909E]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="overflow-hidden border border-white/[0.08] bg-[#060709]">
            <canvas ref={mobileCanvasRef} className="h-[280px] w-full" />
          </div>

          <div className="mt-3 space-y-2">
            {EXCERPT_QUOTES.map((q) => (
              <div
                key={q.id}
                className="border border-white/[0.08] bg-[#0C0E13] px-3.5 py-2.5"
              >
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className="text-[#E5B869]">
                    {q.badge} {q.page}
                  </span>
                  <span className="text-[#38BDF8]">cos: {q.cosine}</span>
                </div>
                <p className="mt-1 font-sans text-xs text-[#F4F5F7]">
                  &ldquo;{q.quote}&rdquo;
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
