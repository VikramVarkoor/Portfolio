"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export interface SynapseExplodedStackProps {
  className?: string;
}

interface StackLayerSpec {
  id: string;
  indexLabel: string;
  title: string;
  subsystem: string;
  accent: "cyan" | "gold";
  accentHex: string;
  side: "left" | "right";
  threshold: number;
  metricPrimary: string;
  metricSecondary: string;
  detail: string;
  pipelineSummary: string;
  assembledZ: number;
  explodedZ: number;
}

const STACK_LAYERS: StackLayerSpec[] = [
  {
    id: "layer-01",
    indexLabel: "LAYER 01",
    title: "MRI ROI INPUT",
    subsystem: "3D VOLUMETRIC ROI · PRE-PROCESSED T1",
    accent: "cyan",
    accentHex: "#38BDF8",
    side: "left",
    threshold: 0.2,
    metricPrimary: "3D VOLUMETRIC ROI",
    metricSecondary: "PRE-PROCESSED T1",
    detail: "Skull-stripped T1 axial volume cropped to bilateral hippocampal bounding coordinates.",
    pipelineSummary: "INPUT_BUS // T1-WEIGHTED VOXEL CROP -> BILATERAL HIPPOCAMPUS ROI",
    assembledZ: 12,
    explodedZ: 165,
  },
  {
    id: "layer-02",
    indexLabel: "LAYER 02",
    title: "PL 3D GLCM ACCELERATOR",
    subsystem: "ARTIX-7 PL · PARALLEL TEXTURE KERNEL",
    accent: "gold",
    accentHex: "#E5B869",
    side: "right",
    threshold: 0.42,
    metricPrimary: "1.32s @ 100MHz",
    metricSecondary: "ARTIX-7 PL",
    detail: "Deterministic FPGA co-occurrence fabric computing multi-offset Haralick descriptors.",
    pipelineSummary: "PL_CORE // 4-OFFSET PARALLEL 3D GLCM FABRIC · 100MHz CLOCK TREE",
    assembledZ: 4,
    explodedZ: 55,
  },
  {
    id: "layer-03",
    indexLabel: "LAYER 03",
    title: "AXI4-STREAM DMA ENGINE",
    subsystem: "ZERO-COPY DMA · HP0 BURST FABRIC",
    accent: "gold",
    accentHex: "#E5B869",
    side: "left",
    threshold: 0.64,
    metricPrimary: "13% LUT · 22% DSP",
    metricSecondary: "ZERO-COPY DMA",
    detail: "64-bit scatter-gather FIFO lanes streaming quantized feature vectors from PL to DDR.",
    pipelineSummary: "DMA_CH0 // 64-BIT AXI4-STREAM FIFO -> ZERO-COPY HP0 BURST TRANSFER",
    assembledZ: -4,
    explodedZ: -55,
  },
  {
    id: "layer-04",
    indexLabel: "LAYER 04",
    title: "ARM PS ML CASCADE",
    subsystem: "ARM CORTEX-A9 PS · INFERENCE HEAD",
    accent: "cyan",
    accentHex: "#38BDF8",
    side: "right",
    threshold: 0.85,
    metricPrimary: "AUC 0.903",
    metricSecondary: "ARM CORTEX-A9 PS",
    detail: "On-chip Cortex-A9 ensemble classifier emitting calibrated screening probabilities.",
    pipelineSummary: "PS_CORTEX // DUAL-CORE ARM A9 · RADIOMIC DECISION CASCADE (AUC 0.903)",
    assembledZ: -12,
    explodedZ: -165,
  },
];

function LayerSchematicSvg({
  layerIndex,
  pulseActive = false,
}: {
  layerIndex: number;
  pulseActive?: boolean;
}): ReactNode {
  if (layerIndex === 0) {
    // Layer 01: Axial brain slice wireframe + hippocampus ROI bounding box + voxel grid ticks
    return (
      <svg viewBox="0 0 220 220" className="h-full w-full" fill="none">
        {/* Voxel grid ticks */}
        <g stroke="rgba(56,189,248,0.18)" strokeWidth="0.75">
          {[36, 72, 110, 148, 184].map((pos) => (
            <g key={pos}>
              <line x1={pos} y1="16" x2={pos} y2="24" />
              <line x1={pos} y1="196" x2={pos} y2="204" />
              <line x1="16" y1={pos} x2="24" y2={pos} />
              <line x1="196" y1={pos} x2="204" y2={pos} />
            </g>
          ))}
        </g>
        {/* Outer cranial contour */}
        <path
          d="M110 30C148 30 176 58 179 102C182 146 156 188 110 190C64 192 38 146 41 102C44 58 72 30 110 30Z"
          stroke="rgba(244,245,247,0.38)"
          strokeWidth="1.2"
        />
        {/* Cortical folds & midline */}
        <path
          d="M110 38V182M110 66C92 64 74 74 66 94C58 114 66 144 86 158M110 66C128 64 146 74 154 94C162 114 154 144 134 158"
          stroke="rgba(56,189,248,0.45)"
          strokeWidth="1"
          strokeDasharray="3 3"
        />
        {/* Highlighted Hippocampus ROI Bounding Box */}
        <rect
          x="68"
          y="96"
          width="84"
          height="42"
          rx="3"
          fill="rgba(56,189,248,0.12)"
          stroke="#38BDF8"
          strokeWidth="1.4"
        />
        <ellipse cx="90" cy="117" rx="14" ry="8" stroke="#38BDF8" strokeWidth="1.2" />
        <ellipse cx="130" cy="117" rx="14" ry="8" stroke="#38BDF8" strokeWidth="1.2" />
        <text
          x="74"
          y="91"
          fill="#38BDF8"
          fontSize="7.5"
          fontFamily="var(--font-geist-mono), monospace"
          letterSpacing="1"
        >
          ROI // 64x64x64
        </text>
      </svg>
    );
  }

  if (layerIndex === 1) {
    // Layer 02: FPGA silicon die layout + logic cells + clock-tree traces with pulse
    return (
      <svg viewBox="0 0 220 220" className="h-full w-full" fill="none">
        {/* Die perimeter */}
        <rect
          x="28"
          y="28"
          width="164"
          height="164"
          rx="6"
          stroke="rgba(229,184,105,0.45)"
          strokeWidth="1.2"
        />
        {/* Logic cell blocks (4x4 array) */}
        {[44, 78, 114, 148].map((x) =>
          [44, 78, 114, 148].map((y) => (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width="26"
              height="26"
              rx="2"
              fill="rgba(229,184,105,0.08)"
              stroke="rgba(229,184,105,0.36)"
              strokeWidth="0.9"
            />
          ))
        )}
        {/* H-tree Gold Clock Distribution */}
        <path
          d="M110 28V192M28 110H192M57 57V163M163 57V163M57 110H163"
          stroke="#E5B869"
          strokeWidth="1.2"
          strokeOpacity="0.55"
        />
        {/* Animated clock pulse along bus (CSS stroke-dashoffset) */}
        <path
          d="M28 110H192M110 28V192"
          stroke="#E5B869"
          strokeWidth="2.2"
          strokeDasharray="16 56"
          strokeLinecap="round"
          style={{
            animation: "synapse-clock-pulse 2.2s linear infinite",
            animationPlayState: pulseActive ? "running" : "paused",
            opacity: pulseActive ? 1 : 0,
            transition: "opacity 250ms ease",
          }}
        />
        {/* Center PLL node */}
        <circle cx="110" cy="110" r="9" fill="#060709" stroke="#E5B869" strokeWidth="1.6" />
        <circle cx="110" cy="110" r="3" fill="#E5B869" />
      </svg>
    );
  }

  if (layerIndex === 2) {
    // Layer 03: AXI4-Stream parallel data-bus lanes, FIFO buffer blocks, directional burst arrows
    return (
      <svg viewBox="0 0 220 220" className="h-full w-full" fill="none">
        {/* FIFO Buffer Blocks */}
        {[46, 86, 126, 166].map((y, idx) => (
          <g key={y}>
            <rect
              x="28"
              y={y - 10}
              width="42"
              height="20"
              rx="2"
              fill="rgba(229,184,105,0.12)"
              stroke="#E5B869"
              strokeWidth="1"
            />
            <rect
              x="150"
              y={y - 10}
              width="42"
              height="20"
              rx="2"
              fill="rgba(229,184,105,0.12)"
              stroke="#E5B869"
              strokeWidth="1"
            />
            {/* Parallel bus lane */}
            <line
              x1="70"
              y1={y}
              x2="146"
              y2={y}
              stroke="rgba(229,184,105,0.5)"
              strokeWidth="1.2"
            />
            <line
              x1="70"
              y1={y}
              x2="146"
              y2={y}
              stroke="#E5B869"
              strokeWidth="2"
              strokeDasharray="10 24"
              style={{
                animation: `synapse-dma-pulse ${1.3 + idx * 0.2}s linear infinite`,
                animationPlayState: pulseActive ? "running" : "paused",
                opacity: pulseActive ? 1 : 0,
                transition: "opacity 250ms ease",
              }}
            />
            {/* Burst arrow */}
            <path d={`M142 ${y - 4}L149 ${y}L142 ${y + 4}`} stroke="#E5B869" strokeWidth="1.3" />
          </g>
        ))}
        <text
          x="33"
          y="24"
          fill="#E5B869"
          fontSize="7.5"
          fontFamily="var(--font-geist-mono), monospace"
          letterSpacing="1"
        >
          FIFO_IN
        </text>
        <text
          x="151"
          y="24"
          fill="#E5B869"
          fontSize="7.5"
          fontFamily="var(--font-geist-mono), monospace"
          letterSpacing="1"
        >
          HP0_OUT
        </text>
      </svg>
    );
  }

  // Layer 04: ARM PS ML Cascade decision nodes + ROC/AUC curve in Signal Cyan
  return (
    <svg viewBox="0 0 220 220" className="h-full w-full" fill="none">
      {/* ROC Axes */}
      <path d="M36 36V180H184" stroke="rgba(244,245,247,0.3)" strokeWidth="1" />
      <line
        x1="36"
        y1="180"
        x2="184"
        y2="36"
        stroke="rgba(255,255,255,0.16)"
        strokeWidth="1"
        strokeDasharray="4 4"
      />
      {/* ROC Curve */}
      <path
        d="M36 180C44 92 64 54 112 44C144 37 166 37 184 36"
        stroke="#38BDF8"
        strokeWidth="2.2"
      />
      <path
        d="M36 180C44 92 64 54 112 44C144 37 166 37 184 36V180H36Z"
        fill="rgba(56,189,248,0.1)"
      />
      {/* Decision cascade nodes */}
      {[
        { x: 64, y: 120 },
        { x: 108, y: 84 },
        { x: 152, y: 54 },
      ].map((pt, idx) => (
        <g key={idx}>
          <circle cx={pt.x} cy={pt.y} r="6" fill="#060709" stroke="#38BDF8" strokeWidth="1.5" />
          <circle cx={pt.x} cy={pt.y} r="2.2" fill="#38BDF8" />
        </g>
      ))}
      <line x1="70" y1="116" x2="102" y2="88" stroke="#38BDF8" strokeWidth="1" strokeDasharray="2 2" />
      <line x1="114" y1="80" x2="146" y2="58" stroke="#38BDF8" strokeWidth="1" strokeDasharray="2 2" />
      <text
        x="114"
        y="162"
        fill="#38BDF8"
        fontSize="8.5"
        fontFamily="var(--font-geist-mono), monospace"
        letterSpacing="1"
      >
        ROC AUC 0.903
      </text>
    </svg>
  );
}

/**
 * HALION-style 2.5D isometric exploded hardware/software stack for Synapse.PL.
 * Pinned 300vh CSS 3D stage on desktop; vertical schematic stack on mobile.
 */
export default function SynapseExplodedStack({
  className = "",
}: SynapseExplodedStackProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const progressTextRef = useRef<HTMLSpanElement | null>(null);

  const slabRefs = useRef<(HTMLDivElement | null)[]>([]);
  const spineRef = useRef<HTMLDivElement | null>(null);
  const calloutRefs = useRef<(HTMLDivElement | null)[]>([]);
  const leaderGroupRefs = useRef<(SVGGElement | null)[]>([]);
  const leaderPathRefs = useRef<(SVGPathElement | null)[]>([]);
  const leaderDotRefs = useRef<(SVGCircleElement | null)[]>([]);
  const mobileCardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [pulseActive, setPulseActive] = useState(false);
  const canHoverRef = useRef(false);

  const pulseGatesRef = useRef({
    desktop: false,
    above80: false,
    visible: true,
    docHidden: false,
  });

  const syncPulseState = () => {
    const g = pulseGatesRef.current;
    const next = g.desktop && g.above80 && g.visible && !g.docHidden;
    setPulseActive((prev) => (prev === next ? prev : next));
  };

  useIsomorphicLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    pulseGatesRef.current.docHidden = document.hidden;

    const io = new IntersectionObserver(
      (entries) => {
        pulseGatesRef.current.visible = entries[0]?.isIntersecting ?? true;
        syncPulseState();
      },
      { threshold: 0.02 }
    );
    io.observe(track);

    const onVisibility = () => {
      pulseGatesRef.current.docHidden = document.hidden;
      syncPulseState();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const mm = gsap.matchMedia();

    mm.add(
      {
        desktop: "(min-width: 768px)",
        mobile: "(max-width: 767px)",
        reduced: "(prefers-reduced-motion: reduce)",
      },
      (context) => {
        const cond = context.conditions ?? {};
        const desktopMode = Boolean(cond.desktop) && !Boolean(cond.reduced);
        pulseGatesRef.current.desktop = desktopMode;
        if (!desktopMode) {
          pulseGatesRef.current.above80 = false;
          canHoverRef.current = false;
        }
        syncPulseState();

        if (cond.reduced) {
          canHoverRef.current = true;
          // Static exploded view if reduced motion is enabled
          STACK_LAYERS.forEach((layer, idx) => {
            const slab = slabRefs.current[idx];
            if (slab) {
              gsap.set(slab, {
                z: layer.explodedZ,
                y: (idx - 1.5) * 18,
              });
            }
            const callout = calloutRefs.current[idx];
            if (callout) gsap.set(callout, { opacity: 1, y: 0, pointerEvents: "auto" });
            const group = leaderGroupRefs.current[idx];
            if (group) gsap.set(group, { opacity: 1 });
            const path = leaderPathRefs.current[idx];
            if (path) gsap.set(path, { strokeDashoffset: 0, opacity: 1 });
            const dot = leaderDotRefs.current[idx];
            if (dot) gsap.set(dot, { opacity: 1, scale: 1 });
          });
          if (spineRef.current) gsap.set(spineRef.current, { scaleY: 1, opacity: 1 });
          if (progressFillRef.current) progressFillRef.current.style.width = "100%";
          if (progressTextRef.current) progressTextRef.current.textContent = "100% DISMANTLED";
          return;
        }

        if (!desktopMode) {
          // Mobile fallback: one-shot fade-in on vertical card stack
          const cards = mobileCardRefs.current.filter(Boolean);
          gsap.fromTo(
            cards,
            { opacity: 0, y: 16 },
            {
              opacity: 1,
              y: 0,
              duration: 0.45,
              stagger: 0.1,
              ease: "power2.out",
              scrollTrigger: {
                trigger: track,
                start: "top 82%",
                once: true,
              },
            }
          );
          return;
        }

        // Desktop 300vh scrubbed 2.5D explosion (0% = sealed chip only, all callouts & leaders hidden)
        canHoverRef.current = false;
        setHoveredIdx(null);
        if (progressFillRef.current) progressFillRef.current.style.width = "0%";
        if (progressTextRef.current) progressTextRef.current.textContent = "0% DISMANTLED";

        const pathLengths = STACK_LAYERS.map((_, idx) => {
          const path = leaderPathRefs.current[idx];
          return path ? path.getTotalLength() : 0;
        });

        STACK_LAYERS.forEach((layer, idx) => {
          const slab = slabRefs.current[idx];
          if (slab) {
            gsap.set(slab, {
              x: 0,
              y: 0,
              z: layer.assembledZ,
            });
          }
          const callout = calloutRefs.current[idx];
          if (callout) {
            gsap.set(callout, {
              opacity: 0,
              y: 14,
              pointerEvents: "none",
            });
          }
          const group = leaderGroupRefs.current[idx];
          if (group) {
            gsap.set(group, { opacity: 0 });
          }
          const path = leaderPathRefs.current[idx];
          if (path) {
            const len = pathLengths[idx];
            gsap.set(path, {
              strokeDasharray: len,
              strokeDashoffset: len,
              opacity: 0,
            });
          }
          const dot = leaderDotRefs.current[idx];
          if (dot) {
            gsap.set(dot, { opacity: 0, scale: 0.4, transformOrigin: "center" });
          }
        });

        if (spineRef.current) {
          gsap.set(spineRef.current, { scaleY: 0.08, opacity: 0 });
        }

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: track,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.65,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const pct = Math.round(self.progress * 100);
              if (progressFillRef.current) {
                progressFillRef.current.style.width = `${pct}%`;
              }
              if (progressTextRef.current) {
                progressTextRef.current.textContent = `${pct}% DISMANTLED`;
              }
              STACK_LAYERS.forEach((layer, idx) => {
                const callout = calloutRefs.current[idx];
                if (callout) {
                  callout.style.pointerEvents =
                    self.progress >= layer.threshold + 0.04 ? "auto" : "none";
                }
              });
              canHoverRef.current = self.progress >= 0.16;
              if (!canHoverRef.current) {
                setHoveredIdx((prev) => (prev === null ? null : null));
              }
              const nextAbove80 = self.progress >= 0.8;
              if (pulseGatesRef.current.above80 !== nextAbove80) {
                pulseGatesRef.current.above80 = nextAbove80;
                syncPulseState();
              }
            },
          },
        });

        // 0 -> 1 normalized timeline across the 300vh scroll range
        STACK_LAYERS.forEach((layer, idx) => {
          const slab = slabRefs.current[idx];
          if (slab) {
            tl.fromTo(
              slab,
              { x: 0, y: 0, z: layer.assembledZ },
              {
                x: 0,
                z: layer.explodedZ,
                y: (idx - 1.5) * 20,
                duration: 0.92,
                ease: "power2.inOut",
                immediateRender: true,
              },
              0.04
            );
          }

          const callout = calloutRefs.current[idx];
          const group = leaderGroupRefs.current[idx];
          const path = leaderPathRefs.current[idx];
          const dot = leaderDotRefs.current[idx];

          if (group) {
            tl.fromTo(
              group,
              { opacity: 0 },
              {
                opacity: 1,
                duration: 0.04,
                ease: "none",
                immediateRender: true,
              },
              layer.threshold
            );
          }
          if (path) {
            const len = pathLengths[idx];
            tl.fromTo(
              path,
              { strokeDasharray: len, strokeDashoffset: len, opacity: 0 },
              {
                opacity: 0.95,
                strokeDashoffset: 0,
                duration: 0.14,
                ease: "power2.out",
                immediateRender: true,
              },
              layer.threshold
            );
          }
          if (dot) {
            tl.fromTo(
              dot,
              { opacity: 0, scale: 0.4, transformOrigin: "center" },
              {
                opacity: 1,
                scale: 1,
                duration: 0.1,
                ease: "back.out(2)",
                immediateRender: true,
              },
              layer.threshold + 0.04
            );
          }
          if (callout) {
            tl.fromTo(
              callout,
              { opacity: 0, y: 14 },
              {
                opacity: 1,
                y: 0,
                duration: 0.14,
                ease: "power3.out",
                immediateRender: true,
              },
              layer.threshold + 0.03
            );
          }
        });

        if (spineRef.current) {
          tl.fromTo(
            spineRef.current,
            { scaleY: 0.08, opacity: 0 },
            {
              scaleY: 1,
              opacity: 1,
              duration: 0.9,
              ease: "power2.inOut",
              immediateRender: true,
            },
            0.05
          );
        }

        // Guarantee sealed 0% state immediately on mount and refresh after client wipe settle
        tl.progress(0);
        const rafId = window.requestAnimationFrame(() => {
          ScrollTrigger.refresh();
        });
        const settleTimer = window.setTimeout(() => {
          ScrollTrigger.refresh();
        }, 150);

        return () => {
          window.cancelAnimationFrame(rafId);
          window.clearTimeout(settleTimer);
        };
      }
    );

    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      mm.revert();
    };
  }, []);

  const activeSummary =
    hoveredIdx !== null
      ? STACK_LAYERS[hoveredIdx].pipelineSummary
      : "SYNAPSE.PL // ZYNQ-7020 SOC STACK · SCROLL TO DISMANTLE OR HOVER LAYER TO INSPECT";

  // SVG overlay coordinates in a 1200x700 stage viewBox connecting aligned callout edges (280 / 920) to exploded slabs
  const leaderSpecs = [
    { d: "M 280 175 L 440 175 L 495 215", cx: 495, cy: 215 }, // Layer 01 (Left -> Top Slab)
    { d: "M 920 292 L 745 292 L 665 322", cx: 665, cy: 322 }, // Layer 02 (Right -> Upper-Mid Slab)
    { d: "M 280 465 L 415 465 L 468 418", cx: 468, cy: 418 }, // Layer 03 (Left -> Lower-Mid Slab)
    { d: "M 920 510 L 755 510 L 675 542", cx: 675, cy: 542 }, // Layer 04 (Right -> Bottom Slab)
  ];

  return (
    <div
      ref={trackRef}
      className={`relative w-full bg-[#060709] py-14 md:h-[300vh] md:py-0 ${className}`}
    >
      <style>{`
        @keyframes synapse-clock-pulse {
          from { stroke-dashoffset: 72; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes synapse-dma-pulse {
          from { stroke-dashoffset: 34; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes synapse-spine-pulse {
          from { stroke-dashoffset: 72; }
          to { stroke-dashoffset: 0; }
        }
      `}</style>
      {/* Desktop Sticky 2.5D Isometric Stage */}
      <div className="hidden md:block h-full">
        <div className="sticky top-0 flex h-screen w-full flex-col justify-between overflow-hidden bg-[#060709] px-6 py-6 lg:px-10">
          {/* Subtle radial depth glow behind center stack */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 50% 50%, rgba(229,184,105,0.06) 0%, rgba(56,189,248,0.03) 34%, rgba(6,7,9,0) 68%)",
            }}
          />

          {/* Top Minimal HUD Progress Bar */}
          <div className="relative z-20 mx-auto flex w-full max-w-7xl items-center justify-between gap-6 border-b border-white/10 pb-3.5">
            <div>
              <div className="font-mono-tech text-[11px] tracking-[0.14em] text-[#E5B869]">
                01 / SYNAPSE.PL · ZYNQ-7020 HARDWARE/SOFTWARE STACK
              </div>
              <div className="font-display mt-0.5 text-lg font-semibold text-[#F4F5F7]">
                Isometric Silicon Dismantle
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="h-1.5 w-44 overflow-hidden rounded-full bg-white/10">
                <div
                  ref={progressFillRef}
                  className="h-full w-0 rounded-full bg-gradient-to-r from-[#38BDF8] to-[#E5B869]"
                />
              </div>
              <span
                ref={progressTextRef}
                className="font-mono-tech min-w-[12ch] text-right text-xs font-semibold tabular-nums text-[#F4F5F7]"
              >
                0% DISMANTLED
              </span>
            </div>
          </div>

          {/* Center Isometric Stage + Margin Callouts + SVG Leader Lines */}
          <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 items-center justify-center">
            {/* SVG Elbow Leader Lines Layer */}
            <svg
              viewBox="0 0 1200 700"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 h-full w-full"
            >
              {STACK_LAYERS.map((layer, idx) => {
                const spec = leaderSpecs[idx];
                const isDimmed = hoveredIdx !== null && hoveredIdx !== idx;
                return (
                  <g
                    key={`leader-${layer.id}`}
                    ref={(el) => {
                      leaderGroupRefs.current[idx] = el;
                    }}
                    className="opacity-0"
                  >
                    <g
                      style={{
                        opacity: isDimmed ? 0.28 : 1,
                        transition: "opacity 200ms ease",
                      }}
                    >
                      <path
                        ref={(el) => {
                          leaderPathRefs.current[idx] = el;
                        }}
                        d={spec.d}
                        fill="none"
                        stroke={layer.accentHex}
                        strokeWidth="1.4"
                        className="opacity-0"
                      />
                      <circle
                        ref={(el) => {
                          leaderDotRefs.current[idx] = el;
                        }}
                        cx={spec.cx}
                        cy={spec.cy}
                        r="4.5"
                        fill={layer.accentHex}
                        stroke="#060709"
                        strokeWidth="1.5"
                        className="opacity-0"
                      />
                    </g>
                  </g>
                );
              })}
            </svg>

            {/* Left Margin Callouts (Layers 01 & 03) */}
            <div className="pointer-events-none absolute inset-y-0 left-0 z-30 flex w-[280px] flex-col justify-between py-16">
              {[0, 2].map((idx) => {
                const layer = STACK_LAYERS[idx];
                const isActive = hoveredIdx === idx;
                const isDimmed = hoveredIdx !== null && hoveredIdx !== idx;
                return (
                  <div
                    key={`callout-${layer.id}`}
                    ref={(el) => {
                      calloutRefs.current[idx] = el;
                    }}
                    style={{
                      marginBottom: idx === 2 ? "56px" : undefined,
                    }}
                    className="pointer-events-none translate-y-3.5 opacity-0"
                  >
                    <div
                      onMouseEnter={() => {
                        if (canHoverRef.current) setHoveredIdx(idx);
                      }}
                      onMouseLeave={() => setHoveredIdx(null)}
                      style={{
                        borderColor: isActive ? layer.accentHex : "rgba(255,255,255,0.1)",
                        boxShadow: isActive
                          ? `inset 0 1px 0 rgba(255,255,255,0.22), 0 0 24px ${layer.accentHex}33`
                          : "inset 0 1px 0 rgba(255,255,255,0.18)",
                        opacity: isDimmed ? 0.45 : 1,
                      }}
                      className="cursor-pointer rounded-xl border bg-[#0C0E13]/95 p-4 backdrop-blur-md transition-all duration-200"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          style={{ color: layer.accentHex }}
                          className="font-mono-tech text-[10px] tracking-[0.14em]"
                        >
                          {layer.indexLabel}
                        </span>
                        <span
                          style={{ color: layer.accentHex }}
                          className="font-mono-tech text-[11px] font-semibold tabular-nums"
                        >
                          {layer.metricPrimary}
                        </span>
                      </div>
                      <h3 className="font-display mt-1 text-sm font-semibold text-[#F4F5F7]">
                        {layer.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#8A909E]">
                        {layer.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Center True CSS 3D Isometric Stack */}
            <div
              className="relative flex h-[540px] w-[540px] items-center justify-center"
              style={{ perspective: "1400px" }}
            >
              <div
                className="relative flex items-center justify-center"
                style={{
                  width: "300px",
                  height: "300px",
                  transformStyle: "preserve-3d",
                  transform: "rotateX(56deg) rotateZ(-42deg)",
                }}
              >
                {/* Vertical Glowing AXI4 Data Spine piercing center (0,0) along Z-axis */}
                <div
                  ref={spineRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-1/2 opacity-0"
                  style={{
                    width: "8px",
                    height: "370px",
                    marginLeft: "-4px",
                    marginTop: "-185px",
                    transformStyle: "preserve-3d",
                    transform: "rotateZ(42deg) rotateX(-90deg)",
                  }}
                >
                  <svg viewBox="0 0 8 370" className="h-full w-full overflow-visible" fill="none">
                    <defs>
                      <linearGradient id="axiSpineGrad" x1="0" y1="0" x2="0" y2="370" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#38BDF8" />
                        <stop offset="50%" stopColor="#E5B869" />
                        <stop offset="100%" stopColor="#38BDF8" />
                      </linearGradient>
                    </defs>
                    <line
                      x1="4"
                      y1="0"
                      x2="4"
                      y2="370"
                      stroke="url(#axiSpineGrad)"
                      strokeOpacity="0.35"
                      strokeWidth="1.5"
                      strokeDasharray="6 6"
                    />
                    <line
                      x1="4"
                      y1="0"
                      x2="4"
                      y2="370"
                      stroke="url(#axiSpineGrad)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeDasharray="12 24"
                      style={{
                        filter: "drop-shadow(0 0 8px rgba(56,189,248,0.8))",
                        animation: "synapse-spine-pulse 1.6s linear infinite",
                        animationPlayState: pulseActive ? "running" : "paused",
                        opacity: pulseActive ? 1 : 0,
                        transition: "opacity 250ms ease",
                      }}
                    />
                  </svg>
                </div>

                {/* 4 Machined 300x300px Obsidian Slabs */}
                {STACK_LAYERS.map((layer, idx) => {
                  const isActive = hoveredIdx === idx;
                  const isAboveActive = hoveredIdx !== null && idx < hoveredIdx;
                  const isBelowActive = hoveredIdx !== null && idx > hoveredIdx;
                  const borderColor = isActive
                    ? layer.accentHex
                    : "rgba(255,255,255,0.14)";
                  const slabGlow = isActive
                    ? `0 0 38px ${layer.accentHex}55, inset 0 1px 0 rgba(255,255,255,0.3)`
                    : `0 18px 34px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.22)`;
                  const hoverTransform = isActive
                    ? "translateX(-20px) translateY(20px)"
                    : isAboveActive
                      ? "translateZ(55px)"
                      : "translate3d(0, 0, 0)";
                  const slabOpacity = isAboveActive ? 0.12 : isBelowActive ? 0.25 : 1;
                  const sealedTransformClass =
                    idx === 0
                      ? "[transform:translate3d(0px,0px,12px)]"
                      : idx === 1
                        ? "[transform:translate3d(0px,0px,4px)]"
                        : idx === 2
                          ? "[transform:translate3d(0px,0px,-4px)]"
                          : "[transform:translate3d(0px,0px,-12px)]";

                  return (
                    <div
                      key={layer.id}
                      ref={(el) => {
                        slabRefs.current[idx] = el;
                      }}
                      style={{
                        width: "300px",
                        height: "300px",
                        transformStyle: "preserve-3d",
                        zIndex: isActive ? 60 : 40 - idx,
                      }}
                      className={`pointer-events-none absolute inset-0 will-change-transform ${sealedTransformClass}`}
                    >
                      <div
                        onMouseEnter={() => {
                          if (canHoverRef.current) setHoveredIdx(idx);
                        }}
                        onMouseLeave={() => setHoveredIdx(null)}
                        style={{
                          width: "300px",
                          height: "300px",
                          transformStyle: "preserve-3d",
                          background: "rgba(12, 14, 19, 0.94)",
                          border: `1px solid ${borderColor}`,
                          boxShadow: slabGlow,
                          opacity: slabOpacity,
                          transform: hoverTransform,
                          transition:
                            "transform 350ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease, border-color 200ms ease, box-shadow 200ms ease",
                        }}
                        className="pointer-events-auto relative h-full w-full cursor-pointer rounded-xl p-4"
                      >
                        {/* Top Face Content */}
                        <div className="relative flex h-full w-full flex-col justify-between">
                          <div
                            style={{
                              opacity: isAboveActive ? 0 : 1,
                              transition: "opacity 200ms ease",
                            }}
                            className="flex items-center justify-between"
                          >
                            <span
                              style={{ color: layer.accentHex }}
                              className="font-mono-tech text-[10px] font-semibold tracking-[0.14em]"
                            >
                              {layer.indexLabel}
                            </span>
                            <span
                              style={{
                                color: layer.accentHex,
                                borderColor: `${layer.accentHex}55`,
                                backgroundColor: `${layer.accentHex}14`,
                              }}
                              className="rounded border px-2 py-0.5 font-mono-tech text-[9px] font-semibold"
                            >
                              {layer.metricPrimary}
                            </span>
                          </div>

                          <div className="my-auto h-[184px] w-full">
                            <LayerSchematicSvg layerIndex={idx} pulseActive={pulseActive} />
                          </div>

                          <div
                            style={{
                              opacity: isAboveActive ? 0 : 1,
                              transition: "opacity 200ms ease",
                            }}
                            className="flex items-center justify-between border-t border-white/10 pt-2"
                          >
                            <span className="font-display text-xs font-semibold text-[#F4F5F7]">
                              {layer.title}
                            </span>
                            <span className="font-mono-tech text-[9px] text-[#8A909E]">
                              {layer.metricSecondary}
                            </span>
                          </div>
                        </div>

                        {/* Machined Front Edge Bevel (10px physical thickness) */}
                        <div
                          aria-hidden="true"
                          style={{
                            height: "10px",
                            bottom: "-10px",
                            transformOrigin: "top center",
                            transform: "rotateX(-90deg)",
                            background: `linear-gradient(90deg, ${layer.accentHex}44 0%, rgba(18,22,30,0.96) 50%, ${layer.accentHex}66 100%)`,
                            borderBottom: `1px solid ${layer.accentHex}66`,
                          }}
                          className="pointer-events-none absolute right-0 left-0"
                        />

                        {/* Machined Right Edge Bevel (10px physical thickness) */}
                        <div
                          aria-hidden="true"
                          style={{
                            width: "10px",
                            right: "-10px",
                            transformOrigin: "left center",
                            transform: "rotateY(90deg)",
                            background: `linear-gradient(180deg, ${layer.accentHex}55 0%, rgba(12,14,19,0.98) 55%, ${layer.accentHex}33 100%)`,
                            borderRight: `1px solid ${layer.accentHex}55`,
                          }}
                          className="pointer-events-none absolute top-0 bottom-0"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Margin Callouts (Layers 02 & 04) */}
            <div className="pointer-events-none absolute inset-y-0 right-0 z-30 flex w-[280px] flex-col justify-between py-24">
              {[1, 3].map((idx) => {
                const layer = STACK_LAYERS[idx];
                const isActive = hoveredIdx === idx;
                const isDimmed = hoveredIdx !== null && hoveredIdx !== idx;
                return (
                  <div
                    key={`callout-${layer.id}`}
                    ref={(el) => {
                      calloutRefs.current[idx] = el;
                    }}
                    style={{
                      marginTop: idx === 1 ? "38px" : undefined,
                    }}
                    className="pointer-events-none translate-y-3.5 opacity-0"
                  >
                    <div
                      onMouseEnter={() => {
                        if (canHoverRef.current) setHoveredIdx(idx);
                      }}
                      onMouseLeave={() => setHoveredIdx(null)}
                      style={{
                        borderColor: isActive ? layer.accentHex : "rgba(255,255,255,0.1)",
                        boxShadow: isActive
                          ? `inset 0 1px 0 rgba(255,255,255,0.22), 0 0 24px ${layer.accentHex}33`
                          : "inset 0 1px 0 rgba(255,255,255,0.18)",
                        opacity: isDimmed ? 0.45 : 1,
                      }}
                      className="cursor-pointer rounded-xl border bg-[#0C0E13]/95 p-4 backdrop-blur-md transition-all duration-200"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          style={{ color: layer.accentHex }}
                          className="font-mono-tech text-[10px] tracking-[0.14em]"
                        >
                          {layer.indexLabel}
                        </span>
                        <span
                          style={{ color: layer.accentHex }}
                          className="font-mono-tech text-[11px] font-semibold tabular-nums"
                        >
                          {layer.metricPrimary}
                        </span>
                      </div>
                      <h3 className="font-display mt-1 text-sm font-semibold text-[#F4F5F7]">
                        {layer.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#8A909E]">
                        {layer.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Live Register / Pipeline HUD Strip */}
          <div className="relative z-20 mx-auto flex w-full max-w-7xl items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#0C0E13]/90 px-4 py-2.5 backdrop-blur-md">
            <div className="flex items-center gap-2.5">
              <span
                style={{
                  backgroundColor:
                    hoveredIdx !== null ? STACK_LAYERS[hoveredIdx].accentHex : "#E5B869",
                }}
                className="h-2 w-2 rounded-full"
              />
              <span className="font-mono-tech text-xs tracking-[0.06em] text-[#F4F5F7]">
                {activeSummary}
              </span>
            </div>
            <span className="font-mono-tech text-[11px] text-[#8A909E]">
              PURE CSS 3D · 60FPS
            </span>
          </div>
        </div>
      </div>

      {/* Mobile Safari Fallback (< 768px): Vertical Pipeline Stack */}
      <div className="mx-auto max-w-md px-4 md:hidden">
        <div className="mb-6">
          <div className="font-mono-tech text-[11px] tracking-[0.14em] text-[#E5B869]">
            01 / SYNAPSE.PL · ZYNQ-7020 STACK
          </div>
          <h3 className="font-display mt-1 text-2xl font-bold text-[#F4F5F7]">
            Hardware / Software Pipeline
          </h3>
        </div>

        <div className="relative space-y-5 pl-6">
          {/* Vertical pipeline connector */}
          <div
            aria-hidden="true"
            className="absolute top-4 bottom-4 left-2 w-[1px] bg-gradient-to-b from-[#38BDF8] via-[#E5B869] to-[#38BDF8] opacity-60"
          />

          {STACK_LAYERS.map((layer, idx) => (
            <div
              key={`mobile-${layer.id}`}
              ref={(el) => {
                mobileCardRefs.current[idx] = el;
              }}
              className="obsidian-card relative rounded-2xl p-4"
            >
              <span
                style={{ backgroundColor: layer.accentHex }}
                className="absolute top-6 -left-[21px] h-2.5 w-2.5 rounded-full border-2 border-[#060709]"
              />
              <div className="flex items-center justify-between gap-2">
                <span
                  style={{ color: layer.accentHex }}
                  className="font-mono-tech text-[10px] tracking-[0.14em]"
                >
                  {layer.indexLabel}
                </span>
                <span
                  style={{ color: layer.accentHex }}
                  className="font-mono-tech text-[11px] font-semibold tabular-nums"
                >
                  {layer.metricPrimary}
                </span>
              </div>

              <h4 className="font-display mt-1.5 text-base font-semibold text-[#F4F5F7]">
                {layer.title}
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-[#8A909E]">
                {layer.detail}
              </p>

              <div className="mt-3 h-36 w-full rounded-xl border border-white/10 bg-[#060709] p-2">
                <LayerSchematicSvg layerIndex={idx} />
              </div>

              <div className="mt-2.5 font-mono-tech text-[10px] tracking-[0.08em] text-[#8A909E]">
                {layer.metricSecondary}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
