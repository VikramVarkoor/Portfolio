"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown, ArrowLeft, ArrowRight, Code2, ExternalLink, Sparkles } from "lucide-react";
import type { ProjectItem } from "@/data/projects";
import type { SpotlightCaseStudyData } from "@/data/spotlightCaseStudies";
import { SPOTLIGHT_NAV_BY_SLUG } from "@/data/spotlightNavMeta";
import { refreshScrollMetrics } from "@/lib/scrollStore";
import { useRouteTransition } from "@/components/shell/RouteTransitionContext";
import { useShellDrawer } from "@/components/shell/ShellDrawerContext";
import ProjectBreakdown from "@/components/ProjectBreakdown";
import SynapseExplodedStack from "@/components/motion/SynapseExplodedStack";
import SpotlightIndexRail from "./SpotlightIndexRail";
import SpotlightMediaBay from "./SpotlightMediaBay";
import SynapseHeroBackdrop from "./SynapseHeroBackdrop";
import SiliconBusSpine from "./SiliconBusSpine";
import SynapseExecutionBench from "./SynapseExecutionBench";
import ForecastHeroBackdrop from "./ForecastHeroBackdrop";
import LeakGuardTimeline from "@/components/motion/LeakGuardTimeline";
import ForecastLiveDemoBay from "./ForecastLiveDemoBay";
import ForecastBacktestBench from "./ForecastBacktestBench";
import PaperChatHeroBackdrop from "./PaperChatHeroBackdrop";
import PaperChatRagDissection from "@/components/motion/PaperChatRagDissection";
import PaperChatRetrievalBench from "./PaperChatRetrievalBench";
import LumenHeroBackdrop from "./LumenHeroBackdrop";
import LumenParallelRouting from "@/components/motion/LumenParallelRouting";
import LumenConsensusBench from "./LumenConsensusBench";
import CadAssembleCell from "./CadAssembleCell";
import SpecularGrid from "./SpecularGrid";

gsap.registerPlugin(ScrollTrigger);

export interface SpotlightTemplateProps {
  project: ProjectItem;
  caseStudy: SpotlightCaseStudyData;
  nextProject: ProjectItem;
}

function CadCrosshair({
  position,
}: {
  position: "top-left" | "top-right" | "bottom-left" | "bottom-right";
}) {
  const posClasses =
    position === "top-left"
      ? "-top-[4.5px] -left-[4.5px]"
      : position === "top-right"
        ? "-top-[4.5px] -right-[4.5px]"
        : position === "bottom-left"
          ? "-bottom-[4.5px] -left-[4.5px]"
          : "-right-[4.5px] -bottom-[4.5px]";

  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute z-20 hidden h-[9px] w-[9px] sm:block ${posClasses}`}
    >
      <span className="absolute top-[4px] right-0 left-0 h-[1px] bg-white/[0.32]" />
      <span className="absolute top-0 bottom-0 left-[4px] w-[1px] bg-white/[0.32]" />
    </span>
  );
}

export default function SpotlightTemplate({
  project,
  caseStudy,
  nextProject,
}: SpotlightTemplateProps) {
  const overviewRef = useRef<HTMLElement | null>(null);
  const heroStageRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);

  const telemetryBarRef = useRef<HTMLDivElement | null>(null);
  const telemetryCellRefs = useRef<(HTMLDivElement | null)[]>([]);
  const metricValRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const utilFillRefs = useRef<(HTMLDivElement | null)[]>([]);

  const nextCardRef = useRef<HTMLAnchorElement | null>(null);
  const nextTitleRef = useRef<HTMLDivElement | null>(null);
  const nextArrowRef = useRef<HTMLSpanElement | null>(null);
  const nextGlowRef = useRef<HTMLDivElement | null>(null);
  const nextBeamRef = useRef<HTMLDivElement | null>(null);

  const [openSpecIdx, setOpenSpecIdx] = useState<number | null>(null);
  const [clockActive, setClockActive] = useState(false);
  const [originActive, setOriginActive] = useState(false);
  const [probeActive, setProbeActive] = useState(false);
  const [laneActive, setLaneActive] = useState(false);
  const [hoveredFloorplanRegion, setHoveredFloorplanRegion] = useState<"lut" | "dsp" | null>(
    null
  );

  const isSynapse = project.slug === "synapse-pl";
  const isForecast = project.slug === "forecast-harness";
  const isPaperChat = project.slug === "paperchat";
  const isLumen = project.slug === "lumen";
  const { activeDrawer, toggleDossiers, toggleAI } = useShellDrawer();
  const { navigateWithWipe } = useRouteTransition();
  const nextMeta = SPOTLIGHT_NAV_BY_SLUG[nextProject.slug];
  const liveAppUrl = project.links.find((l) =>
    l.label.toLowerCase().includes("live")
  )?.href;
  const isHardware = caseStudy.demoAccent === "gold";
  const topSpotlightColor = isHardware
    ? "rgba(229, 184, 105, 0.075)"
    : "rgba(56, 189, 248, 0.075)";
  const midCounterColor = isHardware
    ? "rgba(56, 189, 248, 0.045)"
    : "rgba(229, 184, 105, 0.045)";

  // Section 01 Anchor AI entrance
  useEffect(() => {
    const overview = overviewRef.current;
    const titleEl = titleRef.current;
    if (!overview || !titleEl) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ctx = gsap.context(() => {
      if (reduced) {
        gsap.set(titleEl, { opacity: 1, y: 0, clearProps: "filter,willChange" });
        return;
      }

      gsap.set(titleEl, { willChange: "transform, filter" });
      gsap.fromTo(
        titleEl,
        { opacity: 0, y: 20, filter: "blur(12px)" },
        {
          opacity: 1,
          y: 0,
          filter: "blur(0px)",
          duration: 0.75,
          ease: "power3.out",
          onComplete: () => {
            gsap.set(titleEl, { clearProps: "willChange,filter" });
          },
        }
      );
    }, overview);

    return () => {
      ctx.revert();
    };
  }, [project.slug]);

  // Section 04 Instrument Telemetry count-up (regex-parsed + 0-lock-in) & utilization bars
  useEffect(() => {
    const bar = telemetryBarRef.current;
    if (!bar) return;

    const parsePrimaryMetric = (display: string) => {
      const m = /^([<+\-~]?)(\d+(?:\.\d+)?)([%sx+]*)$/.exec(display.trim());
      if (!m) return null;
      const numStr = m[2];
      const dotIdx = numStr.indexOf(".");
      return {
        prefix: m[1] ?? "",
        target: parseFloat(numStr),
        decimals: dotIdx >= 0 ? numStr.length - dotIdx - 1 : 0,
        suffix: m[3] ?? "",
      };
    };

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rafRefresh = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
      refreshScrollMetrics();
    });
    const timerRefresh = window.setTimeout(() => {
      ScrollTrigger.refresh();
      refreshScrollMetrics();
    }, 220);

    const ctx = gsap.context(() => {
      if (reduced) {
        caseStudy.specReadouts.forEach((spec, idx) => {
          const valEl = metricValRefs.current[idx];
          if (valEl) valEl.textContent = spec.primaryDisplay;
          const fillEl = utilFillRefs.current[idx];
          if (fillEl && typeof spec.utilizationPct === "number") {
            fillEl.style.width = `${spec.utilizationPct}%`;
          }
        });
        return;
      }

      // Initialize values cleanly at zero-state before ScrollTrigger entry
      caseStudy.specReadouts.forEach((spec, idx) => {
        const valEl = metricValRefs.current[idx];
        const parsed = parsePrimaryMetric(spec.primaryDisplay);
        if (valEl && parsed) {
          valEl.textContent =
            parsed.target === 0
              ? "09"
              : `${parsed.prefix}${(0).toFixed(parsed.decimals)}${parsed.suffix}`;
        }
      });

      ScrollTrigger.create({
        trigger: bar,
        start: "top 76%",
        once: true,
        refreshPriority: -1,
        onEnter: () => {
          caseStudy.specReadouts.forEach((spec, idx) => {
            const valEl = metricValRefs.current[idx];
            const cellEl = telemetryCellRefs.current[idx];
            const parsed = parsePrimaryMetric(spec.primaryDisplay);

            if (valEl && parsed) {
              if (parsed.target === 0) {
                const frames = ["09", "07", "04", "02", "01", "00"];
                const seq = { step: 0 };
                gsap.to(seq, {
                  step: frames.length,
                  duration: 0.72,
                  delay: idx * 0.06,
                  ease: "power2.out",
                  onUpdate: () => {
                    const frameIdx = Math.min(frames.length - 1, Math.floor(seq.step));
                    valEl.textContent = frames[frameIdx];
                  },
                  onComplete: () => {
                    valEl.textContent = spec.primaryDisplay;
                    if (cellEl) {
                      const glowHex =
                        spec.accent === "gold"
                          ? "rgba(229,184,105,0.45)"
                          : "rgba(56,189,248,0.45)";
                      gsap.fromTo(
                        cellEl,
                        { boxShadow: `inset 0 0 0 1px ${glowHex}` },
                        { boxShadow: "inset 0 0 0 1px transparent", duration: 0.65, ease: "power2.out" }
                      );
                    }
                  },
                });
              } else {
                const { prefix, target, decimals, suffix } = parsed;
                const factor = Math.pow(10, decimals);
                const counter = { v: 0 };
                gsap.to(counter, {
                  v: target,
                  duration: 0.9,
                  delay: idx * 0.06,
                  ease: "power3.out",
                  onUpdate: () => {
                    const rounded = Math.round(counter.v * factor) / factor;
                    if (Math.abs(rounded - target) < 0.5 / factor) {
                      valEl.textContent = spec.primaryDisplay;
                    } else {
                      valEl.textContent = `${prefix}${rounded.toFixed(decimals)}${suffix}`;
                    }
                  },
                  onComplete: () => {
                    valEl.textContent = spec.primaryDisplay;
                  },
                });
              }
            }

            const fillEl = utilFillRefs.current[idx];
            if (fillEl && typeof spec.utilizationPct === "number") {
              gsap.fromTo(
                fillEl,
                { width: "0%" },
                {
                  width: `${spec.utilizationPct}%`,
                  duration: 0.9,
                  delay: idx * 0.06,
                  ease: "power3.out",
                }
              );
            }
          });
        },
      });
    }, bar);

    return () => {
      cancelAnimationFrame(rafRefresh);
      window.clearTimeout(timerRefresh);
      ctx.revert();
    };
  }, [caseStudy]);

  // Recalculate live scroll metrics after Spec Ledger drawer transition settles
  useEffect(() => {
    const timer = window.setTimeout(() => {
      refreshScrollMetrics();
      ScrollTrigger.refresh();
    }, 260);
    return () => window.clearTimeout(timer);
  }, [openSpecIdx]);

  // Footer Next Dossier desktop-only hover glide, top beam sweep & ambient glow
  useEffect(() => {
    const card = nextCardRef.current;
    const title = nextTitleRef.current;
    const arrow = nextArrowRef.current;
    const glow = nextGlowRef.current;
    const beam = nextBeamRef.current;
    if (!card || !arrow || !glow || !beam) return;

    const mm = gsap.matchMedia();

    mm.add(
      "(min-width: 768px) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
      () => {
        const onEnter = () => {
          if (title) {
            gsap.to(title, { x: 8, duration: 0.3, ease: "power3.out" });
          }
          gsap.to(arrow, { x: 6, duration: 0.25, ease: "power2.out" });
          gsap.to(glow, { opacity: 1, duration: 0.28, ease: "power2.out" });
          gsap.fromTo(
            beam,
            { scaleX: 0, opacity: 1 },
            { scaleX: 1, opacity: 1, duration: 0.35, ease: "power3.out" }
          );
        };

        const onLeave = () => {
          if (title) {
            gsap.to(title, { x: 0, duration: 0.28, ease: "power2.out" });
          }
          gsap.to(arrow, { x: 0, duration: 0.25, ease: "power2.out" });
          gsap.to(glow, { opacity: 0, duration: 0.28, ease: "power2.out" });
          gsap.to(beam, { scaleX: 0, opacity: 0, duration: 0.25, ease: "power2.out" });
        };

        card.addEventListener("mouseenter", onEnter);
        card.addEventListener("mouseleave", onLeave);

        return () => {
          card.removeEventListener("mouseenter", onEnter);
          card.removeEventListener("mouseleave", onLeave);
        };
      }
    );

    return () => {
      mm.revert();
    };
  }, [nextProject.slug]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const primaryScrollTarget = project.demoVideo || isForecast ? "demo" : "architecture";
  const posterSrc = project.demoVideo
    ? project.demoVideo.replace(/\.mp4$/, "-poster.jpg")
    : undefined;

  const dossierNumLabel = caseStudy.indexLabel.replace(" / ", " OF ");
  const nextNumLabel = nextProject.index;
  const hasGithubLink = project.links.some((l) => l.label.toLowerCase().includes("github"));

  const workflowCells = [
    {
      code: "01 // WORKFLOW BOTTLENECK",
      accentHex: "#38BDF8",
      data: caseStudy.summaryStrip.bottleneck,
    },
    {
      code: "02 // SYSTEM BUILT",
      accentHex: "#E5B869",
      data: caseStudy.summaryStrip.systemBuilt,
    },
    {
      code: "03 // BUSINESS IMPACT",
      accentHex: "#38BDF8",
      data: caseStudy.summaryStrip.businessImpact,
    },
  ];

  return (
    <main className="relative min-h-screen w-full bg-[#060709] font-sans text-[#F4F5F7]">
      {/* Architectural Blueprint Grid + Directional Obsidian Lighting */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.022) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.022) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
            maskImage:
              "radial-gradient(ellipse 90% 80% at 50% 25%, #000 45%, transparent 100%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 90% 80% at 50% 25%, #000 45%, transparent 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(circle 720px at 14% 8%, ${topSpotlightColor}, transparent 72%)`,
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(circle 680px at 84% 58%, ${midCounterColor}, transparent 74%)`,
          }}
        />
      </div>

      {(isSynapse || isForecast || isPaperChat || isLumen) && <SiliconBusSpine />}
      <SpotlightIndexRail />

      {/* SECTION 01: DOSSIER COVER & FLUSH 3-COLUMN WORKFLOW RAIL */}
      <div className="relative px-2 sm:px-6">
        <section
          id="overview"
          ref={overviewRef}
          className="relative mx-auto max-w-6xl border-x border-b border-white/[0.08]"
        >
          <CadCrosshair position="bottom-left" />
          <CadCrosshair position="bottom-right" />

          {/* Top Calibration Strip */}
          <div className="relative z-[40] flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[rgba(12,14,19,0.65)] px-4 py-3 font-mono text-[11px] tabular-nums tracking-[0.12em] sm:px-6">
            <div className="flex items-center gap-3">
              <Link
                href="/#work"
                className="inline-flex items-center gap-2 text-[#8A909E] transition-colors hover:text-[#E5B869]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>RETURN TO WORK</span>
              </Link>
              <span className="hidden text-white/20 sm:inline">|</span>
              <button
                type="button"
                aria-expanded={activeDrawer === "dossiers"}
                onClick={toggleDossiers}
                className={`inline-flex items-center gap-1.5 transition-colors ${
                  activeDrawer === "dossiers"
                    ? "text-[#F4F5F7]"
                    : "text-[#8A909E] hover:text-[#F4F5F7]"
                }`}
              >
                <span>DOSSIERS</span>
                <span className="text-[#E5B869]">
                  {activeDrawer === "dossiers" ? "[ - ]" : "[ + ]"}
                </span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#8A909E]">
              <span className="text-[#F4F5F7]">DOSSIER // {dossierNumLabel}</span>
              <span className="hidden text-white/20 sm:inline">|</span>
              {isSynapse ? (
                <span
                  className={`transition-colors duration-200 ${
                    clockActive ? "text-[#E5B869]" : "text-[#8A909E]"
                  }`}
                >
                  CLK: 100.00 MHz // ARTIX-7 // EDGE READY
                </span>
              ) : isForecast ? (
                <span
                  className={`transition-colors duration-200 ${
                    originActive ? "text-[#E5B869]" : "text-[#8A909E]"
                  }`}
                >
                  ORIGIN T_0 // CAUSAL GUARD: LOCKED // 94 PYTEST PASS
                </span>
              ) : isPaperChat ? (
                <span
                  className={`transition-colors duration-200 ${
                    probeActive ? "text-[#38BDF8]" : "text-[#8A909E]"
                  }`}
                >
                  RAM: &lt;80MB // STREAM: 800 t/s SSE // GROUNDED RAG
                </span>
              ) : isLumen ? (
                <span
                  className={`transition-colors duration-200 ${
                    laneActive ? "text-[#38BDF8]" : "text-[#8A909E]"
                  }`}
                >
                  3x PARALLEL SSE // JACCARD CONSENSUS // LIVE ROUTER
                </span>
              ) : (
                <span>TARGET: {caseStudy.targetHardware}</span>
              )}
              <span className="hidden text-white/20 sm:inline">|</span>
              <span className="inline-flex items-center gap-1.5 text-[#E5B869]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E5B869] shadow-[0_0_8px_#E5B869]" />
                <span>STATUS: {caseStudy.statusLabel}</span>
              </span>
              <span className="hidden text-white/20 sm:inline">|</span>
              <button
                type="button"
                aria-expanded={activeDrawer === "ai"}
                onClick={toggleAI}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E5B869]/30 bg-[#E5B869]/10 px-2.5 py-0.5 text-[10px] font-medium text-[#E5B869] transition-colors hover:border-[#E5B869]/60 hover:bg-[#E5B869]/20"
              >
                <Sparkles className="h-3 w-3" />
                <span>Ask AI</span>
              </button>
            </div>
          </div>

          {/* Hero Stage */}
          <div
            ref={heroStageRef}
            className="relative z-10 overflow-hidden px-4 py-10 sm:px-8 sm:py-12 lg:py-14"
          >
            {isSynapse && (
              <SynapseHeroBackdrop
                stageRef={heroStageRef}
                onPointerTelemetryChange={setClockActive}
              />
            )}
            {isForecast && (
              <ForecastHeroBackdrop
                stageRef={heroStageRef}
                onOriginChange={setOriginActive}
              />
            )}
            {isPaperChat && (
              <PaperChatHeroBackdrop
                stageRef={heroStageRef}
                onProbeChange={setProbeActive}
              />
            )}
            {isLumen && (
              <LumenHeroBackdrop
                stageRef={heroStageRef}
                onLaneChange={setLaneActive}
              />
            )}

            {/* Oversized Watermarked Blueprint Index */}
            <div
              aria-hidden="true"
              className="font-display pointer-events-none absolute -top-4 right-4 select-none text-[11rem] leading-none font-bold !tracking-[-0.04em] text-[#F4F5F7] opacity-[0.03] md:right-8 md:text-[17rem]"
            >
              {project.index}
            </div>

            <div className="relative z-10 max-w-4xl">
              <div className="mb-4 flex flex-wrap items-center gap-2">
                {caseStudy.categoryPills.map((pill) => (
                  <span
                    key={pill}
                    className="rounded-[2px] border border-white/[0.1] bg-[rgba(12,14,19,0.9)] px-2.5 py-1 font-mono text-[10px] tracking-[0.12em] text-[#8A909E] uppercase"
                  >
                    {pill}
                  </span>
                ))}
              </div>

              <div className="flex items-start gap-2 sm:gap-3">
                <span className="mt-1 font-mono text-xs font-semibold tabular-nums tracking-[0.1em] text-[#E5B869] sm:text-sm">
                  {project.index}
                </span>
                <h1
                  ref={titleRef}
                  className="font-display bg-gradient-to-b from-[#F4F5F7] to-[#B4BAC6] bg-clip-text text-[clamp(2.35rem,4.5vw,4.25rem)] leading-[0.98] font-bold !tracking-[-0.04em] text-transparent"
                >
                  {project.title}
                </h1>
              </div>

              <p className="mt-5 max-w-3xl font-sans text-[15px] leading-relaxed text-[#8A909E] sm:text-base">
                {caseStudy.subtitle}
              </p>

              {/* Sharp Square-Cornered Action Row */}
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => scrollToSection(primaryScrollTarget)}
                  className="inline-flex items-center gap-2 rounded-[2px] bg-[#F4F5F7] px-5 py-2.5 text-sm font-semibold text-[#060709] transition-colors hover:bg-[#E5B869]"
                >
                  <span>{caseStudy.demoButtonLabel}</span>
                  <ArrowDown className="h-4 w-4" />
                </button>

                {!hasGithubLink && (
                  <button
                    type="button"
                    onClick={() => scrollToSection("specs")}
                    className="inline-flex items-center gap-2 rounded-[2px] border border-white/[0.14] bg-[rgba(12,14,19,0.9)] px-4 py-2.5 font-mono text-xs text-[#F4F5F7] transition-colors hover:border-[#E5B869]/60 hover:text-[#E5B869]"
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    <span>Inspect Source</span>
                  </button>
                )}

                {(isForecast
                  ? project.links.filter((l) => l.label.toLowerCase().includes("github"))
                  : project.links
                ).map((link) => {
                  const isGithub = link.label.toLowerCase().includes("github");
                  return (
                    <a
                      key={link.href}
                      href={link.href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-[2px] border border-white/[0.14] bg-[rgba(12,14,19,0.9)] px-4 py-2.5 font-mono text-xs text-[#F4F5F7] transition-colors hover:border-[#E5B869]/60 hover:text-[#E5B869]"
                    >
                      {isGithub ? (
                        <Code2 className="h-3.5 w-3.5" />
                      ) : (
                        <ExternalLink className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {isGithub
                          ? "Inspect Source"
                          : isPaperChat && link.label.toLowerCase().includes("live")
                          ? "Launch Live App"
                          : isLumen && link.label.toLowerCase().includes("live")
                          ? "Launch Live Dashboard"
                          : link.label}
                      </span>
                    </a>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Flush 3-Column Workflow Rail */}
          <div className="relative z-10">
            <CadCrosshair position="top-left" />
            <CadCrosshair position="top-right" />

            <SpecularGrid
              accent={caseStudy.demoAccent}
              className="grid-cols-1 md:grid-cols-3"
            >
              {workflowCells.map((cell, idx) => (
                <CadAssembleCell
                  key={cell.code}
                  accentHex={cell.accentHex}
                  index={idx}
                  immediate
                  className="bg-[#0C0E13] p-5 transition-colors duration-200 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#11141C] sm:p-6"
                >
                  <div
                    style={{ color: cell.accentHex }}
                    className="font-mono text-[11px] tabular-nums tracking-[0.14em]"
                  >
                    {cell.code}
                  </div>

                  <p className="mt-2.5 font-sans text-[15px] font-medium leading-snug tracking-[-0.015em] text-[#F4F5F7]">
                    {cell.data.claim}{" "}
                    <strong style={{ color: cell.accentHex }} className="font-semibold">
                      {cell.data.metric}
                    </strong>
                    {cell.data.claimTail ? ` ${cell.data.claimTail}` : ""}
                  </p>

                  <p className="mt-1.5 font-sans text-xs leading-snug text-[#8A909E] sm:text-[13px]">
                    {cell.data.proof}
                  </p>
                </CadAssembleCell>
              ))}
            </SpecularGrid>
          </div>
        </section>
      </div>

      {/* SECTION 02: ARCHITECTURE STAGE (Unconstrained for sticky scroll stages) */}
      <section id="architecture" className="relative z-10 w-full border-b border-white/[0.08]">
        {isSynapse ? (
          <SynapseExplodedStack />
        ) : isForecast ? (
          <LeakGuardTimeline />
        ) : isPaperChat ? (
          <PaperChatRagDissection />
        ) : isLumen ? (
          <LumenParallelRouting />
        ) : (
          <div className="px-2 sm:px-6">
            <div className="mx-auto max-w-6xl border-x border-white/[0.08] px-4 py-10 sm:px-8">
              <ProjectBreakdown slug={project.slug} />
            </div>
          </div>
        )}
      </section>

      {/* SECTION 03: TEST-BENCH MEDIA CHASSIS */}
      <div className="relative z-10 px-2 sm:px-6">
        <section
          id="demo"
          className="relative mx-auto max-w-6xl border-x border-b border-white/[0.08] px-4 py-16 sm:px-8 sm:py-20"
        >
          <CadCrosshair position="top-left" />
          <CadCrosshair position="top-right" />
          <CadCrosshair position="bottom-left" />
          <CadCrosshair position="bottom-right" />

          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="font-mono text-xs tracking-[0.14em] text-[#E5B869]">
                03 // TEST-BENCH MEDIA CHASSIS
              </div>
              <h2 className="font-display mt-1.5 text-2xl font-bold !tracking-[-0.04em] text-[#F4F5F7] sm:text-3xl">
                {isForecast ? "Dual Domain Live Dashboards" : "Recorded System Walkthrough"}
              </h2>
            </div>
            <span className="font-mono text-[11px] tabular-nums tracking-[0.12em] text-[#8A909E]">
              {caseStudy.mediaMeta}
            </span>
          </div>

          {isForecast ? (
            <ForecastLiveDemoBay />
          ) : project.demoVideo && posterSrc ? (
            <SpotlightMediaBay
              videoSrc={project.demoVideo}
              posterSrc={posterSrc}
              title={project.title}
              caption={caseStudy.demoCaption ?? project.title.toUpperCase()}
              mediaMeta={caseStudy.mediaMeta}
              accent={caseStudy.demoAccent}
              playLabel={isPaperChat || isLumen ? "PLAY SYSTEM DEMO" : undefined}
              liveUrl={isPaperChat || isLumen ? liveAppUrl : undefined}
              liveLabel={isLumen ? "Launch Live Dashboard" : "Launch Live App"}
            />
          ) : (
            <div className="relative rounded-[2px] border border-white/[0.08] bg-[rgba(12,14,19,0.9)] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] sm:p-8">
              <div className="font-mono text-xs tracking-[0.12em] text-[#38BDF8]">
                {caseStudy.demoCaption ?? "INTERACTIVE DEPLOYMENT"}
              </div>
              <p className="mt-3 max-w-2xl font-sans text-[15px] leading-relaxed text-[#8A909E]">
                Inspect the live deployed dashboards and verification artifacts directly via the links below.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                {project.links.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-[2px] border border-white/[0.14] bg-[#060709] px-4 py-2 font-mono text-xs text-[#F4F5F7] transition-colors hover:border-[#38BDF8]/60 hover:text-[#38BDF8]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>{link.label}</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* SECTION 04: IMPACT & PRODUCTION TRANSFER */}
      <div className="relative z-10 px-2 sm:px-6">
        <section
          id="impact"
          className="relative mx-auto max-w-6xl border-x border-b border-white/[0.08] pt-16 sm:pt-20"
        >
          <CadCrosshair position="bottom-left" />
          <CadCrosshair position="bottom-right" />

          <div className="px-4 pb-8 sm:px-8">
            <div className="font-mono text-xs tracking-[0.14em] text-[#E5B869]">
              04 // IMPACT &amp; PRODUCTION TRANSFER
            </div>
            <h2 className="font-display mt-1.5 text-2xl font-bold !tracking-[-0.04em] text-[#F4F5F7] sm:text-3xl">
              Verified Benchmarks &amp; Team Impact
            </h2>
          </div>

          {/* Flush 4-Column Instrument Telemetry Bar (Locked Single-Line Baseline) */}
          <SpecularGrid
            containerRef={telemetryBarRef}
            accent={caseStudy.demoAccent}
            className="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
          >
            {caseStudy.specReadouts.map((spec, idx) => (
              <div
                key={spec.label}
                ref={(el) => {
                  telemetryCellRefs.current[idx] = el;
                }}
                onMouseEnter={() => {
                  if (spec.floorplanRegion) setHoveredFloorplanRegion(spec.floorplanRegion);
                }}
                onMouseLeave={() => {
                  if (spec.floorplanRegion) setHoveredFloorplanRegion(null);
                }}
                className="relative flex flex-col justify-between bg-[#0C0E13] p-6 transition-colors duration-200 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#11141C]"
              >
                <div>
                  <div className="flex items-baseline gap-2.5 whitespace-nowrap">
                    <span
                      ref={(el) => {
                        metricValRefs.current[idx] = el;
                      }}
                      className={`font-display inline-block shrink-0 text-[clamp(2rem,3.5vw,3rem)] leading-none font-bold !tracking-[-0.04em] tabular-nums ${
                        spec.accent === "gold" ? "text-[#E5B869]" : "text-[#38BDF8]"
                      }`}
                    >
                      {spec.primaryDisplay}
                    </span>
                    <span className="shrink-0 font-mono text-sm font-normal tabular-nums text-[#8A909E]">
                      {spec.inlineUnit}
                    </span>
                  </div>

                  <div className="mt-3 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#F4F5F7]">
                    {spec.label}
                  </div>
                  <div className="mt-1 font-sans text-xs text-[#8A909E]">{spec.sublabel}</div>
                </div>

                {typeof spec.utilizationPct === "number" && (
                  <div className="mt-5 h-[2px] w-full bg-white/[0.08]">
                    <div
                      ref={(el) => {
                        utilFillRefs.current[idx] = el;
                      }}
                      style={{ width: "0%" }}
                      className="h-full bg-[#E5B869]"
                    />
                  </div>
                )}
              </div>
            ))}
          </SpecularGrid>

          {/* Enterprise Workflow Transfer Grid */}
          <div className="px-4 py-5 sm:px-8">
            <div className="font-mono text-[11px] tracking-[0.14em] text-[#8A909E]">
              PRODUCTION TRANSFER // ENTERPRISE WORKFLOW
            </div>
          </div>

          <SpecularGrid
            accent={caseStudy.demoAccent}
            className="grid-cols-1 md:grid-cols-3"
          >
            {[
              {
                code: "TARGET TEAMS",
                accentHex: "#38BDF8",
                col: caseStudy.enterpriseTransfer.targetTeams,
              },
              {
                code: "WORKFLOW UPGRADE",
                accentHex: "#E5B869",
                col: caseStudy.enterpriseTransfer.workflowUpgrade,
              },
              {
                code: "DAY-1 DEPLOYMENT VALUE",
                accentHex: "#38BDF8",
                col: caseStudy.enterpriseTransfer.deploymentValue,
              },
            ].map((item, idx) => (
              <CadAssembleCell
                key={item.code}
                accentHex={item.accentHex}
                index={idx}
                className="bg-[#0C0E13] p-6 transition-colors duration-200 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#11141C] sm:p-7"
              >
                <div
                  style={{ color: item.accentHex }}
                  className="font-mono text-[11px] tracking-[0.14em]"
                >
                  {item.code}
                </div>
                <h3 className="font-display mt-2.5 text-lg font-semibold tracking-[-0.02em] text-[#F4F5F7]">
                  {item.col.headline}
                </h3>
                <p className="mt-1.5 font-sans text-sm leading-relaxed text-[#8A909E]">
                  {item.col.detail}
                </p>
              </CadAssembleCell>
            ))}
          </SpecularGrid>
        </section>
      </div>

      {/* SECTION 05: INTERACTIVE BENCH & SPEC LEDGER */}
      <div className="relative z-10 px-2 sm:px-6">
        <section
          id="specs"
          className="relative mx-auto max-w-6xl border-x border-b border-white/[0.08] pt-16 sm:pt-20"
        >
          <CadCrosshair position="bottom-left" />
          <CadCrosshair position="bottom-right" />

          <div className="px-4 pb-8 sm:px-8">
            <div className="font-mono text-xs tracking-[0.14em] text-[#38BDF8]">
              05 // INTERACTIVE BENCH &amp; SPECS
            </div>
            <h2 className="font-display mt-1.5 text-2xl font-bold !tracking-[-0.04em] text-[#F4F5F7] sm:text-3xl">
              Live Execution Bench &amp; Architecture Ledger
            </h2>
          </div>

          {/* Playable Execution Bench */}
          <div className="border-t border-white/[0.08]">
            {isSynapse && (
              <SynapseExecutionBench highlightedRegion={hoveredFloorplanRegion} />
            )}
            {isForecast && <ForecastBacktestBench />}
            {isPaperChat && <PaperChatRetrievalBench />}
            {isLumen && <LumenConsensusBench />}
          </div>

          {/* Interactive Architecture Spec Ledger */}
          <SpecularGrid accent={caseStudy.demoAccent} className="grid-cols-1">
            {caseStudy.specLedger.map((row, idx) => {
              const isOpen = openSpecIdx === idx;
              const accentHex = row.accent === "gold" ? "#E5B869" : "#38BDF8";
              return (
                <div key={row.specId} className="group relative bg-[#0C0E13]">
                  {/* Desktop hover / open 2px left accent bar */}
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: accentHex }}
                    className={`pointer-events-none absolute top-0 bottom-0 left-0 w-[2px] transition-opacity duration-200 ${
                      isOpen
                        ? "opacity-100"
                        : "opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
                    }`}
                  />

                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenSpecIdx(isOpen ? null : idx)}
                    className="grid w-full grid-cols-1 items-center gap-2 px-4 py-4 text-left transition-colors duration-200 hover:bg-[#11141C] sm:px-8 lg:grid-cols-12 lg:gap-4"
                  >
                    <span className="font-mono text-xs tabular-nums text-[#8A909E] lg:col-span-2">
                      {row.specId}
                    </span>

                    <span className="font-display text-base font-semibold !tracking-[-0.02em] text-[#F4F5F7] lg:col-span-3">
                      {row.subsystem}
                    </span>

                    <span className="lg:col-span-2">
                      <span
                        style={{ color: accentHex }}
                        className="inline-flex w-fit rounded-[2px] border border-white/[0.12] bg-[#060709] px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums tracking-[0.08em]"
                      >
                        {row.metricTag}
                      </span>
                    </span>

                    <span className="font-sans text-[14px] leading-snug text-[#8A909E] lg:col-span-4">
                      {row.decision}
                    </span>

                    <span className="flex justify-end whitespace-nowrap font-mono text-xs tabular-nums lg:col-span-1">
                      {isOpen ? (
                        <span className="text-[#E5B869]">[ - ]</span>
                      ) : (
                        <span className="text-[#8A909E] transition-colors group-hover:text-[#F4F5F7]">
                          [ + ]
                        </span>
                      )}
                    </span>
                  </button>

                  {/* Smooth Inset Breakdown Drawer (Structured Key-Value Technical Grid) */}
                  <div
                    className={`grid transition-[grid-template-rows] duration-[250ms] ease-out ${
                      isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="grid grid-cols-1 divide-y divide-white/[0.08] border-t border-white/[0.08] bg-[#060709] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                        {row.deepDiveSpecs.map((kv) => (
                          <div key={kv.key} className="px-4 py-3.5 sm:px-6">
                            <div
                              style={{ color: accentHex }}
                              className="font-mono text-[10px] tracking-[0.14em]"
                            >
                              {kv.key}
                            </div>
                            <div className="mt-1 font-sans text-xs leading-relaxed text-[#F4F5F7]/90 sm:text-[13px]">
                              {kv.value}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </SpecularGrid>

          {/* Silicon Pin Tech Strip */}
          <div className="flex flex-wrap items-center gap-2 px-4 py-6 sm:px-8">
            <span className="mr-2 font-mono text-[11px] tracking-[0.14em] text-[#8A909E]">
              SILICON &amp; STACK PINS:
            </span>
            {project.stack.map((tech) => (
              <span
                key={tech}
                className="rounded-[2px] border border-white/[0.1] bg-[rgba(12,14,19,0.9)] px-2.5 py-1 font-mono text-[11px] text-[#F4F5F7] transition-colors hover:border-white/35"
              >
                {tech}
              </span>
            ))}
          </div>
        </section>
      </div>

      {/* KINETIC NEXT DOSSIER PAGINATION BANNER */}
      <footer className="relative z-10 px-2 pb-16 sm:px-6">
        <div className="relative mx-auto max-w-6xl border-x border-b border-white/[0.08]">
          <CadCrosshair position="bottom-left" />
          <CadCrosshair position="bottom-right" />

          <Link
            ref={nextCardRef}
            data-next-dossier
            href={`/projects/${nextProject.slug}`}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                return;
              }
              if (!nextMeta) return;
              e.preventDefault();
              navigateWithWipe(
                `/projects/${nextProject.slug}`,
                nextMeta.wipeLabel,
                nextMeta.accent
              );
            }}
            className="group relative flex flex-col justify-between gap-6 overflow-hidden bg-[#060709] px-4 py-9 sm:px-8 sm:py-11 md:flex-row md:items-center"
          >
            {/* 1px Top Hover Beam Sweep */}
            <div
              ref={nextBeamRef}
              data-next-beam
              aria-hidden="true"
              className="pointer-events-none absolute top-0 right-0 left-0 h-[1px] origin-left scale-x-0 opacity-0"
              style={{
                backgroundColor: nextMeta?.accentHex ?? "#E5B869",
                boxShadow: `0 0 12px ${nextMeta?.accentHex ?? "#E5B869"}`,
              }}
            />
            <div
              ref={nextGlowRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-0"
              style={{
                background: `radial-gradient(640px circle at 84% 50%, ${
                  nextMeta?.accent === "cyan"
                    ? "rgba(56,189,248,0.09)"
                    : "rgba(229,184,105,0.09)"
                }, transparent 70%)`,
              }}
            />

            <div className="relative z-10 min-w-0 flex-1">
              <div
                style={{ color: nextMeta?.accentHex ?? "#E5B869" }}
                className="font-mono text-xs tabular-nums tracking-[0.14em]"
              >
                NEXT DOSSIER // {nextNumLabel}
              </div>
              <div
                ref={nextTitleRef}
                data-next-title
                className="font-display mt-2 text-3xl font-bold !tracking-[-0.04em] text-[#F4F5F7] sm:text-4xl lg:text-5xl"
              >
                {nextProject.title}
              </div>
              <p className="mt-2 max-w-xl font-sans text-[15px] text-[#8A909E]">
                {nextProject.tagline}
              </p>
            </div>

            <div className="relative z-10 flex shrink-0 items-center justify-between gap-5 md:justify-end">
              {nextMeta && (
                <div className="hidden w-[220px] shrink-0 flex-col gap-2 md:flex">
                  <div className="relative aspect-[16/10] w-full overflow-hidden border border-white/[0.12] bg-[#0C0E13]">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0.5 left-1 z-20 font-mono text-[9px] leading-none text-white/35"
                    >
                      +
                    </span>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0.5 right-1 z-20 font-mono text-[9px] leading-none text-white/35"
                    >
                      +
                    </span>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-0.5 left-1 z-20 font-mono text-[9px] leading-none text-white/35"
                    >
                      +
                    </span>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute right-1 bottom-0.5 z-20 font-mono text-[9px] leading-none text-white/35"
                    >
                      +
                    </span>
                    <img
                      data-next-poster
                      src={nextMeta.poster}
                      alt={`${nextProject.title} preview poster`}
                      className="h-full w-full scale-100 object-cover opacity-60 grayscale-[35%] transition-all duration-300 ease-out group-hover:scale-[1.03] group-hover:opacity-100 group-hover:grayscale-0"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      style={{
                        color: nextMeta.accentHex,
                        borderColor: `${nextMeta.accentHex}44`,
                      }}
                      className="border bg-[#0C0E13] px-2 py-0.5 font-mono text-[10px] tabular-nums tracking-[0.12em]"
                    >
                      {nextMeta.shortPill}
                    </span>
                    <span className="font-mono text-[10px] tabular-nums tracking-[0.12em] text-[#8A909E]">
                      {nextNumLabel}
                    </span>
                  </div>
                </div>
              )}

              <span
                ref={nextArrowRef}
                data-next-arrow
                className="inline-flex h-12 w-12 shrink-0 items-center justify-center border border-white/[0.14] bg-[#0C0E13] text-[#F4F5F7] transition-colors group-hover:border-white/40"
              >
                <ArrowRight className="h-5 w-5" />
              </span>
            </div>
          </Link>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-[#060709] px-4 py-3.5 sm:px-8">
            <span className="font-mono text-[11px] tracking-[0.12em] text-[#8A909E]">
              FULL ENGINEERING ARCHIVE // 11 BUILDS
            </span>
            <Link
              href="/#archive"
              className="inline-flex items-center gap-2 font-mono text-xs tracking-[0.08em] text-[#38BDF8] transition-colors hover:text-[#E5B869]"
            >
              <span>VIEW ALL 11 ARCHIVE BUILDS -&gt;</span>
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
