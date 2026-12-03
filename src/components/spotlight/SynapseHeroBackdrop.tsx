"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import gsap from "gsap";

export interface SynapseHeroBackdropProps {
  stageRef: RefObject<HTMLDivElement | null>;
  onPointerTelemetryChange?: (active: boolean) => void;
}

// 14 evenly arrayed pins per side around package center (835, 212), package 196x196 (737..933, 114..310)
const PIN_OFFSETS = Array.from({ length: 14 }, (_, i) => -71.5 + i * 11);

// 4-lane & 3-lane parallel 45-degree PCB fan-out bundles + serpentine DDR/AXI4 squiggle
const FANOUT_BUNDLES: Array<{
  d: string;
  tone: "gold" | "cyan";
  via?: [number, number];
}> = [
  // Top PL clock & fabric 4-lane 45-degree bundle
  { d: "M 862 114 L 862 72 L 904 30 L 904 0", tone: "gold", via: [904, 30] },
  { d: "M 873 114 L 873 76 L 915 34 L 915 0", tone: "gold", via: [915, 34] },
  { d: "M 884 114 L 884 80 L 926 38 L 926 0", tone: "gold", via: [926, 38] },
  { d: "M 895 114 L 895 84 L 937 42 L 937 0", tone: "gold", via: [937, 42] },

  // Top-left PS control 3-lane 45-degree bundle
  { d: "M 774 114 L 774 68 L 728 22 L 728 0", tone: "cyan", via: [728, 22] },
  { d: "M 785 114 L 785 64 L 739 18 L 739 0", tone: "cyan", via: [739, 18] },
  { d: "M 796 114 L 796 60 L 750 14 L 750 0", tone: "cyan", via: [750, 14] },

  // Right-side PL 3D GLCM & high-speed bus 4-lane bundle
  { d: "M 933 162 L 992 162 L 1036 118 L 1100 118", tone: "gold", via: [1036, 118] },
  { d: "M 933 173 L 997 173 L 1041 129 L 1100 129", tone: "gold", via: [1041, 129] },
  { d: "M 933 184 L 1002 184 L 1046 140 L 1100 140", tone: "gold", via: [1046, 140] },
  { d: "M 933 195 L 1007 195 L 1051 151 L 1100 151", tone: "gold", via: [1051, 151] },

  // Right-lower AXI4-Stream 3-lane bundle
  { d: "M 933 238 L 986 238 L 1030 282 L 1100 282", tone: "cyan", via: [1030, 282] },
  { d: "M 933 249 L 981 249 L 1025 293 L 1100 293", tone: "cyan", via: [1025, 293] },
  { d: "M 933 260 L 976 260 L 1020 304 L 1100 304", tone: "cyan", via: [1020, 304] },

  // Left-side PS MRI input 3-lane bundle (fades smoothly under left mask)
  { d: "M 737 180 L 664 180 L 614 130 L 490 130", tone: "cyan", via: [614, 130] },
  { d: "M 737 191 L 659 191 L 609 141 L 490 141", tone: "cyan", via: [609, 141] },
  { d: "M 737 202 L 654 202 L 604 152 L 490 152", tone: "cyan", via: [604, 152] },

  // Bottom-left DDR3 / AXI4 bus with serpentine length-matching squiggle
  {
    d: "M 774 310 L 774 344 L 748 370 L 716 370 L 710 362 L 702 378 L 694 362 L 686 378 L 678 362 L 670 378 L 664 370 L 580 370 L 542 408 L 542 440",
    tone: "cyan",
    via: [580, 370],
  },
  { d: "M 785 310 L 785 349 L 753 381 L 585 381 L 553 413 L 553 440", tone: "cyan", via: [585, 381] },
  { d: "M 796 310 L 796 354 L 758 392 L 590 392 L 564 418 L 564 440", tone: "cyan", via: [590, 392] },

  // Bottom-right PL telemetry 3-lane bundle
  { d: "M 862 310 L 862 356 L 906 400 L 906 440", tone: "gold", via: [906, 400] },
  { d: "M 873 310 L 873 351 L 917 395 L 917 440", tone: "gold", via: [917, 395] },
  { d: "M 884 310 L 884 346 L 928 390 L 928 440", tone: "gold", via: [928, 390] },
];

const PULSE_LANES: Array<{
  d: string;
  tone: "gold" | "cyan";
  dur: string;
  delay: string;
}> = [
  { d: "M 862 114 L 862 72 L 904 30 L 904 0", tone: "gold", dur: "2.4s", delay: "0s" },
  { d: "M 884 114 L 884 80 L 926 38 L 926 0", tone: "gold", dur: "2.8s", delay: "-1.1s" },
  { d: "M 933 173 L 997 173 L 1041 129 L 1100 129", tone: "gold", dur: "2.2s", delay: "-0.5s" },
  { d: "M 933 195 L 1007 195 L 1051 151 L 1100 151", tone: "gold", dur: "2.7s", delay: "-1.6s" },
  { d: "M 933 249 L 981 249 L 1025 293 L 1100 293", tone: "cyan", dur: "2.5s", delay: "-0.8s" },
  { d: "M 737 191 L 659 191 L 609 141 L 490 141", tone: "cyan", dur: "2.9s", delay: "-1.4s" },
  {
    d: "M 774 310 L 774 344 L 748 370 L 716 370 L 710 362 L 702 378 L 694 362 L 686 378 L 678 362 L 670 378 L 664 370 L 580 370 L 542 408 L 542 440",
    tone: "cyan",
    dur: "3.1s",
    delay: "-0.3s",
  },
  { d: "M 873 310 L 873 351 L 917 395 L 917 440", tone: "gold", dur: "2.6s", delay: "-1.8s" },
];

function ZynqDieBlueprintVectors({ variant }: { variant: "base" | "specular" }) {
  const isSpec = variant === "specular";
  const goldStroke = isSpec ? "rgba(229,184,105,0.88)" : "rgba(229,184,105,0.24)";
  const goldDimStroke = isSpec ? "rgba(229,184,105,0.68)" : "rgba(229,184,105,0.18)";
  const cyanStroke = isSpec ? "rgba(56,189,248,0.88)" : "rgba(56,189,248,0.22)";
  const cyanDimStroke = isSpec ? "rgba(56,189,248,0.66)" : "rgba(56,189,248,0.16)";
  const shellStroke = isSpec ? "rgba(244,245,247,0.62)" : "rgba(255,255,255,0.18)";
  const pinFill = isSpec ? "rgba(229,184,105,0.75)" : "rgba(255,255,255,0.16)";

  return (
    <g>
      {/* LAYER 3: Parallel Multi-Lane 45-deg PCB Fan-Out Bundles & Copper Vias */}
      {FANOUT_BUNDLES.map((b, idx) => {
        const stroke = b.tone === "gold" ? goldDimStroke : cyanDimStroke;
        return (
          <g key={`fan-${idx}`}>
            <path d={b.d} stroke={stroke} strokeWidth={isSpec ? "1.35" : "1"} />
            {b.via && (
              <circle
                cx={b.via[0]}
                cy={b.via[1]}
                r="2.3"
                fill="#060709"
                stroke={b.tone === "gold" ? goldStroke : cyanStroke}
                strokeWidth="1"
              />
            )}
          </g>
        );
      })}

      {/* LAYER 1: Outer Chamfered BGA Package Substrate + Fiducials + Pin-1 + 56 Bond Pads */}
      {[
        [724, 101],
        [946, 101],
        [724, 323],
        [946, 323],
      ].map(([fx, fy], idx) => (
        <g key={`fid-${idx}`} stroke={shellStroke} strokeWidth="0.9">
          <line x1={fx - 4} y1={fy} x2={fx + 4} y2={fy} />
          <line x1={fx} y1={fy - 4} x2={fx} y2={fy + 4} />
        </g>
      ))}

      {/* Chamfered Package Body (737..933, 114..310) */}
      <path
        d="M 745 114 H 925 L 933 122 V 302 L 925 310 H 745 L 737 302 V 122 Z"
        fill={isSpec ? "rgba(18,21,28,0.4)" : "rgba(12,14,19,0.88)"}
        stroke={shellStroke}
        strokeWidth="1.2"
      />

      {/* Silicon Gold Pin-1 Triangle Marker (Top-Left) */}
      <polygon
        points="746,123 758,123 746,135"
        fill="#E5B869"
        fillOpacity={isSpec ? "0.95" : "0.65"}
      />

      {/* 14 Bond Pads / Pins Along All 4 Perimeter Edges */}
      {PIN_OFFSETS.map((off, idx) => (
        <g key={`pins-${idx}`} fill={pinFill}>
          {/* Top & Bottom */}
          <rect x={835 + off - 1.5} y="109" width="3" height="5" />
          <rect x={835 + off - 1.5} y="310" width="3" height="5" />
          {/* Left & Right */}
          <rect x="732" y={212 + off - 1.5} width="5" height="3" />
          <rect x="933" y={212 + off - 1.5} width="5" height="3" />
        </g>
      ))}

      {/* Inner Package Cavity Frame */}
      <rect
        x="756"
        y="133"
        width="158"
        height="158"
        stroke={isSpec ? "rgba(229,184,105,0.48)" : "rgba(255,255,255,0.1)"}
        strokeWidth="0.9"
      />

      {/* LAYER 2: Internal Asymmetric Zynq-7020 SoC Die Split */}
      <rect
        x="763"
        y="140"
        width="144"
        height="144"
        fill="rgba(6,7,9,0.75)"
        stroke={shellStroke}
        strokeWidth="0.9"
      />

      {/* Left Die Sector: PS // CORTEX-A9 (Signal Cyan) */}
      <g>
        <rect
          x="767"
          y="144"
          width="50"
          height="136"
          fill="rgba(56,189,248,0.04)"
          stroke={cyanDimStroke}
          strokeWidth="0.8"
        />
        {/* Dual Cortex-A9 Cores */}
        <rect x="771" y="150" width="42" height="34" fill="rgba(56,189,248,0.08)" stroke={cyanStroke} strokeWidth="0.9" />
        <rect x="771" y="190" width="42" height="34" fill="rgba(56,189,248,0.08)" stroke={cyanStroke} strokeWidth="0.9" />
        {/* DDR3 / HP0 Memory Controller */}
        <rect x="771" y="232" width="42" height="42" fill="rgba(56,189,248,0.06)" stroke={cyanDimStroke} strokeWidth="0.85" />
        <line x1="775" y1="252" x2="809" y2="252" stroke={cyanDimStroke} strokeWidth="0.7" strokeDasharray="2 2" />

        <text x="775" y="169" fill="#38BDF8" fillOpacity={isSpec ? "0.95" : "0.52"} fontSize="6.5" fontFamily="var(--font-geist-mono), monospace">
          PS_A9_0
        </text>
        <text x="775" y="209" fill="#38BDF8" fillOpacity={isSpec ? "0.95" : "0.52"} fontSize="6.5" fontFamily="var(--font-geist-mono), monospace">
          PS_A9_1
        </text>
        <text x="775" y="246" fill="#38BDF8" fillOpacity={isSpec ? "0.95" : "0.48"} fontSize="6.5" fontFamily="var(--font-geist-mono), monospace">
          HP0_DDR
        </text>
      </g>

      {/* Wirebond / Interconnect Bridge across PS-PL Boundary */}
      <g stroke={isSpec ? "rgba(244,245,247,0.72)" : "rgba(255,255,255,0.2)"} strokeWidth="0.75">
        {Array.from({ length: 10 }, (_, idx) => {
          const y = 154 + idx * 12;
          return <line key={`br-${idx}`} x1="817" y1={y} x2="831" y2={y} />;
        })}
      </g>

      {/* Right Die Sector: PL // ARTIX-7 FABRIC (Silicon Gold) */}
      <g>
        <rect
          x="831"
          y="144"
          width="72"
          height="136"
          fill="rgba(229,184,105,0.04)"
          stroke={goldDimStroke}
          strokeWidth="0.8"
        />

        {/* Etched CLB Micro-Cell Columns */}
        {[835, 845, 882, 892].map((cx) =>
          Array.from({ length: 13 }, (_, r) => (
            <rect
              key={`clb-${cx}-${r}`}
              x={cx}
              y={158 + r * 8.5}
              width="7"
              height="6"
              fill="rgba(229,184,105,0.07)"
              stroke={goldDimStroke}
              strokeWidth="0.65"
            />
          ))
        )}

        {/* Central DSP48E1 Column */}
        {Array.from({ length: 8 }, (_, r) => (
          <rect
            key={`dsp-${r}`}
            x="856"
            y={159 + r * 14}
            width="10"
            height="10.5"
            fill="rgba(229,184,105,0.12)"
            stroke={goldStroke}
            strokeWidth="0.75"
          />
        ))}

        {/* BRAM Column */}
        {Array.from({ length: 4 }, (_, r) => (
          <rect
            key={`bram-${r}`}
            x="870"
            y={159 + r * 28}
            width="8"
            height="24"
            fill="rgba(229,184,105,0.08)"
            stroke={goldDimStroke}
            strokeWidth="0.7"
          />
        ))}

        <text x="836" y="153" fill="#E5B869" fillOpacity={isSpec ? "0.95" : "0.55"} fontSize="6.5" fontFamily="var(--font-geist-mono), monospace">
          GLCM_PL
        </text>
        <text x="836" y="276" fill="#E5B869" fillOpacity={isSpec ? "0.95" : "0.5"} fontSize="6" fontFamily="var(--font-geist-mono), monospace">
          AXI4_DMA · 100MHz
        </text>
      </g>
    </g>
  );
}

/**
 * Authentic Zynq-7020 Artix-7 SoC Die & PCB Fan-Out Blueprint.
 * Static etched SVG vector layers + GPU-cheap CSS stroke-dashoffset signal packets
 * + desktop-only 220px metallic copper/gold specular pointer reveal.
 */
export default function SynapseHeroBackdrop({
  stageRef,
  onPointerTelemetryChange,
}: SynapseHeroBackdropProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const specMaskRef = useRef<HTMLDivElement | null>(null);
  const telemetryCbRef = useRef(onPointerTelemetryChange);
  telemetryCbRef.current = onPointerTelemetryChange;

  const [pulsePaused, setPulsePaused] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    const specMask = specMaskRef.current;
    const stage = stageRef.current;
    if (!root) return;

    let isVisible = true;
    let isDocHidden = document.hidden;
    let isReduced = false;

    const syncPause = () => {
      setPulsePaused(!isVisible || isDocHidden || isReduced);
    };

    const mm = gsap.matchMedia();
    mm.add(
      {
        desktop: "(min-width: 768px) and (pointer: fine)",
        mobile: "(max-width: 767px), (pointer: coarse)",
        reduced: "(prefers-reduced-motion: reduce)",
      },
      (context) => {
        const cond = context.conditions ?? {};
        const isDesktop = Boolean(cond.desktop);
        isReduced = Boolean(cond.reduced);
        syncPause();

        if (!isDesktop || isReduced || !specMask) {
          if (specMask) specMask.style.opacity = "0";
          return;
        }

        const specPos = { x: -400, y: -400 };
        const applyMask = () => {
          specMask.style.setProperty("--sx", `${specPos.x.toFixed(1)}px`);
          specMask.style.setProperty("--sy", `${specPos.y.toFixed(1)}px`);
        };

        const listenTarget = stage ?? root;
        const onPointerMove = (e: PointerEvent) => {
          const rect = root.getBoundingClientRect();
          const tx = e.clientX - rect.left;
          const ty = e.clientY - rect.top;

          specMask.style.opacity = "1";
          gsap.to(specPos, {
            x: tx,
            y: ty,
            duration: 0.22,
            ease: "power2.out",
            overwrite: "auto",
            onUpdate: applyMask,
          });
          telemetryCbRef.current?.(true);
        };

        const onPointerLeave = () => {
          gsap.killTweensOf(specPos);
          specMask.style.opacity = "0";
          telemetryCbRef.current?.(false);
        };

        listenTarget.addEventListener("pointermove", onPointerMove, { passive: true });
        listenTarget.addEventListener("pointerleave", onPointerLeave, { passive: true });

        return () => {
          gsap.killTweensOf(specPos);
          listenTarget.removeEventListener("pointermove", onPointerMove);
          listenTarget.removeEventListener("pointerleave", onPointerLeave);
        };
      }
    );

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        syncPause();
      },
      { threshold: 0.02 }
    );
    io.observe(root);

    const onVisibility = () => {
      isDocHidden = document.hidden;
      syncPause();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      mm.revert();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [stageRef]);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      style={{
        maskImage:
          "linear-gradient(90deg, transparent 0%, transparent 32%, rgba(0,0,0,0.45) 47%, #000 62%, #000 100%)",
        WebkitMaskImage:
          "linear-gradient(90deg, transparent 0%, transparent 32%, rgba(0,0,0,0.45) 47%, #000 62%, #000 100%)",
      }}
    >
      <style>{`
        @keyframes zynq-packet-flow {
          from { stroke-dashoffset: 120; }
          to { stroke-dashoffset: 0; }
        }
      `}</style>

      {/* Base Static Etched Blueprint + Live CSS Signal Packets */}
      <svg
        viewBox="0 0 1180 440"
        preserveAspectRatio="xMaxYMid slice"
        className="absolute inset-0 h-full w-full"
        fill="none"
      >
        <g transform="translate(95, 0)">
          <ZynqDieBlueprintVectors variant="base" />

          {PULSE_LANES.map((lane, idx) => {
            const stroke = lane.tone === "gold" ? "#E5B869" : "#38BDF8";
            return (
              <path
                key={`pulse-${idx}`}
                d={lane.d}
                stroke={stroke}
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeDasharray="18 102"
                style={{
                  filter: `drop-shadow(0 0 6px ${stroke})`,
                  animation: `zynq-packet-flow ${lane.dur} linear infinite`,
                  animationDelay: lane.delay,
                  animationPlayState: pulsePaused ? "paused" : "running",
                }}
              />
            );
          })}
        </g>
      </svg>

      {/* Desktop 220px Copper/Gold Specular Sheen Overlay */}
      <div
        ref={specMaskRef}
        className="absolute inset-0 hidden opacity-0 transition-opacity duration-200 md:block"
        style={{
          maskImage:
            "radial-gradient(220px circle at var(--sx, -400px) var(--sy, -400px), #000 0%, rgba(0,0,0,0.45) 48%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(220px circle at var(--sx, -400px) var(--sy, -400px), #000 0%, rgba(0,0,0,0.45) 48%, transparent 100%)",
        }}
      >
        <svg
          viewBox="0 0 1180 440"
          preserveAspectRatio="xMaxYMid slice"
          className="h-full w-full"
          fill="none"
        >
          <g transform="translate(95, 0)">
            <ZynqDieBlueprintVectors variant="specular" />
          </g>
        </svg>
      </div>
    </div>
  );
}
