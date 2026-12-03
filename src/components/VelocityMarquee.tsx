"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const ITEMS = [
  "FPGA HARDWARE ACCELERATION",
  "WORKFLOW AUTOMATION",
  "CAUSAL & FORECASTING ML",
  "GROUNDED RAG SYSTEMS",
  "EMBEDDED SILICON TO CLOUD",
  "ZERO-LEAKAGE PIPELINES",
];

export default function VelocityMarquee() {
  const trackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    let xPercent = 0;
    let speed = 0.035;
    let targetBoost = 0;
    let rafId = 0;
    let isVisible = false;
    let isHidden = document.hidden;

    const st = ScrollTrigger.create({
      onUpdate: (self) => {
        const v = Math.abs(self.getVelocity());
        targetBoost = Math.min(0.28, v / 9000);
      },
    });

    const tick = () => {
      rafId = 0;
      if (!isVisible || isHidden) return;
      targetBoost *= 0.92;
      xPercent -= speed + targetBoost;
      if (xPercent <= -50) xPercent = 0;
      track.style.transform = `translate3d(${xPercent}%, 0, 0)`;
      rafId = requestAnimationFrame(tick);
    };

    const start = () => {
      if (!rafId && isVisible && !isHidden) {
        rafId = requestAnimationFrame(tick);
      }
    };
    const stop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
        if (isVisible && !isHidden) start();
        else stop();
      },
      { threshold: 0.01 }
    );
    if (trackRef.current?.parentElement) io.observe(trackRef.current.parentElement);

    const onVis = () => {
      isHidden = document.hidden;
      if (isVisible && !isHidden) start();
      else stop();
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      stop();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      st.kill();
    };
  }, []);

  return (
    <div className="relative z-20 -mt-12 overflow-hidden border-y border-white/[0.08] bg-[rgba(12,14,19,0.9)] py-3.5" data-hero-ticker="true" data-weight="heavy" data-tone="gold">
      <div ref={trackRef} className="flex w-max items-center gap-8 will-change-transform">
        {[...ITEMS, ...ITEMS, ...ITEMS, ...ITEMS].map((item, idx) => (
          <div key={`${item}-${idx}`} className="flex items-center gap-8">
            <span className="font-mono-tech text-xs tracking-[0.2em] text-[#F4F5F7]/80">
              {item}
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-[#E5B869]" />
          </div>
        ))}
      </div>
    </div>
  );
}
