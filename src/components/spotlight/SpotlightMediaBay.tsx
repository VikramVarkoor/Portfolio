"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export interface SpotlightMediaBayProps {
  videoSrc: string;
  posterSrc: string;
  title: string;
  caption: string;
  mediaMeta?: string;
  accent?: "gold" | "cyan";
  playLabel?: string;
  liveUrl?: string;
  liveLabel?: string;
}

/**
 * Calibrated hardware test-bench media chassis with GPU-composited horizontal
 * slit clip-path reveal, corner bracket ticks, strict preload="none", and
 * unobstructed poster surface.
 */
export default function SpotlightMediaBay({
  videoSrc,
  posterSrc,
  title,
  caption,
  mediaMeta = "1080P · ON-DEMAND",
  accent = "gold",
  playLabel,
  liveUrl,
  liveLabel = "Launch Live App",
}: SpotlightMediaBayProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const clipRef = useRef<HTMLDivElement | null>(null);
  const topLaserRef = useRef<HTMLDivElement | null>(null);
  const bottomLaserRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const accentHex = accent === "gold" ? "#E5B869" : "#38BDF8";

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
            {
              clipPath: "inset(0% 0% 0% 0%)",
              duration: 0.85,
              ease: "expo.out",
            },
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
            .to(
              [topLaser, bottomLaser],
              { opacity: 0, duration: 0.22, ease: "power2.out" },
              0.7
            );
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

  const handlePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    setIsPlaying(true);
    void video.play().catch(() => {
      setIsPlaying(false);
    });
  };

  return (
    <div
      ref={rootRef}
      className="relative rounded-[2px] border border-white/[0.08] bg-[rgba(12,14,19,0.9)] p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] sm:p-3"
    >
      {/* 12px L-shaped test-bench corner bracket ticks */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 z-30 h-3 w-3 border-t border-l border-white/[0.28]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 z-30 h-3 w-3 border-t border-r border-white/[0.28]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 z-30 h-3 w-3 border-b border-l border-white/[0.28]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-0 z-30 h-3 w-3 border-r border-b border-white/[0.28]"
      />

      <div className="relative aspect-video w-full overflow-hidden border border-white/[0.08] bg-[#060709]">
        <div
          ref={clipRef}
          className="relative h-full w-full overflow-hidden"
          style={{ clipPath: "inset(48% 0% 48% 0%)" }}
        >
          <video
            ref={videoRef}
            src={videoSrc}
            poster={posterSrc}
            preload="none"
            controls={isPlaying}
            playsInline
            aria-label={`${title} hardware demo video`}
            onEnded={() => setIsPlaying(false)}
            className="h-full w-full object-cover"
          />

          {!isPlaying && (
            <button
              type="button"
              onClick={handlePlay}
              aria-label={`Play ${title} demo`}
              style={{
                borderColor: `${accentHex}88`,
                color: accentHex,
              }}
              className="absolute right-4 bottom-4 z-10 inline-flex items-center gap-2 rounded-[2px] border bg-[#0C0E13]/90 px-3.5 py-2 font-mono text-[11px] font-semibold tracking-[0.08em] backdrop-blur-md transition-colors hover:bg-[#0C0E13] hover:text-[#F4F5F7]"
            >
              <span>
                [ ▶ {playLabel ?? (accent === "gold" ? "PLAY HARDWARE DEMO" : "PLAY SYSTEM DEMO")} ]
              </span>
            </button>
          )}
        </div>

        {/* 1px horizontal slit laser edges */}
        <div
          ref={topLaserRef}
          aria-hidden="true"
          style={{
            backgroundColor: accentHex,
            boxShadow: `0 0 12px ${accentHex}`,
          }}
          className="pointer-events-none absolute right-0 left-0 z-20 h-[1px] opacity-0"
        />
        <div
          ref={bottomLaserRef}
          aria-hidden="true"
          style={{
            backgroundColor: accentHex,
            boxShadow: `0 0 12px ${accentHex}`,
          }}
          className="pointer-events-none absolute right-0 left-0 z-20 h-[1px] opacity-0"
        />
      </div>

      {/* Flush Bottom Instrument Bar */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-[#0C0E13] px-3 py-2.5 font-mono text-[11px] tabular-nums tracking-[0.1em] sm:mt-3">
        <span style={{ color: accentHex }}>{caption}</span>
        <div className="flex flex-wrap items-center gap-4 text-[#8A909E]">
          <span>{mediaMeta}</span>
          <span className="text-[#F4F5F7]">
            {isPlaying ? "PLAYING" : "PRELOAD: NONE"}
          </span>
          {liveUrl && (
            <a
              href={liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-2.5 py-1 text-[10px] font-semibold tracking-[0.08em] text-[#38BDF8] transition-colors hover:border-[#38BDF8] hover:text-[#F4F5F7]"
            >
              <span>{liveLabel}</span>
              <span aria-hidden="true">↗</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
