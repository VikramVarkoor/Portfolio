"use client";

import { useCallback, useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { RotateCcw } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

export interface ViewportClipRevealProps {
  posterSrc?: string;
  eyebrow?: string;
  headline?: string;
  subline?: string;
  className?: string;
}

/**
 * Full-viewport slit clip-path reveal: a 1px center laser line tears open
 * vertically (`inset(49.5% 0% 49.5% 0%) -> inset(0% 0% 0% 0%)`) while the
 * full-bleed background visual scales down and Geist display type locks in.
 */
export default function ViewportClipReveal({
  posterSrc = "/synapse-demo-poster.jpg",
  eyebrow = "01 / SYNAPSE.PL · ARTIX-7 FPGA",
  headline = "We build silicon-speed systems",
  subline = "17-second medical screening inference at $269 BOM",
  className = "",
}: ViewportClipRevealProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const clipLayerRef = useRef<HTMLDivElement | null>(null);
  const mediaRef = useRef<HTMLImageElement | null>(null);
  const topLaserRef = useRef<HTMLDivElement | null>(null);
  const bottomLaserRef = useRef<HTMLDivElement | null>(null);
  const eyebrowRef = useRef<HTMLDivElement | null>(null);
  const headlineRef = useRef<HTMLHeadingElement | null>(null);
  const sublineRef = useRef<HTMLParagraphElement | null>(null);

  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const isDesktopRef = useRef(true);
  const isReducedRef = useRef(false);

  const playCurtain = useCallback(() => {
    const clipLayer = clipLayerRef.current;
    const media = mediaRef.current;
    const topLaser = topLaserRef.current;
    const bottomLaser = bottomLaserRef.current;
    const eyebrowEl = eyebrowRef.current;
    const headlineEl = headlineRef.current;
    const sublineEl = sublineRef.current;

    if (!clipLayer || !media || !topLaser || !bottomLaser || !headlineEl) return;

    if (tlRef.current) {
      tlRef.current.kill();
      tlRef.current = null;
    }

    if (isReducedRef.current) {
      gsap.set(clipLayer, { clipPath: "inset(0% 0% 0% 0%)" });
      gsap.set(media, { scale: 1 });
      gsap.set([topLaser, bottomLaser], { opacity: 0 });
      gsap.set([eyebrowEl, headlineEl, sublineEl].filter(Boolean), {
        opacity: 1,
        y: 0,
        clearProps: "filter",
      });
      return;
    }

    const desktop = isDesktopRef.current;
    const startScale = desktop ? 1.28 : 1.1;

    gsap.set(clipLayer, { clipPath: "inset(49.5% 0% 49.5% 0%)" });
    gsap.set(media, { scale: startScale });
    gsap.set(topLaser, { top: "49.5%", opacity: 1 });
    gsap.set(bottomLaser, { bottom: "49.5%", opacity: 1 });

    if (eyebrowEl) gsap.set(eyebrowEl, { opacity: 0, y: 20 });
    if (sublineEl) gsap.set(sublineEl, { opacity: 0, y: 20 });
    gsap.set(headlineEl, {
      opacity: 0,
      y: desktop ? 48 : 28,
      filter: desktop ? "blur(10px)" : "none",
    });

    const tl = gsap.timeline();

    // 1.1s vertical slit tear open
    tl.to(
      clipLayer,
      {
        clipPath: "inset(0% 0% 0% 0%)",
        duration: 1.1,
        ease: "expo.inOut",
      },
      0
    )
      .to(
        topLaser,
        {
          top: "0%",
          duration: 1.1,
          ease: "expo.inOut",
        },
        0
      )
      .to(
        bottomLaser,
        {
          bottom: "0%",
          duration: 1.1,
          ease: "expo.inOut",
        },
        0
      )
      .to(
        [topLaser, bottomLaser],
        {
          opacity: 0,
          duration: 0.25,
          ease: "power2.out",
        },
        0.95
      )
      // Dramatic background scale-down
      .to(
        media,
        {
          scale: 1.0,
          duration: 1.3,
          ease: "expo.out",
        },
        0
      );

    // Oversized Geist typography locks in dead-center as curtain clears
    if (eyebrowEl) {
      tl.to(
        eyebrowEl,
        { opacity: 1, y: 0, duration: 0.55, ease: "power3.out" },
        0.48
      );
    }

    tl.to(
      headlineEl,
      {
        opacity: 1,
        y: 0,
        filter: "blur(0px)",
        duration: 0.85,
        ease: "power3.out",
        onComplete: () => {
          gsap.set(headlineEl, { clearProps: "filter" });
        },
      },
      0.52
    );

    if (sublineEl) {
      tl.to(
        sublineEl,
        { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" },
        0.64
      );
    }

    tlRef.current = tl;
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();
    mm.add(
      {
        desktop: "(min-width: 768px) and (pointer: fine)",
        mobile: "(max-width: 767px), (pointer: coarse)",
        reduced: "(prefers-reduced-motion: reduce)",
      },
      (context) => {
        const cond = context.conditions ?? {};
        isDesktopRef.current = Boolean(cond.desktop);
        isReducedRef.current = Boolean(cond.reduced);

        if (isReducedRef.current) {
          playCurtain();
          return;
        }

        // Start in slit state until ScrollTrigger fires
        if (clipLayerRef.current) {
          gsap.set(clipLayerRef.current, { clipPath: "inset(49.5% 0% 49.5% 0%)" });
        }
        if (topLaserRef.current && bottomLaserRef.current) {
          gsap.set(topLaserRef.current, { top: "49.5%", opacity: 1 });
          gsap.set(bottomLaserRef.current, { bottom: "49.5%", opacity: 1 });
        }

        const st = ScrollTrigger.create({
          trigger: root,
          start: "top 65%",
          once: true,
          onEnter: () => {
            playCurtain();
          },
        });

        return () => {
          st.kill();
        };
      }
    );

    return () => {
      if (tlRef.current) tlRef.current.kill();
      mm.revert();
    };
  }, [playCurtain]);

  return (
    <div
      ref={rootRef}
      className={`relative h-[85vh] min-h-[600px] w-full overflow-hidden bg-[#060709] ${className}`}
    >
      {/* Replay Curtain control sits above the clipped layer */}
      <button
        type="button"
        onClick={playCurtain}
        className="absolute top-6 right-6 z-30 inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0C0E13]/90 px-4 py-2 font-mono-tech text-xs text-[#F4F5F7] backdrop-blur-md transition-colors hover:border-[#E5B869]/60 hover:text-[#E5B869]"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        <span>Replay Curtain</span>
      </button>

      {/* Clipped Full-Bleed Viewport */}
      <div
        ref={clipLayerRef}
        className="relative flex h-full w-full items-center justify-center overflow-hidden"
        style={{ clipPath: "inset(49.5% 0% 49.5% 0%)" }}
      >
        {/* Full-bleed background visual */}
        <img
          ref={mediaRef}
          src={posterSrc}
          alt={headline}
          className="absolute inset-0 h-full w-full object-cover opacity-55 will-change-transform"
        />

        {/* High-contrast dark obsidian radial vignette & subtle scanline grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 50%, rgba(6,7,9,0.35) 0%, rgba(6,7,9,0.92) 82%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)",
            backgroundSize: "100% 4px",
          }}
        />

        {/* Centered Oversized Geist Typography */}
        <div className="relative z-10 mx-auto max-w-5xl px-6 text-center">
          <div
            ref={eyebrowRef}
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#E5B869]/40 bg-[#0C0E13]/85 px-4 py-1.5 font-mono-tech text-xs tracking-[0.14em] text-[#E5B869] backdrop-blur-md"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#E5B869]" />
            <span>{eyebrow}</span>
          </div>

          <h2
            ref={headlineRef}
            className="font-display text-[clamp(2.5rem,7vw,5.75rem)] font-bold leading-[0.95] text-[#F4F5F7] will-change-transform"
          >
            {headline}
          </h2>

          <p
            ref={sublineRef}
            className="mx-auto mt-5 max-w-xl font-mono-tech text-xs tracking-[0.1em] text-[#8A909E] uppercase sm:text-sm"
          >
            {subline}
          </p>
        </div>
      </div>

      {/* Top & Bottom 1px Gold/Cyan Laser Lines tracking the slit */}
      <div
        ref={topLaserRef}
        aria-hidden="true"
        style={{
          top: "49.5%",
          background: "linear-gradient(90deg, #38BDF8 0%, #E5B869 50%, #38BDF8 100%)",
          boxShadow: "0 0 18px rgba(229, 184, 105, 0.85)",
        }}
        className="pointer-events-none absolute right-0 left-0 z-20 h-[1px]"
      />
      <div
        ref={bottomLaserRef}
        aria-hidden="true"
        style={{
          bottom: "49.5%",
          background: "linear-gradient(90deg, #38BDF8 0%, #E5B869 50%, #38BDF8 100%)",
          boxShadow: "0 0 18px rgba(56, 189, 248, 0.85)",
        }}
        className="pointer-events-none absolute right-0 left-0 z-20 h-[1px]"
      />
    </div>
  );
}
