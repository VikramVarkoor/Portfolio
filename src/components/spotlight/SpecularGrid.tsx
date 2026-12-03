"use client";

import {
  useCallback,
  useEffect,
  useRef,
  type MutableRefObject,
  type ReactNode,
} from "react";

export interface SpecularGridProps {
  children: ReactNode;
  accent: "gold" | "cyan";
  className?: string;
  containerRef?: MutableRefObject<HTMLDivElement | null>;
}

/**
 * Machined Specular Border Tracking wrapper.
 * Renders a p-px / gap-px grid where a desktop-only, rAF-throttled radial gradient
 * illuminates only the 1px outer and inner aluminum seams beneath opaque #0C0E13 cells,
 * paired with a subtle ~3.5% surface sheen and zero React re-renders on pointermove.
 */
export default function SpecularGrid({
  children,
  accent,
  className = "",
  containerRef,
}: SpecularGridProps) {
  const gridRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);

  const setMergedRef = useCallback(
    (node: HTMLDivElement | null) => {
      gridRef.current = node;
      if (containerRef) {
        containerRef.current = node;
      }
    },
    [containerRef]
  );

  useEffect(() => {
    const grid = gridRef.current;
    const glow = glowRef.current;
    const sheen = sheenRef.current;
    if (!grid || !glow || !sheen) return;

    const mq = window.matchMedia("(min-width: 768px) and (pointer: fine)");
    let rafId = 0;
    let lastX = 0;
    let lastY = 0;
    let attached = false;

    const flushCoords = () => {
      rafId = 0;
      const rect = grid.getBoundingClientRect();
      const mx = `${lastX - rect.left}px`;
      const my = `${lastY - rect.top}px`;
      grid.style.setProperty("--mx", mx);
      grid.style.setProperty("--my", my);
      glow.style.opacity = "1";
      sheen.style.opacity = "1";
    };

    const onPointerMove = (e: PointerEvent) => {
      lastX = e.clientX;
      lastY = e.clientY;
      if (!rafId) {
        rafId = window.requestAnimationFrame(flushCoords);
      }
    };

    const onPointerLeave = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      glow.style.opacity = "0";
      sheen.style.opacity = "0";
    };

    const attach = () => {
      if (attached) return;
      grid.addEventListener("pointermove", onPointerMove, { passive: true });
      grid.addEventListener("pointerleave", onPointerLeave, { passive: true });
      attached = true;
    };

    const detach = () => {
      if (!attached) return;
      grid.removeEventListener("pointermove", onPointerMove);
      grid.removeEventListener("pointerleave", onPointerLeave);
      attached = false;
      onPointerLeave();
    };

    const sync = () => {
      if (mq.matches) attach();
      else detach();
    };

    sync();

    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", sync);
      return () => {
        mq.removeEventListener("change", sync);
        detach();
      };
    }

    mq.addListener(sync);
    return () => {
      mq.removeListener(sync);
      detach();
    };
  }, []);

  const seamAccent =
    accent === "gold" ? "rgba(229,184,105,0.24)" : "rgba(56,189,248,0.26)";
  const sheenAccent =
    accent === "gold" ? "rgba(229,184,105,0.038)" : "rgba(56,189,248,0.038)";

  return (
    <div
      ref={setMergedRef}
      data-specular-grid
      data-specular-accent={accent}
      className={`relative grid gap-px overflow-hidden bg-white/[0.08] p-px [&>*:not([data-specular-layer])]:relative [&>*:not([data-specular-layer])]:z-[1] ${className}`}
    >
      {/* Underlying 1px seam light layer */}
      <div
        ref={glowRef}
        data-specular-layer
        data-specular-glow
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-200"
        style={{
          background: `radial-gradient(280px circle at var(--mx, -999px) var(--my, -999px), rgba(255,255,255,0.42), ${seamAccent} 40%, transparent 72%)`,
        }}
      />

      {children}

      {/* Subtle 3.8% metallic surface sheen layer */}
      <div
        ref={sheenRef}
        data-specular-layer
        data-specular-sheen
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[2] opacity-0 transition-opacity duration-200"
        style={{
          background: `radial-gradient(240px circle at var(--mx, -999px) var(--my, -999px), ${sheenAccent}, transparent 65%)`,
        }}
      />
    </div>
  );
}
