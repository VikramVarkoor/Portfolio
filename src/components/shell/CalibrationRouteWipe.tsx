"use client";

import type { RefObject } from "react";

export interface WipeVisualState {
  active: boolean;
  label: string;
  accent: "gold" | "cyan";
  phase: "idle" | "in" | "hold" | "out";
}

interface CalibrationRouteWipeProps {
  wipeState: WipeVisualState;
  isDesktop: boolean;
  curtainRef: RefObject<HTMLDivElement | null>;
  beamRef: RefObject<HTMLDivElement | null>;
  tagRef: RefObject<HTMLDivElement | null>;
}

export default function CalibrationRouteWipe({
  wipeState,
  isDesktop,
  curtainRef,
  beamRef,
  tagRef,
}: CalibrationRouteWipeProps) {
  const accentHex = wipeState.accent === "gold" ? "#E5B869" : "#38BDF8";

  return (
    <div
      data-calibration-wipe
      data-route-wipe-state={wipeState.phase}
      aria-hidden={!wipeState.active}
      className={`fixed inset-0 z-[90] overflow-hidden ${
        wipeState.active
          ? "pointer-events-auto visible"
          : "pointer-events-none invisible"
      }`}
    >
      {/* Solid #060709 Hardware Curtain (GSAP owns clipPath/transform/opacity) */}
      <div
        ref={curtainRef}
        className="absolute inset-0 bg-[#060709]"
      >
        {/* Subtle 48px CAD Grid inside Wipe Curtain */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.028) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.028) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
      </div>

      {/* Leading 2px Scanline Beam */}
      <div
        ref={beamRef}
        aria-hidden="true"
        className={
          isDesktop
            ? "pointer-events-none absolute top-0 bottom-0 left-0 w-[2px]"
            : "pointer-events-none absolute right-0 left-0 top-0 h-[2px]"
        }
        style={{
          backgroundColor: accentHex,
          boxShadow: `0 0 18px 2px ${accentHex}`,
        }}
      />

      {/* Center Calibration Tag */}
      <div className="pointer-events-none relative z-10 flex h-full w-full items-center justify-center px-4">
        <div
          ref={tagRef}
          className="inline-flex items-center gap-3 border border-white/[0.14] bg-[#0C0E13]/95 px-4 py-2 font-mono text-xs tracking-[0.16em] text-[#F4F5F7]"
        >
          <span
            className="h-2 w-2 animate-pulse rounded-full"
            style={{
              backgroundColor: accentHex,
              boxShadow: `0 0 10px ${accentHex}`,
            }}
          />
          <span>HANDOFF // {wipeState.label}</span>
        </div>
      </div>
    </div>
  );
}
