"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import gsap from "gsap";

export interface ForecastHeroBackdropProps {
  stageRef: RefObject<HTMLDivElement | null>;
  onOriginChange?: (active: boolean) => void;
}

function evalWaveY(nx: number, h: number, phase: number): number {
  const base = h * 0.54;
  const amp = h * 0.16;
  return (
    base -
    (Math.sin(nx * Math.PI * 3.4 + phase) * 0.55 +
      Math.cos(nx * Math.PI * 6.8 - phase * 0.7) * 0.28 +
      Math.sin(nx * Math.PI * 1.3 + 0.5) * 0.17) *
      amp
  );
}

/**
 * Live Temporal Forecast Hero Backdrop:
 * Multi-horizon Signal Cyan time-series ribbon with confidence interval band
 * and interactive Silicon Gold Origin Cutoff (T_0) hairline on desktop.
 */
export default function ForecastHeroBackdrop({
  stageRef,
  onOriginChange,
}: ForecastHeroBackdropProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const originCbRef = useRef(onOriginChange);
  originCbRef.current = onOriginChange;

  const [mobilePulsePaused, setMobilePulsePaused] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!root || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId: number | null = null;
    let isVisible = true;
    let isDocHidden = document.hidden;
    let isDesktop = false;
    let isReduced = false;

    let width = 1;
    let height = 1;
    let dpr = 1;

    const origin = {
      active: false,
      targetNormX: 0.68,
      normX: 0.68,
    };

    const syncMobilePause = () => {
      setMobilePulsePaused(!isVisible || isDocHidden);
    };

    const resize = () => {
      const rect = root.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      const maxDpr = isDesktop ? 2 : 1.25;
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    const drawFrame = (timeSec: number) => {
      if (!isDesktop) return;

      const phase = isReduced ? 0.6 : timeSec * 0.45;
      const restNorm = 0.68;
      const desired = origin.active ? origin.targetNormX : restNorm;
      origin.normX += (desired - origin.normX) * 0.14;

      const cutoffX = origin.normX * width;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // 1. Horizontal calibration gridlines
      ctx.strokeStyle = "rgba(255,255,255,0.05)";
      ctx.lineWidth = 1;
      for (let i = 1; i <= 5; i++) {
        const gy = (height * i) / 6;
        ctx.beginPath();
        ctx.moveTo(width * 0.25, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      const startX = width * 0.28;
      const step = 4;

      // 2. Translucent Signal Cyan confidence interval band right of T_0
      ctx.save();
      ctx.beginPath();
      for (let x = cutoffX; x <= width; x += step) {
        const nx = x / width;
        const horizon = (x - cutoffX) / Math.max(1, width - cutoffX);
        const spread = (8 + horizon * 34) * (height / 360);
        const y = evalWaveY(nx, height, phase) - spread;
        if (x === cutoffX) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let x = width; x >= cutoffX; x -= step) {
        const nx = x / width;
        const horizon = (x - cutoffX) / Math.max(1, width - cutoffX);
        const spread = (8 + horizon * 34) * (height / 360);
        const y = evalWaveY(nx, height, phase) + spread;
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      const bandGrad = ctx.createLinearGradient(cutoffX, 0, width, 0);
      bandGrad.addColorStop(0, "rgba(56,189,248,0.18)");
      bandGrad.addColorStop(1, "rgba(56,189,248,0.03)");
      ctx.fillStyle = bandGrad;
      ctx.fill();
      ctx.restore();

      // 3. Subtle under-fill left of T_0 (observed history)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(startX, height * 0.85);
      for (let x = startX; x <= cutoffX; x += step) {
        ctx.lineTo(x, evalWaveY(x / width, height, phase));
      }
      ctx.lineTo(cutoffX, evalWaveY(cutoffX / width, height, phase));
      ctx.lineTo(cutoffX, height * 0.85);
      ctx.closePath();
      const histGrad = ctx.createLinearGradient(0, height * 0.3, 0, height * 0.85);
      histGrad.addColorStop(0, "rgba(56,189,248,0.12)");
      histGrad.addColorStop(1, "rgba(56,189,248,0)");
      ctx.fillStyle = histGrad;
      ctx.fill();
      ctx.restore();

      // 4. Observed Cyan line (left of T_0)
      ctx.save();
      ctx.strokeStyle = "rgba(56,189,248,0.72)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = startX; x <= cutoffX; x += step) {
        const y = evalWaveY(x / width, height, phase);
        if (x === startX) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineTo(cutoffX, evalWaveY(cutoffX / width, height, phase));
      ctx.stroke();
      ctx.restore();

      // 5. Multi-step dashed forecast horizon (right of T_0)
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = "rgba(56,189,248,0.62)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let x = cutoffX; x <= width; x += step) {
        const y = evalWaveY(x / width, height, phase);
        if (x === cutoffX) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      // 6. Silicon Gold Origin Cutoff (T_0) vertical hairline + intersection node
      const cutoffY = evalWaveY(cutoffX / width, height, phase);
      ctx.save();
      ctx.strokeStyle = origin.active
        ? "rgba(229,184,105,0.9)"
        : "rgba(229,184,105,0.55)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(cutoffX, 0);
      ctx.lineTo(cutoffX, height);
      ctx.stroke();

      ctx.shadowBlur = 10;
      ctx.shadowColor = "rgba(229,184,105,0.85)";
      ctx.fillStyle = "#E5B869";
      ctx.beginPath();
      ctx.arc(cutoffX, cutoffY, 3.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.font = "600 10px var(--font-geist-mono), monospace";
      ctx.fillStyle = "#E5B869";
      ctx.fillText("T_0", Math.min(width - 28, cutoffX + 7), Math.max(16, cutoffY - 10));
      ctx.restore();
    };

    const tick = (now: number) => {
      rafId = null;
      if (!isVisible || isDocHidden || !isDesktop || isReduced) return;
      drawFrame(now / 1000);
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!isDesktop || !isVisible || isDocHidden) return;
      if (isReduced) {
        drawFrame(0);
        return;
      }
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = root.getBoundingClientRect();
      const norm = (e.clientX - rect.left) / Math.max(1, rect.width);
      origin.targetNormX = Math.max(0.38, Math.min(0.94, norm));
      if (!origin.active) {
        origin.active = true;
        originCbRef.current?.(true);
      }
    };

    const onPointerLeave = () => {
      origin.active = false;
      originCbRef.current?.(false);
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
        isDesktop = Boolean(cond.desktop);
        isReduced = Boolean(cond.reduced);
        resize();

        const listenTarget = stage ?? root;
        if (isDesktop && !isReduced) {
          listenTarget.addEventListener("pointermove", onPointerMove, { passive: true });
          listenTarget.addEventListener("pointerleave", onPointerLeave, { passive: true });
          startLoop();
        } else if (isDesktop && isReduced) {
          stopLoop();
          drawFrame(0);
        } else {
          stopLoop();
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }

        return () => {
          listenTarget.removeEventListener("pointermove", onPointerMove);
          listenTarget.removeEventListener("pointerleave", onPointerLeave);
          stopLoop();
        };
      }
    );

    const ro = new ResizeObserver(() => {
      resize();
      if (isDesktop && isReduced) drawFrame(0);
    });
    ro.observe(root);

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        syncMobilePause();
        if (isVisible) startLoop();
        else stopLoop();
      },
      { threshold: 0.02 }
    );
    io.observe(root);

    const onVisibility = () => {
      isDocHidden = document.hidden;
      syncMobilePause();
      if (isDocHidden) stopLoop();
      else startLoop();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stopLoop();
      mm.revert();
      ro.disconnect();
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
          "radial-gradient(ellipse 78% 90% at 72% 48%, #000 22%, rgba(0,0,0,0.6) 54%, transparent 90%)",
        WebkitMaskImage:
          "radial-gradient(ellipse 78% 90% at 72% 48%, #000 22%, rgba(0,0,0,0.6) 54%, transparent 90%)",
      }}
    >
      <style>{`
        @keyframes forecast-svg-pulse {
          from { stroke-dashoffset: 44; }
          to { stroke-dashoffset: 0; }
        }
      `}</style>

      {/* Mobile Fallback Static Time-Series Ribbon + Fixed T_0 Cutoff */}
      <svg
        viewBox="0 0 1000 420"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full md:hidden"
        fill="none"
      >
        {[84, 168, 252, 336].map((y) => (
          <line
            key={y}
            x1="200"
            y1={y}
            x2="1000"
            y2={y}
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="1"
          />
        ))}
        <path
          d="M 680 182 L 760 144 L 840 162 L 920 112 L 1000 128 L 1000 222 L 920 202 L 840 232 L 760 206 L 680 198 Z"
          fill="rgba(56,189,248,0.12)"
        />
        <path
          d="M 280 236 C 360 170, 440 264, 520 202 C 580 156, 630 218, 680 190"
          stroke="rgba(56,189,248,0.68)"
          strokeWidth="2"
        />
        <path
          d="M 680 190 C 750 154, 830 210, 910 156 C 950 134, 975 148, 1000 164"
          stroke="#38BDF8"
          strokeWidth="1.8"
          strokeDasharray="6 5"
          style={{
            animation: "forecast-svg-pulse 2.2s linear infinite",
            animationPlayState: mobilePulsePaused ? "paused" : "running",
          }}
        />
        <line x1="680" y1="0" x2="680" y2="420" stroke="rgba(229,184,105,0.65)" strokeWidth="1.2" />
        <circle cx="680" cy="190" r="3.5" fill="#E5B869" />
      </svg>

      {/* Desktop 2D Canvas */}
      <canvas ref={canvasRef} className="hidden h-full w-full md:block" />
    </div>
  );
}
