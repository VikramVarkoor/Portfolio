"use client";

import { useEffect, useRef } from "react";

interface ArchiveBackdropProps {
  accent: "gold" | "cyan";
  index: string;
}

export default function ArchiveBackdrop({ accent, index }: ArchiveBackdropProps) {
  const auraRef = useRef<HTMLDivElement>(null);
  const rgb = accent === "gold" ? "229, 184, 105" : "56, 189, 248";

  useEffect(() => {
    const auraEl = auraRef.current;
    if (!auraEl) return;

    const desktopPointerQuery = window.matchMedia(
      "(min-width: 768px) and (pointer: fine)"
    );
    const reducedMotionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    if (!desktopPointerQuery.matches || reducedMotionQuery.matches) {
      auraEl.style.opacity = "0";
      return;
    }

    let rafId = 0;
    let latestX = 0;
    let latestY = 0;
    let active = false;

    const commitPosition = () => {
      rafId = 0;
      auraEl.style.setProperty("--ax", `${latestX}px`);
      auraEl.style.setProperty("--ay", `${latestY}px`);
      if (!active) {
        active = true;
        auraEl.style.opacity = "1";
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      latestX = e.clientX;
      latestY = e.clientY;
      if (!rafId) {
        rafId = window.requestAnimationFrame(commitPosition);
      }
    };

    const hideAura = () => {
      active = false;
      auraEl.style.opacity = "0";
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("pointerleave", hideAura, { passive: true });
    window.addEventListener("blur", hideAura, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("pointerleave", hideAura);
      window.removeEventListener("blur", hideAura);
    };
  }, [accent]);

  return (
    <div
      aria-hidden="true"
      data-archive-backdrop="true"
      data-archive-accent={accent}
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#060709]"
    >
      {/* 1. Domain-tinted volumetric radial glows */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `
            radial-gradient(62% 48% at 22% 8%, rgba(${rgb}, 0.095) 0%, rgba(${rgb}, 0.025) 45%, transparent 78%),
            radial-gradient(50% 42% at 86% 86%, rgba(${rgb}, 0.065) 0%, rgba(${rgb}, 0.015) 48%, transparent 80%)
          `,
        }}
      />

      {/* 2. Architectural 48px blueprint coordinate grid with soft radial spotlight mask */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(255, 255, 255, 0.032) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255, 255, 255, 0.032) 1px, transparent 1px)
          `,
          backgroundSize: "48px 48px",
          maskImage:
            "radial-gradient(ellipse 80% 72% at 50% 28%, #000 30%, rgba(0,0,0,0.45) 68%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 80% 72% at 50% 28%, #000 30%, rgba(0,0,0,0.45) 68%, transparent 100%)",
        }}
      />

      {/* 3. Subtle calibration scan-hairline across upper telemetry horizon */}
      <div
        className="absolute top-[148px] left-0 right-0 h-px"
        style={{
          backgroundImage: `linear-gradient(to right, transparent 0%, rgba(${rgb}, 0.22) 28%, rgba(255, 255, 255, 0.08) 55%, rgba(${rgb}, 0.14) 78%, transparent 100%)`,
        }}
      />

      {/* 4. Faint oversized Geist Mono watermark index */}
      <span className="absolute -top-4 right-4 sm:right-10 font-mono text-[clamp(8rem,22vw,18rem)] font-semibold leading-none tracking-[-0.06em] text-white/[0.035] select-none tabular-nums">
        {index}
      </span>

      {/* 5. Desktop-only ambient pointer aura (rAF-driven CSS vars --ax / --ay) */}
      <div
        ref={auraRef}
        data-archive-aura="true"
        className="absolute inset-0 opacity-0 transition-opacity duration-500"
        style={{
          backgroundImage: `radial-gradient(520px circle at var(--ax, 50%) var(--ay, 18%), rgba(${rgb}, 0.085), rgba(${rgb}, 0.022) 40%, transparent 72%)`,
        }}
      />
    </div>
  );
}
