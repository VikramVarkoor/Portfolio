"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

type DemoDomain = "taxi" | "grid";

interface DomainDemoSpec {
  id: DemoDomain;
  tabLabel: string;
  title: string;
  posterSrc: string;
  liveUrl: string;
  horizonLabel: string;
  maeDelta: string;
  baselineLabel: string;
}

const DEMO_TABS: Record<DemoDomain, DomainDemoSpec> = {
  taxi: {
    id: "taxi",
    tabLabel: "[ 01 // NYC TAXI · 30 ZONES ]",
    title: "NYC Taxi Demand Forecast Dashboard",
    posterSrc: "/forecast-taxi-poster.jpg",
    liveUrl: "https://forecast-harness.vercel.app",
    horizonLabel: "24H DAY-AHEAD · 28-DAY HOLDOUT · 30 ZONES",
    maeDelta: "-13.7% MAE",
    baselineLabel: "31.38 vs. 36.37 pickups/hr",
  },
  grid: {
    id: "grid",
    tabLabel: "[ 02 // EU POWER GRID · 10 ZONES ]",
    title: "EU Electricity Load Forecast Dashboard",
    posterSrc: "/forecast-grid-poster.jpg",
    liveUrl: "https://forecast-harness.vercel.app/elec.html",
    horizonLabel: "24H DAY-AHEAD · 28-DAY HOLDOUT · 10 COUNTRIES",
    maeDelta: "-44.3% MAE",
    baselineLabel: "423 MW vs. 759 MW baseline",
  },
};

function FallbackTelemetrySvg({ domain }: { domain: DemoDomain }) {
  const isTaxi = domain === "taxi";
  return (
    <svg viewBox="0 0 960 540" className="h-full w-full bg-[#060709]" fill="none">
      {[108, 216, 324, 432].map((y) => (
        <line key={y} x1="48" y1={y} x2="912" y2={y} stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
      ))}
      <path
        d={
          isTaxi
            ? "M 48 390 L 180 340 L 310 355 L 440 270 L 570 295 L 710 230 L 912 260"
            : "M 48 410 L 180 360 L 310 382 L 440 310 L 570 330 L 710 275 L 912 298"
        }
        stroke="rgba(138,144,158,0.45)"
        strokeWidth="2.5"
        strokeDasharray="8 6"
      />
      <path
        d={
          isTaxi
            ? "M 48 392 L 180 318 L 310 332 L 440 220 L 570 245 L 710 165 L 912 188"
            : "M 48 412 L 180 305 L 310 322 L 440 205 L 570 218 L 710 142 L 912 156"
        }
        stroke="#38BDF8"
        strokeWidth="3.2"
      />
      <line x1="650" y1="64" x2="650" y2="476" stroke="#E5B869" strokeWidth="1.5" strokeDasharray="5 5" />
      <text x="664" y="92" fill="#E5B869" fontSize="14" fontFamily="var(--font-geist-mono), monospace">
        28-DAY LOCKED HOLDOUT
      </text>
    </svg>
  );
}

/**
 * Dual Live Demo Bay for 02 / Forecast Harness inside a calibrated
 * corner-bracket test-bench chassis with horizontal slit clip-path reveal.
 */
export default function ForecastLiveDemoBay() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const clipRef = useRef<HTMLDivElement | null>(null);
  const topLaserRef = useRef<HTMLDivElement | null>(null);
  const bottomLaserRef = useRef<HTMLDivElement | null>(null);

  const [activeDomain, setActiveDomain] = useState<DemoDomain>("taxi");
  const [imgFailed, setImgFailed] = useState<Record<DemoDomain, boolean>>({
    taxi: false,
    grid: false,
  });

  const activeSpec = DEMO_TABS[activeDomain];

  useEffect(() => {
    const root = rootRef.current;
    const clip = clipRef.current;
    const topLaser = topLaserRef.current;
    const bottomLaser = bottomLaserRef.current;
    if (!root || !clip || !topLaser || !bottomLaser) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ctx = gsap.context(() => {
      if (reduced) {
        gsap.set(clip, { clipPath: "inset(0% 0% 0% 0%)" });
        gsap.set([topLaser, bottomLaser], { opacity: 0 });
        return;
      }

      gsap.set(clip, { clipPath: "inset(48% 0% 48% 0%)" });
      gsap.set(topLaser, { top: "48%", opacity: 0 });
      gsap.set(bottomLaser, { bottom: "48%", opacity: 0 });

      ScrollTrigger.create({
        trigger: root,
        start: "top 52%",
        once: true,
        refreshPriority: -1,
        onEnter: () => {
          const tl = gsap.timeline();
          tl.to(
            clip,
            { clipPath: "inset(0% 0% 0% 0%)", duration: 0.85, ease: "expo.out" },
            0
          )
            .fromTo(
              topLaser,
              { top: "48%", opacity: 0.95 },
              { top: "0%", duration: 0.85, ease: "expo.out" },
              0
            )
            .fromTo(
              bottomLaser,
              { bottom: "48%", opacity: 0.95 },
              { bottom: "0%", duration: 0.85, ease: "expo.out" },
              0
            )
            .to([topLaser, bottomLaser], { opacity: 0, duration: 0.22 }, 0.7);
        },
      });
    }, root);

    const raf = requestAnimationFrame(() => ScrollTrigger.refresh());
    const timer = window.setTimeout(() => ScrollTrigger.refresh(), 220);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      ctx.revert();
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className="relative rounded-[2px] border border-white/[0.08] bg-[rgba(12,14,19,0.9)] p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] sm:p-3"
    >
      {/* 12px L-shaped test-bench corner bracket ticks */}
      <span aria-hidden="true" className="pointer-events-none absolute top-0 left-0 z-30 h-3 w-3 border-t border-l border-white/[0.28]" />
      <span aria-hidden="true" className="pointer-events-none absolute top-0 right-0 z-30 h-3 w-3 border-t border-r border-white/[0.28]" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 z-30 h-3 w-3 border-b border-l border-white/[0.28]" />
      <span aria-hidden="true" className="pointer-events-none absolute right-0 bottom-0 z-30 h-3 w-3 border-r border-b border-white/[0.28]" />

      {/* Flush Top-Rail Switcher Tabs */}
      <div className="mb-2 grid grid-cols-1 gap-px border border-white/[0.08] bg-white/[0.08] sm:mb-3 sm:grid-cols-2">
        {(["taxi", "grid"] as const).map((domainKey) => {
          const item = DEMO_TABS[domainKey];
          const isActive = activeDomain === domainKey;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveDomain(domainKey)}
              className={`px-4 py-2.5 text-left font-mono text-[11px] font-semibold tracking-[0.08em] transition-colors ${
                isActive
                  ? "bg-[#0C0E13] text-[#38BDF8]"
                  : "bg-[#060709] text-[#8A909E] hover:text-[#F4F5F7]"
              }`}
            >
              {item.tabLabel}
            </button>
          );
        })}
      </div>

      {/* Unobstructed Poster / Preview Container */}
      <div className="relative aspect-video w-full overflow-hidden border border-white/[0.08] bg-[#060709]">
        <div
          ref={clipRef}
          className="relative h-full w-full overflow-hidden"
          style={{ clipPath: "inset(48% 0% 48% 0%)" }}
        >
          {imgFailed[activeDomain] ? (
            <FallbackTelemetrySvg domain={activeDomain} />
          ) : (
            <img
              src={activeSpec.posterSrc}
              alt={activeSpec.title}
              onError={() =>
                setImgFailed((prev) => ({ ...prev, [activeDomain]: true }))
              }
              className="h-full w-full object-cover object-top"
            />
          )}

          <a
            href={activeSpec.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute right-4 bottom-4 z-10 inline-flex items-center gap-2 rounded-[2px] border border-[#38BDF8]/70 bg-[#0C0E13]/95 px-3.5 py-2 font-mono text-[11px] font-semibold tracking-[0.08em] text-[#38BDF8] backdrop-blur-md transition-colors hover:bg-[#38BDF8] hover:text-[#060709]"
          >
            <span>[ LAUNCH LIVE DEMO ↗ ]</span>
          </a>
        </div>

        {/* 1px Cyan Slit Laser Edges */}
        <div
          ref={topLaserRef}
          aria-hidden="true"
          style={{ backgroundColor: "#38BDF8", boxShadow: "0 0 12px #38BDF8" }}
          className="pointer-events-none absolute right-0 left-0 z-20 h-[1px] opacity-0"
        />
        <div
          ref={bottomLaserRef}
          aria-hidden="true"
          style={{ backgroundColor: "#38BDF8", boxShadow: "0 0 12px #38BDF8" }}
          className="pointer-events-none absolute right-0 left-0 z-20 h-[1px] opacity-0"
        />
      </div>

      {/* Flush Bottom Instrument Caption Bar */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-[#0C0E13] px-3 py-2.5 font-mono text-[11px] tabular-nums tracking-[0.1em] sm:mt-3">
        <span className="text-[#38BDF8]">{activeSpec.horizonLabel}</span>
        <div className="flex items-center gap-4">
          <span className="text-[#8A909E]">{activeSpec.baselineLabel}</span>
          <span className="font-semibold text-[#E5B869]">{activeSpec.maeDelta}</span>
        </div>
      </div>
    </div>
  );
}
