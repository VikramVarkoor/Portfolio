"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDownRight, Cpu, Layers, RotateCcw, Terminal } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

export interface AgenticHeroBuildProps {
  className?: string;
}

interface SpotlightItem {
  id: string;
  code: string;
  title: string;
  spec: string;
  tags: string[];
  accent: "gold" | "cyan";
}

interface StatItem {
  id: string;
  prefix?: string;
  target: number;
  decimals: number;
  suffix: string;
  label: string;
  color: string;
}

interface CursorConfig {
  id: string;
  label: string;
  color: string;
  border: string;
  bg: string;
}

const HEADLINE_TARGET = "Silicon-Speed Intelligence";
const SCRAMBLE_GLYPHS = "01+·=#/:";

const SPOTLIGHT_ITEMS: SpotlightItem[] = [
  {
    id: "card-01",
    code: "01 / SYNAPSE.PL",
    title: "FPGA Medical Screening",
    spec: "17s inference pipeline on $269 Artix-7 hardware",
    tags: ["VERILOG", "AXI-DMA", "INT8"],
    accent: "gold",
  },
  {
    id: "card-02",
    code: "02 / FORECAST HARNESS",
    title: "EU Grid Causal ML",
    spec: "Leak-guarded temporal cross-validation architecture",
    tags: ["PYTORCH", "CAUSAL", "-44.3% MAE"],
    accent: "cyan",
  },
  {
    id: "card-04",
    code: "04 / LUMEN",
    title: "Multi-Agent Verification",
    spec: "Dual-generator consensus with grounded judge scoring",
    tags: ["LLAMA-3.3", "QWEN-3", "SSE"],
    accent: "cyan",
  },
];

const STATS: StatItem[] = [
  {
    id: "stat-0",
    target: 1.32,
    decimals: 2,
    suffix: "s @ 100MHz",
    label: "FPGA Latency",
    color: "#E5B869",
  },
  {
    id: "stat-1",
    prefix: "-",
    target: 44.3,
    decimals: 1,
    suffix: "% MAE",
    label: "Grid Forecast",
    color: "#38BDF8",
  },
  {
    id: "stat-2",
    target: 800,
    decimals: 0,
    suffix: " t/s SSE",
    label: "Stream Engine",
    color: "#E5B869",
  },
];

const AGENT_CURSORS: CursorConfig[] = [
  {
    id: "LAYOUT_AGENT",
    label: "LAYOUT_AGENT",
    color: "#38BDF8",
    border: "rgba(56,189,248,0.55)",
    bg: "rgba(56,189,248,0.16)",
  },
  {
    id: "FPGA_CORE",
    label: "FPGA_CORE",
    color: "#E5B869",
    border: "rgba(229,184,105,0.55)",
    bg: "rgba(229,184,105,0.16)",
  },
  {
    id: "UI_BUILDER",
    label: "UI_BUILDER",
    color: "#38BDF8",
    border: "rgba(56,189,248,0.55)",
    bg: "rgba(56,189,248,0.16)",
  },
  {
    id: "TELEMETRY",
    label: "TELEMETRY",
    color: "#E5B869",
    border: "rgba(229,184,105,0.55)",
    bg: "rgba(229,184,105,0.16)",
  },
  {
    id: "RAG_NODE",
    label: "RAG_NODE",
    color: "#38BDF8",
    border: "rgba(56,189,248,0.55)",
    bg: "rgba(56,189,248,0.16)",
  },
  {
    id: "JUDGE",
    label: "JUDGE",
    color: "#E5B869",
    border: "rgba(229,184,105,0.55)",
    bg: "rgba(229,184,105,0.16)",
  },
  {
    id: "SYNC_CHECK",
    label: "SYNC_CHECK",
    color: "#F4F5F7",
    border: "rgba(244,245,247,0.45)",
    bg: "rgba(244,245,247,0.12)",
  },
];

/**
 * Full-layout multiplayer agent swarm constructing a 3-column Bento/Hero layout
 * with Figma-style dashed bounding-box drag selection, live card snap, and counter decode.
 */
export default function AgenticHeroBuild({ className = "" }: AgenticHeroBuildProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const leftSlotRef = useRef<HTMLDivElement | null>(null);
  const centerSlotRef = useRef<HTMLDivElement | null>(null);
  const rightSlotRef = useRef<HTMLDivElement | null>(null);

  const wireRefs = useRef<(HTMLDivElement | null)[]>([]);
  const flashRefs = useRef<(HTMLDivElement | null)[]>([]);
  const handleGroupRefs = useRef<(HTMLDivElement | null)[]>([]);

  const leftContentRef = useRef<HTMLDivElement | null>(null);
  const headlineRef = useRef<HTMLHeadingElement | null>(null);
  const ctaWrapRef = useRef<HTMLDivElement | null>(null);
  const statStripRef = useRef<HTMLDivElement | null>(null);
  const statValRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const centerCardRef = useRef<HTMLDivElement | null>(null);
  const centerCrosshatchRef = useRef<HTMLDivElement | null>(null);
  const centerContentRef = useRef<HTMLDivElement | null>(null);

  const rightCardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cursorRefs = useRef<(HTMLDivElement | null)[]>([]);

  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const [desktopEnabled, setDesktopEnabled] = useState(false);

  const runDesktopAssembly = useCallback(() => {
    const stage = stageRef.current;
    const leftSlot = leftSlotRef.current;
    const centerSlot = centerSlotRef.current;
    const rightSlot = rightSlotRef.current;
    if (!stage || !leftSlot || !centerSlot || !rightSlot) return;

    if (tlRef.current) {
      tlRef.current.kill();
      tlRef.current = null;
    }

    const stageRect = stage.getBoundingClientRect();
    const slots = [leftSlot, centerSlot, rightSlot];
    const slotBounds = slots.map((el) => {
      const r = el.getBoundingClientRect();
      return {
        x: r.left - stageRect.left,
        y: r.top - stageRect.top,
        w: r.width,
        h: r.height,
      };
    });

    const cards = rightCardRefs.current.filter(Boolean) as HTMLDivElement[];
    const cardBounds = cards.map((el) => {
      const r = el.getBoundingClientRect();
      return {
        x: r.left - stageRect.left,
        y: r.top - stageRect.top,
        w: r.width,
        h: r.height,
      };
    });

    const statStrip = statStripRef.current;
    const statRect = statStrip ? statStrip.getBoundingClientRect() : null;
    const statRel = statRect
      ? {
          x: statRect.left - stageRect.left,
          y: statRect.top - stageRect.top,
          w: statRect.width,
          h: statRect.height,
        }
      : { x: slotBounds[0].x, y: slotBounds[0].y + 220, w: slotBounds[0].w, h: 64 };

    const tl = gsap.timeline();

    // Stage 0: Reset all blocks hidden & wireframes collapsed
    if (leftContentRef.current) gsap.set(leftContentRef.current, { opacity: 0 });
    if (ctaWrapRef.current) gsap.set(ctaWrapRef.current, { opacity: 0, y: 10 });
    if (centerCardRef.current) {
      gsap.set(centerCardRef.current, {
        opacity: 0,
        scale: 0.94,
        borderColor: "rgba(255,255,255,0.04)",
      });
    }
    if (centerCrosshatchRef.current) gsap.set(centerCrosshatchRef.current, { opacity: 0 });
    if (centerContentRef.current) gsap.set(centerContentRef.current, { opacity: 0 });
    cards.forEach((c) => {
      gsap.set(c, { opacity: 0, x: 80, scale: 0.95 });
    });
    statValRefs.current.forEach((el, i) => {
      if (!el) return;
      const st = STATS[i];
      el.textContent = `${st.prefix ?? ""}${(0).toFixed(st.decimals)}${st.suffix}`;
    });
    if (headlineRef.current) {
      headlineRef.current.textContent = "";
    }

    // Reset wireframes
    wireRefs.current.forEach((wire, idx) => {
      if (!wire) return;
      const b = slotBounds[idx];
      gsap.set(wire, {
        display: "block",
        left: b.x,
        top: b.y,
        width: 0,
        height: 0,
        opacity: 1,
      });
    });
    handleGroupRefs.current.forEach((hg) => {
      if (hg) gsap.set(hg, { opacity: 1 });
    });
    flashRefs.current.forEach((fl) => {
      if (fl) gsap.set(fl, { opacity: 0 });
    });

    // Position cursors off edges and make visible
    const entryStarts = [
      { x: -60, y: slotBounds[0].y - 40 },
      { x: slotBounds[1].x + slotBounds[1].w * 0.5, y: -50 },
      { x: stageRect.width + 60, y: slotBounds[2].y - 40 },
      { x: -70, y: statRel.y + 80 },
      { x: stageRect.width + 80, y: (cardBounds[1]?.y ?? slotBounds[2].y) + 20 },
      { x: stageRect.width + 80, y: (cardBounds[2]?.y ?? slotBounds[2].y) + 40 },
      { x: slotBounds[0].x + 120, y: stageRect.height + 50 },
    ];

    cursorRefs.current.forEach((cur, idx) => {
      if (!cur) return;
      gsap.set(cur, {
        display: "flex",
        x: entryStarts[idx].x,
        y: entryStarts[idx].y,
        scale: 1,
        opacity: 0,
      });
    });

    const [cLayout, cFpga, cUi, cTelemetry, cRag, cJudge, cSync] = cursorRefs.current;

    // Stage 1 (0ms -> 650ms): Wireframe drag-selection boxes for Left, Center, Right columns
    const dragCursors = [cLayout, cFpga, cUi];
    dragCursors.forEach((cur, idx) => {
      const b = slotBounds[idx];
      const wire = wireRefs.current[idx];
      if (!cur || !wire) return;

      const tStart = idx * 0.045;
      tl.to(
        cur,
        {
          opacity: 1,
          x: b.x,
          y: b.y,
          duration: 0.14,
          ease: "power2.out",
        },
        tStart
      )
        .to(
          wire,
          {
            width: b.w,
            height: b.h,
            duration: 0.46,
            ease: "power3.inOut",
          },
          tStart + 0.14
        )
        .to(
          cur,
          {
            x: b.x + b.w,
            y: b.y + b.h,
            duration: 0.46,
            ease: "power3.inOut",
          },
          tStart + 0.14
        );
    });

    // Bring supporting swarm cursors onto stage during Stage 1/2 transition
    if (cTelemetry) {
      tl.to(
        cTelemetry,
        {
          opacity: 1,
          x: statRel.x + 16,
          y: statRel.y + 14,
          duration: 0.42,
          ease: "power3.out",
        },
        0.35
      );
    }
    if (cRag && cardBounds[1]) {
      tl.to(
        cRag,
        {
          opacity: 1,
          x: cardBounds[1].x + cardBounds[1].w + 68,
          y: cardBounds[1].y + 28,
          duration: 0.35,
          ease: "power3.out",
        },
        0.48
      );
    }
    if (cJudge && cardBounds[2]) {
      tl.to(
        cJudge,
        {
          opacity: 1,
          x: cardBounds[2].x + cardBounds[2].w + 68,
          y: cardBounds[2].y + 34,
          duration: 0.35,
          ease: "power3.out",
        },
        0.54
      );
    }
    if (cSync) {
      tl.to(
        cSync,
        {
          opacity: 1,
          x: slotBounds[0].x + 190,
          y: slotBounds[0].y + 210,
          duration: 0.42,
          ease: "power3.out",
        },
        0.65
      );
    }

    // Stage 2 (650ms -> 1650ms): Flash solid, snap wireframes to UI, populate content
    wireRefs.current.forEach((wire, idx) => {
      const flash = flashRefs.current[idx];
      if (flash) {
        tl.to(flash, { opacity: 1, duration: 0.12, ease: "power2.out" }, 0.65 + idx * 0.04)
          .to(flash, { opacity: 0, duration: 0.28, ease: "power2.in" }, 0.77 + idx * 0.04);
      }
      if (wire) {
        tl.to(wire, { opacity: 0.22, duration: 0.25 }, 0.88 + idx * 0.04);
      }
    });

    // Left column live headline decode + CTAs
    if (leftContentRef.current) {
      tl.to(leftContentRef.current, { opacity: 1, duration: 0.18 }, 0.68);
    }
    if (headlineRef.current) {
      const decodeProxy = { progress: 0 };
      const targetLen = HEADLINE_TARGET.length;
      tl.to(
        decodeProxy,
        {
          progress: 1,
          duration: 0.56,
          ease: "none",
          onUpdate: () => {
            if (!headlineRef.current) return;
            const locked = Math.floor(decodeProxy.progress * targetLen);
            let txt = "";
            for (let i = 0; i < targetLen; i++) {
              if (i < locked || HEADLINE_TARGET[i] === " ") {
                txt += HEADLINE_TARGET[i];
              } else {
                const gIdx = Math.floor((decodeProxy.progress * 31 + i * 9) % SCRAMBLE_GLYPHS.length);
                txt += SCRAMBLE_GLYPHS[gIdx];
              }
            }
            headlineRef.current.textContent = txt;
          },
          onComplete: () => {
            if (headlineRef.current) headlineRef.current.textContent = HEADLINE_TARGET;
          },
        },
        0.72
      );
    }
    if (ctaWrapRef.current) {
      tl.to(ctaWrapRef.current, { opacity: 1, y: 0, duration: 0.3, ease: "power3.out" }, 0.92);
    }
    if (cLayout) {
      tl.to(
        cLayout,
        {
          x: slotBounds[0].x + 110,
          y: slotBounds[0].y + 84,
          duration: 0.38,
          ease: "power2.out",
        },
        0.72
      )
        .to(cLayout, { scale: 0.82, duration: 0.07 }, 1.1)
        .to(cLayout, { scale: 1, duration: 0.07 }, 1.17);
    }

    // Stat counters count up rapidly while TELEMETRY sweeps across strip
    if (cTelemetry) {
      tl.to(
        cTelemetry,
        {
          x: statRel.x + statRel.w - 28,
          y: statRel.y + 18,
          duration: 0.72,
          ease: "power2.inOut",
        },
        0.82
      );
    }
    STATS.forEach((st, idx) => {
      const counter = { val: 0 };
      tl.to(
        counter,
        {
          val: st.target,
          duration: 0.65,
          ease: "power2.out",
          onUpdate: () => {
            const el = statValRefs.current[idx];
            if (!el) return;
            el.textContent = `${st.prefix ?? ""}${counter.val.toFixed(st.decimals)}${st.suffix}`;
          },
        },
        0.82 + idx * 0.06
      );
    });

    // Center showcase expands from crosshatch wireframe to finished obsidian frame
    if (centerCardRef.current) {
      tl.to(
        centerCardRef.current,
        {
          opacity: 1,
          scale: 1,
          borderColor: "rgba(255,255,255,0.14)",
          duration: 0.45,
          ease: "power3.out",
        },
        0.7
      );
    }
    if (centerCrosshatchRef.current) {
      tl.fromTo(
        centerCrosshatchRef.current,
        { opacity: 0.85 },
        { opacity: 0, duration: 0.42, ease: "power2.out" },
        0.74
      );
    }
    if (centerContentRef.current) {
      tl.to(centerContentRef.current, { opacity: 1, duration: 0.4, ease: "power2.out" }, 1.02);
    }
    if (cFpga) {
      tl.to(
        cFpga,
        {
          x: slotBounds[1].x + slotBounds[1].w * 0.55,
          y: slotBounds[1].y + slotBounds[1].h * 0.46,
          duration: 0.46,
          ease: "power3.out",
        },
        0.75
      )
        .to(cFpga, { scale: 0.82, duration: 0.07 }, 1.25)
        .to(cFpga, { scale: 1, duration: 0.07 }, 1.32);
    }

    // Right Spotlight cards (01, 02, 04) dragged in from right edge + click-locked
    const cardDrivers = [cUi, cRag, cJudge];
    cards.forEach((card, idx) => {
      const cb = cardBounds[idx];
      const driver = cardDrivers[idx];
      const dragAt = 0.82 + idx * 0.14;

      tl.to(
        card,
        {
          opacity: 1,
          x: 0,
          scale: 1,
          duration: 0.44,
          ease: "power3.out",
        },
        dragAt
      );

      if (driver && cb) {
        tl.to(
          driver,
          {
            x: cb.x + cb.w * 0.72,
            y: cb.y + cb.h * 0.48,
            duration: 0.44,
            ease: "power3.out",
          },
          dragAt
        )
          .to(driver, { scale: 0.8, duration: 0.065 }, dragAt + 0.44)
          .to(driver, { scale: 1, duration: 0.065 }, dragAt + 0.505);
      }
    });

    // Stage 3 (1650ms -> 2350ms): Remove corner handles, quick final pass, scatter off edges
    handleGroupRefs.current.forEach((hg) => {
      if (hg) tl.to(hg, { opacity: 0, duration: 0.18 }, 1.65);
    });
    wireRefs.current.forEach((wire) => {
      if (wire) {
        tl.to(
          wire,
          {
            opacity: 0,
            duration: 0.22,
            onComplete: () => {
              gsap.set(wire, { display: "none" });
            },
          },
          1.68
        );
      }
    });

    if (cSync) {
      tl.to(
        cSync,
        {
          x: slotBounds[0].x + 280,
          y: slotBounds[0].y + 245,
          duration: 0.26,
          ease: "power2.out",
        },
        1.55
      )
        .to(cSync, { scale: 0.82, duration: 0.06 }, 1.81)
        .to(cSync, { scale: 1, duration: 0.06 }, 1.87);
    }

    const scatterVectors = [
      { x: -420, y: -320 },
      { x: slotBounds[1].x + 120, y: -420 },
      { x: stageRect.width + 460, y: -240 },
      { x: -420, y: stageRect.height + 260 },
      { x: stageRect.width + 480, y: slotBounds[2].y + 80 },
      { x: stageRect.width + 440, y: stageRect.height + 280 },
      { x: slotBounds[0].x + 160, y: stageRect.height + 360 },
    ];

    cursorRefs.current.forEach((cur, idx) => {
      if (!cur) return;
      tl.to(
        cur,
        {
          x: scatterVectors[idx].x,
          y: scatterVectors[idx].y,
          opacity: 0,
          duration: 0.42,
          ease: "power3.in",
          onComplete: () => {
            gsap.set(cur, { display: "none" });
          },
        },
        1.88 + idx * 0.025
      );
    });

    tlRef.current = tl;
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const mm = gsap.matchMedia();

    mm.add(
      {
        desktop: "(min-width: 768px) and (pointer: fine)",
        mobile: "(max-width: 767px), (pointer: coarse)",
        reduced: "(prefers-reduced-motion: reduce)",
      },
      (context) => {
        const cond = context.conditions ?? {};

        if (cond.reduced) {
          setDesktopEnabled(false);
          return;
        }

        if (cond.desktop) {
          setDesktopEnabled(true);
          return;
        }

        // Mobile fallback: clean 400ms staggered vertical fade-in, no cursor DOM nodes
        setDesktopEnabled(false);
        const mobileBlocks = [
          leftContentRef.current,
          centerCardRef.current,
          ...rightCardRefs.current,
        ].filter(Boolean);

        gsap.fromTo(
          mobileBlocks,
          { opacity: 0, y: 16 },
          {
            opacity: 1,
            y: 0,
            duration: 0.4,
            stagger: 0.09,
            ease: "power2.out",
            scrollTrigger: {
              trigger: stage,
              start: "top 85%",
              once: true,
            },
          }
        );
      }
    );

    return () => {
      if (tlRef.current) tlRef.current.kill();
      mm.revert();
    };
  }, []);

  useEffect(() => {
    if (!desktopEnabled || !stageRef.current) return;
    const stage = stageRef.current;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: stage,
        start: "top 80%",
        once: true,
        onEnter: () => {
          runDesktopAssembly();
        },
      });
    }, stage);

    return () => {
      ctx.revert();
    };
  }, [desktopEnabled, runDesktopAssembly]);

  return (
    <div
      ref={stageRef}
      className={`relative flex min-h-[85vh] w-full items-center overflow-hidden bg-[#060709] px-4 py-14 sm:px-8 lg:px-12 ${className}`}
    >
      {/* Architectural 1px grid background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      {/* Oversized watermarked display typography */}
      <div
        aria-hidden="true"
        className="font-display pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 select-none text-center text-[clamp(5.5rem,17vw,15rem)] font-bold leading-none tracking-[-0.04em] text-white/[0.025]"
      >
        SYSTEMS
      </div>

      {/* Replay Assembly control */}
      {desktopEnabled && (
        <button
          type="button"
          onClick={runDesktopAssembly}
          className="absolute top-6 right-6 z-30 inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0C0E13]/90 px-4 py-2 font-mono-tech text-xs text-[#F4F5F7] backdrop-blur-md transition-colors hover:border-[#E5B869]/60 hover:text-[#E5B869]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Replay Assembly</span>
        </button>
      )}

      {/* 3-Column Bento/Hero Layout */}
      <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Left Column */}
        <div
          ref={leftSlotRef}
          className="relative flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0C0E13]/85 p-6 sm:p-8 lg:col-span-5"
        >
          <div ref={leftContentRef}>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E5B869]/30 bg-[#E5B869]/10 px-3 py-1 font-mono-tech text-[11px] tracking-[0.12em] text-[#E5B869]">
              <Terminal className="h-3 w-3" />
              <span>FPGA &amp; AI SYSTEMS ARCHITECT</span>
            </div>

            <h2
              ref={headlineRef}
              className="font-display mt-5 min-h-[2.2em] text-4xl font-bold leading-[1.02] text-[#F4F5F7] sm:text-5xl"
            >
              {HEADLINE_TARGET}
            </h2>

            <p className="mt-4 text-[15px] leading-relaxed text-[#8A909E]">
              Hardware-accelerated medical screening, leak-guarded temporal forecasting, and multi-agent verification engineered from RTL to browser.
            </p>

            <div ref={ctaWrapRef} className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-full bg-[#F4F5F7] px-5 py-2.5 text-sm font-semibold text-[#060709] transition-colors hover:bg-[#E5B869]"
              >
                <span>Inspect Systems</span>
                <ArrowDownRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#060709]/80 px-5 py-2.5 font-mono-tech text-xs text-[#F4F5F7] transition-colors hover:border-[#38BDF8]/60 hover:text-[#38BDF8]"
              >
                <span>Architecture Spec</span>
              </button>
            </div>
          </div>

          <div
            ref={statStripRef}
            className="mt-8 grid grid-cols-1 gap-3 border-t border-white/10 pt-5 sm:grid-cols-3"
          >
            {STATS.map((st, idx) => (
              <div
                key={st.id}
                className="rounded-xl border border-white/10 bg-[#060709]/90 px-3 py-2.5"
              >
                <span
                  ref={(el) => {
                    statValRefs.current[idx] = el;
                  }}
                  style={{ color: st.color }}
                  className="font-mono-tech block text-xs font-semibold tabular-nums"
                >
                  {`${st.prefix ?? ""}${st.target.toFixed(st.decimals)}${st.suffix}`}
                </span>
                <span className="mt-0.5 block font-mono-tech text-[10px] text-[#8A909E]">
                  {st.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Center Column: Obsidian Hardware Showcase Frame */}
        <div ref={centerSlotRef} className="relative lg:col-span-3">
          <div
            ref={centerCardRef}
            className="relative flex h-full min-h-[380px] flex-col justify-between overflow-hidden rounded-2xl border border-white/15 bg-[#0C0E13] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]"
          >
            {/* Crosshatch wireframe visible during Stage 1/2 snap */}
            <div
              ref={centerCrosshatchRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-0"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(45deg, rgba(229,184,105,0.12) 0, rgba(229,184,105,0.12) 1px, transparent 1px, transparent 16px), repeating-linear-gradient(-45deg, rgba(56,189,248,0.1) 0, rgba(56,189,248,0.1) 1px, transparent 1px, transparent 16px)",
              }}
            />

            {/* Corner Coordinate Ticks */}
            <div className="flex items-center justify-between font-mono-tech text-[10px] text-[#8A909E]">
              <span>[00, 00]</span>
              <span className="text-[#E5B869]">DIE // ZYNQ-7020</span>
              <span>[01, 00]</span>
            </div>

            <div
              ref={centerContentRef}
              className="my-6 flex flex-1 flex-col items-center justify-center rounded-xl border border-white/10 bg-[#060709] p-5 text-center"
            >
              <div className="relative flex h-28 w-28 items-center justify-center rounded-2xl border border-[#E5B869]/40 bg-[#0C0E13] shadow-[0_0_32px_rgba(229,184,105,0.14)]">
                <div className="absolute inset-2 rounded-lg border border-dashed border-[#38BDF8]/35" />
                <Cpu className="h-10 w-10 text-[#E5B869]" />
              </div>
              <div className="mt-5 font-mono-tech text-xs font-semibold tracking-[0.12em] text-[#F4F5F7]">
                SYNAPSE RTL CORE
              </div>
              <div className="mt-1.5 font-mono-tech text-[11px] text-[#8A909E]">
                100MHz · INT8 SYSTOLIC ARRAY
              </div>
              <div className="mt-4 flex items-center gap-2 font-mono-tech text-[10px] text-[#38BDF8]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />
                <span>TIMING CONSTRAINTS MET</span>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-white/10 pt-3 font-mono-tech text-[10px] text-[#8A909E]">
              <span>[00, 01]</span>
              <span className="flex items-center gap-1.5 text-[#F4F5F7]">
                <Layers className="h-3 w-3 text-[#38BDF8]" />
                <span>LUT 74.2%</span>
              </span>
              <span>[01, 01]</span>
            </div>
          </div>
        </div>

        {/* Right Column: 3 Stacked Spotlight Cards */}
        <div ref={rightSlotRef} className="relative flex flex-col justify-between gap-4 lg:col-span-4">
          {SPOTLIGHT_ITEMS.map((item, idx) => {
            const codeColor = item.accent === "gold" ? "text-[#E5B869]" : "text-[#38BDF8]";
            return (
              <div
                key={item.id}
                ref={(el) => {
                  rightCardRefs.current[idx] = el;
                }}
                className="rounded-2xl border border-white/14 bg-[#0C0E13] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.15)] will-change-transform"
              >
                <div className={`font-mono-tech text-[11px] tracking-[0.12em] ${codeColor}`}>
                  {item.code}
                </div>
                <h3 className="font-display mt-1.5 text-lg font-semibold text-[#F4F5F7]">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#8A909E]">{item.spec}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {item.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded border border-white/10 bg-[#060709] px-2 py-0.5 font-mono-tech text-[10px] text-[#8A909E]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Desktop-only Wireframe Bounding Boxes & 7-Cursor Swarm Overlay */}
      {desktopEnabled && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          {[0, 1, 2].map((idx) => {
            const isGold = idx === 1;
            const stroke = isGold ? "#E5B869" : "#38BDF8";
            const flashBg = isGold ? "rgba(229,184,105,0.18)" : "rgba(56,189,248,0.18)";
            return (
              <div
                key={`wire-${idx}`}
                ref={(el) => {
                  wireRefs.current[idx] = el;
                }}
                style={{
                  display: "none",
                  border: `1px dashed ${stroke}`,
                }}
                className="absolute rounded-2xl"
              >
                <div
                  ref={(el) => {
                    flashRefs.current[idx] = el;
                  }}
                  style={{ backgroundColor: flashBg }}
                  className="absolute inset-0 rounded-2xl opacity-0"
                />
                <div
                  ref={(el) => {
                    handleGroupRefs.current[idx] = el;
                  }}
                >
                  <span className="absolute -top-0.5 -left-0.5 h-1.5 w-1.5 border border-[#060709] bg-[#F4F5F7]" />
                  <span className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 border border-[#060709] bg-[#F4F5F7]" />
                  <span className="absolute -bottom-0.5 -left-0.5 h-1.5 w-1.5 border border-[#060709] bg-[#F4F5F7]" />
                  <span className="absolute -right-0.5 -bottom-0.5 h-1.5 w-1.5 border border-[#060709] bg-[#F4F5F7]" />
                </div>
              </div>
            );
          })}

          {AGENT_CURSORS.map((cursor, idx) => (
            <div
              key={cursor.id}
              ref={(el) => {
                cursorRefs.current[idx] = el;
              }}
              style={{ display: "none" }}
              className="absolute top-0 left-0 items-start gap-1 will-change-transform"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 14 14"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
              >
                <path
                  d="M1.2 1.2L12.4 5.9L7.2 7.6L5.5 12.8L1.2 1.2Z"
                  fill="#F4F5F7"
                  stroke="#060709"
                  strokeWidth="1"
                  strokeLinejoin="round"
                />
              </svg>
              <span
                style={{
                  color: cursor.color,
                  backgroundColor: cursor.bg,
                  borderColor: cursor.border,
                }}
                className="mt-2.5 rounded border px-1.5 py-0.5 font-mono-tech text-[9px] leading-none tracking-[0.06em] backdrop-blur-sm"
              >
                {cursor.label}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
