"use client";

import { useEffect, useRef } from "react";
import { subscribeScroll } from "@/lib/scrollStore";

export default function AmbientBackground() {
  const goldRef = useRef<HTMLDivElement | null>(null);
  const cyanRef = useRef<HTMLDivElement | null>(null);
  const cursorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const unsub = subscribeScroll(({ scrollY, docHeight, vh }) => {
      const progress = Math.min(1, Math.max(0, scrollY / Math.max(1, docHeight - vh)));
      if (goldRef.current) {
        goldRef.current.style.transform = `translate3d(-50%, ${progress * 140}px, 0)`;
      }
      if (cyanRef.current) {
        cyanRef.current.style.transform = `translate3d(0, ${-progress * 120}px, 0)`;
      }
    });

    let raf = 0;
    let mx = -9999;
    let my = -9999;
    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        if (cursorRef.current) {
          cursorRef.current.style.transform = `translate3d(${mx - 240}px, ${my - 240}px, 0)`;
        }
      });
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      unsub();
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <div
        ref={goldRef}
        className="absolute -top-32 left-1/2 h-[760px] w-[760px] -translate-x-1/2 rounded-full will-change-transform"
        style={{
          background:
            "radial-gradient(circle, rgba(229, 184, 105, 0.14) 0%, rgba(229, 184, 105, 0.04) 42%, rgba(6, 7, 9, 0) 72%)",
        }}
      />
      <div
        ref={cyanRef}
        className="absolute -bottom-32 -left-24 h-[700px] w-[700px] rounded-full will-change-transform"
        style={{
          background:
            "radial-gradient(circle, rgba(56, 189, 248, 0.11) 0%, rgba(56, 189, 248, 0.03) 45%, rgba(6, 7, 9, 0) 72%)",
        }}
      />
      <div
        ref={cursorRef}
        className="hidden h-[480px] w-[480px] rounded-full will-change-transform md:block"
        style={{
          transform: "translate3d(-9999px, -9999px, 0)",
          background:
            "radial-gradient(circle, rgba(229, 184, 105, 0.07) 0%, rgba(56, 189, 248, 0.03) 40%, rgba(6, 7, 9, 0) 70%)",
        }}
      />
    </div>
  );
}
