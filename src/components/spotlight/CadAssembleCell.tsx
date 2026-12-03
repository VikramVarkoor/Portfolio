"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export interface CadAssembleCellProps {
  children: ReactNode;
  accentHex: string;
  index: number;
  immediate?: boolean;
  className?: string;
}

/**
 * Lightweight desktop-only CAD micro-assembly entrance for flush blueprint grid cells.
 * Renders a fleeting dashed wireframe border, crop marks, dimension tag, and fast
 * top-edge crosshair zip (~500ms, one-shot), then clears all overlay nodes cleanly.
 * Mobile (<768px) and reduced-motion bypass directly to immediate crisp rendering.
 */
export default function CadAssembleCell({
  children,
  accentHex,
  index,
  immediate = false,
  className = "",
}: CadAssembleCellProps) {
  const cellRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const crosshairRef = useRef<HTMLSpanElement | null>(null);
  const topBeamRef = useRef<HTMLSpanElement | null>(null);
  const dimTagRef = useRef<HTMLSpanElement | null>(null);

  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add(
      "(min-width: 768px) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
      () => {
        setIsDesktop(true);
        return () => setIsDesktop(false);
      }
    );
    return () => mm.revert();
  }, []);

  useEffect(() => {
    if (!isDesktop) return;
    const cell = cellRef.current;
    const content = contentRef.current;
    const overlay = overlayRef.current;
    const crosshair = crosshairRef.current;
    const beam = topBeamRef.current;
    const dimTag = dimTagRef.current;
    if (!cell || !content || !overlay || !crosshair || !beam) return;

    const rect = cell.getBoundingClientRect();
    if (dimTag) {
      dimTag.textContent = `${Math.round(rect.width)}×${Math.round(rect.height)}`;
    }

    const play = () => {
      const tl = gsap.timeline({ delay: index * 0.1 });

      // Stage 1: Blueprint overlay + dim tag appear, crosshair zips across top-right corner
      tl.set(overlay, { display: "block", opacity: 0.95 }, 0)
        .fromTo(
          crosshair,
          { left: "0%", opacity: 1 },
          { left: "96%", opacity: 1, duration: 0.3, ease: "power2.inOut" },
          0
        )
        .fromTo(
          beam,
          { scaleX: 0, opacity: 1 },
          { scaleX: 1, opacity: 1, duration: 0.3, ease: "power2.inOut" },
          0
        )
        // Stage 2 (~300ms): Snap outline into solid obsidian surface, unlock copy & clear overlays (~550ms total)
        .fromTo(
          content,
          { opacity: 0, y: 6 },
          {
            opacity: 1,
            y: 0,
            duration: 0.25,
            ease: "power3.out",
            clearProps: "transform,willChange",
          },
          0.3
        )
        .to(beam, { opacity: 0, duration: 0.22, ease: "power2.out" }, 0.33)
        .to(crosshair, { opacity: 0, duration: 0.16, ease: "power2.out" }, 0.3)
        .to(
          overlay,
          {
            opacity: 0,
            duration: 0.22,
            ease: "power2.out",
            onComplete: () => {
              gsap.set(overlay, { display: "none" });
            },
          },
          0.33
        );
    };

    const ctx = gsap.context(() => {
      gsap.set(content, { opacity: 0, y: 6, willChange: "transform, opacity" });

      if (immediate) {
        play();
      } else {
        ScrollTrigger.create({
          trigger: cell,
          start: "top 74%",
          once: true,
          refreshPriority: -1,
          onEnter: play,
        });
      }
    }, cell);

    const raf = requestAnimationFrame(() => ScrollTrigger.refresh());
    const timer = window.setTimeout(() => ScrollTrigger.refresh(), 220);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      ctx.revert();
    };
  }, [isDesktop, index, immediate]);

  return (
    <div ref={cellRef} className={`group relative ${className}`}>
      {/* Preserved Desktop Hover 2px Top Beam */}
      <span
        aria-hidden="true"
        style={{ backgroundColor: accentHex }}
        className="pointer-events-none absolute top-0 right-0 left-0 z-10 h-[2px] opacity-0 transition-opacity duration-200 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
      />

      {/* Inner Cell Content */}
      <div ref={contentRef}>{children}</div>

      {/* Fleeting Desktop CAD Blueprint Overlay (Cleared after 500ms) */}
      {isDesktop && (
        <div
          ref={overlayRef}
          aria-hidden="true"
          style={{ display: "none" }}
          className="pointer-events-none absolute inset-0 z-20"
        >
          {/* Dashed wireframe border inset */}
          <div
            style={{ borderColor: `${accentHex}55` }}
            className="absolute inset-1.5 border border-dashed"
          />

          {/* Tiny CAD corner crop marks (+) */}
          <span className="absolute top-1 left-1.5 font-mono text-[9px] leading-none text-white/35">
            +
          </span>
          <span className="absolute top-1 right-1.5 font-mono text-[9px] leading-none text-white/35">
            +
          </span>
          <span className="absolute bottom-1 left-1.5 font-mono text-[9px] leading-none text-white/35">
            +
          </span>
          <span className="absolute right-1.5 bottom-1 font-mono text-[9px] leading-none text-white/35">
            +
          </span>

          {/* Fleeting pixel dimension stamp */}
          <span
            ref={dimTagRef}
            style={{ color: accentHex }}
            className="absolute right-2.5 bottom-2 font-mono text-[9px] tabular-nums tracking-[0.06em]"
          />

          {/* Brief 1px specular top zip beam & crosshair */}
          <span
            ref={topBeamRef}
            style={{ backgroundColor: accentHex, transform: "scaleX(0)" }}
            className="absolute top-0 right-0 left-0 h-[1px] origin-left"
          />
          <span
            ref={crosshairRef}
            style={{
              borderColor: accentHex,
              backgroundColor: accentHex,
            }}
            className="absolute -top-[3px] h-1.5 w-1.5 border"
          />
        </div>
      )}
    </div>
  );
}
