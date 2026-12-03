"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";
import SpecularGrid from "@/components/spotlight/SpecularGrid";
import { useShellDrawer } from "@/components/shell/ShellDrawerContext";
import { useRouteTransition } from "@/components/shell/RouteTransitionContext";
import type { ProjectItem } from "@/data/projects";
import ArchiveBackdrop from "./ArchiveBackdrop";

interface ArchiveDossierTemplateProps {
  project: ProjectItem;
  prevProject: ProjectItem;
  nextProject: ProjectItem;
  isDeepDive?: boolean;
  featuredModule?: ReactNode;
}

export default function ArchiveDossierTemplate({
  project,
  prevProject,
  nextProject,
  isDeepDive = false,
  featuredModule,
}: ArchiveDossierTemplateProps) {
  const { openDossiers } = useShellDrawer();
  const { navigateWithWipe } = useRouteTransition();

  const rootRef = useRef<HTMLElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const workflowRef = useRef<HTMLElement>(null);
  const featuredRef = useRef<HTMLElement>(null);
  const breakdownRef = useRef<HTMLElement>(null);

  const isHardware = project.category === "Hardware & FPGA";
  const accent: "gold" | "cyan" = isHardware ? "gold" : "cyan";
  const accentHex = isHardware ? "#E5B869" : "#38BDF8";
  const accentTextClass = isHardware ? "text-[#E5B869]" : "text-[#38BDF8]";
  const accentBgClass = isHardware ? "bg-[#E5B869]" : "bg-[#38BDF8]";
  const accentPillClass = isHardware
    ? "border-[#E5B869]/30 bg-[#E5B869]/[0.08] text-[#E5B869]"
    : "border-[#38BDF8]/30 bg-[#38BDF8]/[0.08] text-[#38BDF8]";
  const chipHoverClass = isHardware
    ? "[@media(hover:hover)]:hover:border-[#E5B869]/45 [@media(hover:hover)]:hover:text-[#E5B869]"
    : "[@media(hover:hover)]:hover:border-[#38BDF8]/45 [@media(hover:hover)]:hover:text-[#38BDF8]";

  const prevAccent: "gold" | "cyan" =
    prevProject.category === "Hardware & FPGA" ? "gold" : "cyan";
  const nextAccent: "gold" | "cyan" =
    nextProject.category === "Hardware & FPGA" ? "gold" : "cyan";

  const dossier = project.archiveDossier ?? {
    bottleneck: project.tagline,
    systemBuilt: project.summary,
    impact: project.workflowImpact,
    domain: project.category,
    scope: project.kicker,
    deliverable: project.workflowImpact,
  };

  // Top 2px reading progress hairline scaled via GPU transform
  useEffect(() => {
    const barEl = progressBarRef.current;
    if (!barEl) return;

    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      barEl.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };

    const scheduleUpdate = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, [project.slug]);

  // Anchor AI header choreography + one-shot viewport reveals (zero ScrollTrigger pins)
  useEffect(() => {
    const rootEl = rootRef.current;
    if (!rootEl) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const observers: IntersectionObserver[] = [];

    const ctx = gsap.context(() => {
      // 1. Mount header entrance with Anchor AI blur-to-sharp snap
      gsap.fromTo(
        '[data-anim="utility-rail"]',
        { opacity: 0, y: -8, willChange: "transform, opacity" },
        {
          opacity: 1,
          y: 0,
          duration: 0.35,
          ease: "power3.out",
          clearProps: "willChange,transform",
        }
      );

      gsap.fromTo(
        '[data-anim="header-kicker"]',
        { opacity: 0, y: 10, willChange: "transform, opacity" },
        {
          opacity: 1,
          y: 0,
          duration: 0.4,
          delay: 0.04,
          ease: "power3.out",
          clearProps: "willChange,transform",
        }
      );

      gsap.fromTo(
        '[data-anim="header-title"]',
        {
          opacity: 0,
          y: 16,
          filter: "blur(12px)",
          willChange: "transform, opacity, filter",
        },
        {
          opacity: 1,
          y: 0,
          filter: "blur(0px)",
          duration: 0.6,
          ease: "expo.out",
          clearProps: "willChange,filter,transform",
        }
      );

      gsap.fromTo(
        '[data-anim="header-thesis"]',
        { opacity: 0, y: 12, willChange: "transform, opacity" },
        {
          opacity: 1,
          y: 0,
          duration: 0.48,
          delay: 0.09,
          ease: "power3.out",
          clearProps: "willChange,transform",
        }
      );

      const telemetryLine = rootEl.querySelector('[data-anim="telemetry-line"]');
      if (telemetryLine) {
        gsap.fromTo(
          telemetryLine,
          { scaleX: 0, willChange: "transform" },
          {
            scaleX: 1,
            duration: 0.55,
            delay: 0.14,
            ease: "expo.out",
            clearProps: "willChange,transform",
          }
        );
      }

      const telemetryCells = rootEl.querySelectorAll('[data-anim="telemetry-cell"]');
      if (telemetryCells.length > 0) {
        gsap.fromTo(
          telemetryCells,
          { opacity: 0, y: 12, willChange: "transform, opacity" },
          {
            opacity: 1,
            y: 0,
            duration: 0.42,
            stagger: 0.06,
            delay: 0.16,
            ease: "power3.out",
            clearProps: "willChange,transform",
          }
        );
      }

      const observeSectionOnce = (
        sectionEl: HTMLElement | null,
        prepare: () => void,
        animateIn: (immediate: boolean) => void
      ) => {
        if (!sectionEl) return;
        const rect = sectionEl.getBoundingClientRect();
        const initiallyVisible =
          rect.top < window.innerHeight * 0.96 && rect.bottom > 0;

        prepare();

        if (initiallyVisible) {
          animateIn(true);
          return;
        }

        const observer = new IntersectionObserver(
          (entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
              observer.disconnect();
              animateIn(false);
            }
          },
          { threshold: 0.08 }
        );
        observer.observe(sectionEl);
        observers.push(observer);
      };

      // 2. Workflow 3-col cards blueprint stagger
      observeSectionOnce(
        workflowRef.current,
        () => {
          const cards = workflowRef.current?.querySelectorAll(
            '[data-anim="workflow-card"]'
          );
          if (cards && cards.length > 0) {
            gsap.set(cards, {
              opacity: 0,
              y: 22,
              scale: 0.985,
              willChange: "transform, opacity",
            });
          }
        },
        (immediate) => {
          const cards = workflowRef.current?.querySelectorAll(
            '[data-anim="workflow-card"]'
          );
          if (cards && cards.length > 0) {
            gsap.to(cards, {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.52,
              stagger: 0.09,
              delay: immediate ? 0.2 : 0,
              ease: "power3.out",
              clearProps: "willChange,transform",
            });
          }
        }
      );

      // 3. Optional Tier 1.5 Featured Module slot reveal
      observeSectionOnce(
        featuredRef.current,
        () => {
          if (featuredRef.current) {
            gsap.set(featuredRef.current, {
              opacity: 0,
              y: 16,
              willChange: "transform, opacity",
            });
          }
        },
        (immediate) => {
          if (featuredRef.current) {
            gsap.to(featuredRef.current, {
              opacity: 1,
              y: 0,
              duration: 0.5,
              delay: immediate ? 0.24 : 0,
              ease: "power3.out",
              clearProps: "willChange,transform",
            });
          }
        }
      );

      // 4. Engineering Breakdown receipts, vertical tick bars, poster clip, & spec chassis
      observeSectionOnce(
        breakdownRef.current,
        () => {
          const scope = breakdownRef.current;
          if (!scope) return;
          const poster = scope.querySelector('[data-anim="poster-frame"]');
          const receipts = scope.querySelectorAll('[data-anim="receipt-item"]');
          const bars = scope.querySelectorAll('[data-anim="receipt-bar"]');
          const spec = scope.querySelector('[data-anim="spec-chassis"]');
          const chips = scope.querySelectorAll('[data-anim="stack-chip"]');

          if (poster) {
            gsap.set(poster, {
              clipPath: "inset(0% 0% 100% 0%)",
              willChange: "clip-path",
            });
          }
          if (receipts.length > 0) {
            gsap.set(receipts, {
              opacity: 0,
              x: -12,
              willChange: "transform, opacity",
            });
          }
          if (bars.length > 0) {
            gsap.set(bars, {
              scaleY: 0,
              willChange: "transform",
            });
          }
          if (spec) {
            gsap.set(spec, {
              opacity: 0,
              x: 16,
              willChange: "transform, opacity",
            });
          }
          if (chips.length > 0) {
            gsap.set(chips, {
              opacity: 0,
              y: 6,
              willChange: "transform, opacity",
            });
          }
        },
        (immediate) => {
          const scope = breakdownRef.current;
          if (!scope) return;
          const baseDelay = immediate ? 0.26 : 0;
          const poster = scope.querySelector('[data-anim="poster-frame"]');
          const receipts = scope.querySelectorAll('[data-anim="receipt-item"]');
          const bars = scope.querySelectorAll('[data-anim="receipt-bar"]');
          const spec = scope.querySelector('[data-anim="spec-chassis"]');
          const chips = scope.querySelectorAll('[data-anim="stack-chip"]');

          if (poster) {
            gsap.to(poster, {
              clipPath: "inset(0% 0% 0% 0%)",
              duration: 0.65,
              delay: baseDelay,
              ease: "expo.out",
              clearProps: "willChange,clipPath",
            });
          }
          if (receipts.length > 0) {
            gsap.to(receipts, {
              opacity: 1,
              x: 0,
              duration: 0.42,
              stagger: 0.07,
              delay: baseDelay + 0.04,
              ease: "power3.out",
              clearProps: "willChange,transform",
            });
          }
          if (bars.length > 0) {
            gsap.to(bars, {
              scaleY: 1,
              duration: 0.4,
              stagger: 0.07,
              delay: baseDelay + 0.06,
              ease: "power3.out",
              clearProps: "willChange,transform",
            });
          }
          if (spec) {
            gsap.to(spec, {
              opacity: 1,
              x: 0,
              duration: 0.5,
              delay: baseDelay + 0.05,
              ease: "power3.out",
              clearProps: "willChange,transform",
            });
          }
          if (chips.length > 0) {
            gsap.to(chips, {
              opacity: 1,
              y: 0,
              duration: 0.35,
              stagger: 0.035,
              delay: baseDelay + 0.14,
              ease: "power3.out",
              clearProps: "willChange,transform",
            });
          }
        }
      );
    }, rootRef);

    return () => {
      observers.forEach((observer) => observer.disconnect());
      ctx.revert();
    };
  }, [project.slug]);

  const handleWipeNav = (
    e: MouseEvent<HTMLAnchorElement>,
    href: string,
    label: string,
    targetAccent: "gold" | "cyan"
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    navigateWithWipe(href, label, targetAccent);
  };

  return (
    <main
      ref={rootRef}
      className="relative min-h-screen w-full text-[#F4F5F7] pt-24 pb-20 sm:pt-28 sm:pb-24 px-4 sm:px-8"
    >
      <ArchiveBackdrop accent={accent} index={project.index} />

      {/* Top 2px Domain-Tinted Reading Progress Hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 right-0 z-50 h-[2px]"
      >
        <div
          ref={progressBarRef}
          data-reading-progress="true"
          className="h-full w-full origin-left"
          style={{
            transform: "scaleX(0)",
            backgroundColor: accentHex,
            boxShadow: `0 0 10px ${accentHex}99`,
          }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-[1160px] space-y-10 sm:space-y-12">
        {/* 1. Top Utility Rail */}
        <div
          data-anim="utility-rail"
          className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4"
        >
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/"
              onClick={(e) => handleWipeNav(e, "/", "PORTFOLIO // INDEX", accent)}
              className="inline-flex min-h-[44px] items-center gap-2 border border-white/[0.08] bg-[#0C0E13]/90 px-3.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#8A909E] transition-colors hover:border-white/25 hover:text-[#F4F5F7]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>BACK TO PORTFOLIO</span>
            </Link>

            {isDeepDive ? (
              <span
                data-deep-dive-badge="true"
                className="inline-flex items-center gap-2 border border-[#38BDF8]/30 bg-[#38BDF8]/[0.07] px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-[#38BDF8] tabular-nums"
              >
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 bg-[#38BDF8] shadow-[0_0_8px_rgba(56,189,248,0.85)]"
                />
                <span>DEEP DIVE // {project.index}</span>
              </span>
            ) : (
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#8A909E] tabular-nums">
                ARCHIVE // {project.index}
              </span>
            )}

            <span
              className={`inline-flex items-center border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em] ${accentPillClass}`}
            >
              {project.category}
            </span>
          </div>

          {project.links.length > 0 && (
            <div className="flex flex-wrap items-center gap-2.5">
              {project.links.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 border border-white/[0.08] bg-[#0C0E13]/90 px-3.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#F4F5F7] transition-colors hover:border-white/25 hover:bg-white/[0.04]"
                >
                  <span>{link.label}</span>
                  <ExternalLink
                    className="h-3.5 w-3.5 text-[#8A909E]"
                    aria-hidden="true"
                  />
                </a>
              ))}
            </div>
          )}
        </div>

        {/* 2. Editorial Header & Flush Telemetry Strip */}
        <header className="space-y-6">
          <div className="space-y-3">
            <p
              data-anim="header-kicker"
              className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#8A909E]"
            >
              {project.kicker}
            </p>
            <h1
              data-anim="header-title"
              className="font-sans text-[clamp(2rem,4.5vw,3.35rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-[#F4F5F7]"
            >
              {project.title}
            </h1>
            <p
              data-anim="header-thesis"
              className="max-w-3xl font-sans text-[15px] sm:text-[16px] leading-[1.6] text-[#8A909E]"
            >
              {project.tagline}
            </p>
          </div>

          {project.metrics.length > 0 && (
            <div className="relative">
              <div
                aria-hidden="true"
                data-anim="telemetry-line"
                className="pointer-events-none absolute top-0 left-0 right-0 z-10 h-px origin-left bg-white/[0.22]"
              />
              <div
                className={`grid grid-cols-1 border border-white/[0.08] border-t-transparent bg-white/[0.08] gap-px ${
                  project.metrics.length >= 3
                    ? "sm:grid-cols-3"
                    : project.metrics.length === 2
                      ? "sm:grid-cols-2"
                      : "sm:grid-cols-1"
                }`}
                aria-label="Verified project metrics"
              >
                {project.metrics.map((metric, idx) => (
                  <div
                    key={metric.label}
                    data-anim="telemetry-cell"
                    className="flex flex-col justify-between gap-1.5 bg-[#0C0E13]/95 px-4 py-3.5 sm:px-5 sm:py-4"
                  >
                    <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A909E]">
                      {metric.label}
                    </span>
                    <span
                      className={`font-mono text-base sm:text-lg font-medium tabular-nums ${
                        idx === 0 ? accentTextClass : "text-[#F4F5F7]"
                      }`}
                    >
                      {metric.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </header>

        {/* 3. Workflow-First 3-Column SpecularGrid Rail */}
        <section ref={workflowRef} aria-label="Workflow narrative">
          <SpecularGrid
            accent={accent}
            className="grid grid-cols-1 md:grid-cols-3"
          >
            <div
              data-anim="workflow-card"
              className="group relative flex flex-col gap-2.5 overflow-hidden bg-[#0C0E13] p-5 sm:p-6 transition-colors duration-300 [@media(hover:hover)]:hover:bg-[#10131A]"
            >
              <span
                aria-hidden="true"
                data-card-sweep="true"
                className={`pointer-events-none absolute top-0 left-0 right-0 h-[1px] origin-left scale-x-0 transition-transform duration-300 [@media(hover:hover)]:group-hover:scale-x-100 ${accentBgClass}`}
              />
              <span
                className={`font-mono text-[10px] uppercase tracking-[0.18em] opacity-85 transition-opacity duration-300 [@media(hover:hover)]:group-hover:opacity-100 ${accentTextClass}`}
              >
                01 // WORKFLOW BOTTLENECK
              </span>
              <p className="font-sans text-[15px] leading-[1.6] text-[#F4F5F7]/90">
                {dossier.bottleneck}
              </p>
            </div>

            <div
              data-anim="workflow-card"
              className="group relative flex flex-col gap-2.5 overflow-hidden bg-[#0C0E13] p-5 sm:p-6 transition-colors duration-300 [@media(hover:hover)]:hover:bg-[#10131A]"
            >
              <span
                aria-hidden="true"
                data-card-sweep="true"
                className={`pointer-events-none absolute top-0 left-0 right-0 h-[1px] origin-left scale-x-0 transition-transform duration-300 [@media(hover:hover)]:group-hover:scale-x-100 ${accentBgClass}`}
              />
              <span
                className={`font-mono text-[10px] uppercase tracking-[0.18em] opacity-85 transition-opacity duration-300 [@media(hover:hover)]:group-hover:opacity-100 ${accentTextClass}`}
              >
                02 // SYSTEM BUILT
              </span>
              <p className="font-sans text-[15px] leading-[1.6] text-[#F4F5F7]/90">
                {dossier.systemBuilt}
              </p>
            </div>

            <div
              data-anim="workflow-card"
              className="group relative flex flex-col gap-2.5 overflow-hidden bg-[#0C0E13] p-5 sm:p-6 transition-colors duration-300 [@media(hover:hover)]:hover:bg-[#10131A]"
            >
              <span
                aria-hidden="true"
                data-card-sweep="true"
                className={`pointer-events-none absolute top-0 left-0 right-0 h-[1px] origin-left scale-x-0 transition-transform duration-300 [@media(hover:hover)]:group-hover:scale-x-100 ${accentBgClass}`}
              />
              <span
                className={`font-mono text-[10px] uppercase tracking-[0.18em] opacity-85 transition-opacity duration-300 [@media(hover:hover)]:group-hover:opacity-100 ${accentTextClass}`}
              >
                03 // BUSINESS IMPACT
              </span>
              <p className="font-sans text-[15px] leading-[1.6] text-[#F4F5F7]/90">
                {dossier.impact}
              </p>
            </div>
          </SpecularGrid>
        </section>

        {/* 4. Tier 1.5 Featured Module Instrumentation Slot */}
        {featuredModule && (
          <section
            ref={featuredRef}
            aria-label="Interactive engineering deep dive"
            data-featured-module-slot="true"
            className="relative border border-white/[0.08] border-t-white/[0.18] bg-[#0C0E13] p-5 sm:p-7"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 -left-1.5 font-mono text-[10px] leading-none text-white/30"
            >
              +
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 -right-1.5 font-mono text-[10px] leading-none text-white/30"
            >
              +
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-2 -left-1.5 font-mono text-[10px] leading-none text-white/30"
            >
              +
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-2 -right-1.5 font-mono text-[10px] leading-none text-white/30"
            >
              +
            </span>
            {featuredModule}
          </section>
        )}

        {/* 5. Engineering Breakdown & Technical Spec Box */}
        <section
          ref={breakdownRef}
          aria-label="Engineering breakdown and technical specifications"
          className="grid grid-cols-1 lg:grid-cols-12 border border-white/[0.08] border-t-white/[0.18] bg-white/[0.08] gap-px"
        >
          {/* Left 65% Editorial Breakdown */}
          <div className="lg:col-span-8 bg-[#0C0E13]/95 p-6 sm:p-8 space-y-6">
            {project.poster && (
              <div
                data-anim="poster-frame"
                className="group relative border border-white/[0.08] bg-[#060709] p-2"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-2 -left-1.5 font-mono text-[10px] leading-none text-white/30"
                >
                  +
                </span>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-2 -right-1.5 font-mono text-[10px] leading-none text-white/30"
                >
                  +
                </span>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-2 -left-1.5 font-mono text-[10px] leading-none text-white/30"
                >
                  +
                </span>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-2 -right-1.5 font-mono text-[10px] leading-none text-white/30"
                >
                  +
                </span>
                <div className="overflow-hidden">
                  <img
                    src={project.poster}
                    alt={`${project.title} engineering visual`}
                    loading="lazy"
                    className="block h-auto w-full object-cover transition-transform duration-500 [@media(hover:hover)]:group-hover:scale-[1.02]"
                  />
                </div>
              </div>
            )}

            <div className="space-y-3">
              <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#8A909E]">
                04 // ENGINEERING BREAKDOWN
              </span>
              <p className="font-sans text-[15px] sm:text-[16px] leading-[1.65] text-[#F4F5F7]">
                {project.summary}
              </p>
            </div>

            <div className="border-t border-white/[0.08] pt-5 space-y-3.5">
              <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#8A909E]">
                SYSTEM RECEIPTS
              </span>
              <ul className="space-y-3.5">
                {project.bullets.map((bullet, idx) => (
                  <li
                    key={idx}
                    data-anim="receipt-item"
                    className="flex items-stretch gap-3.5 font-sans text-[15px] leading-[1.6] text-[#8A909E]"
                  >
                    <span
                      aria-hidden="true"
                      data-anim="receipt-bar"
                      className={`my-1 w-[2px] shrink-0 origin-top opacity-80 ${accentBgClass}`}
                    />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right 35% Technical Spec Box */}
          <aside
            data-anim="spec-chassis"
            className="lg:col-span-4 flex flex-col justify-between gap-6 bg-[#0C0E13]/95 p-6 sm:p-8"
          >
            <div className="space-y-5">
              <div className="border-b border-white/[0.08] pb-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8A909E]">
                  05 // TECHNICAL SPEC
                </span>
              </div>

              <dl className="space-y-4">
                <div className="border-b border-white/[0.06] pb-3.5 space-y-1">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A909E]">
                    DOMAIN
                  </dt>
                  <dd className="font-mono text-xs text-[#F4F5F7]">
                    {dossier.domain}
                  </dd>
                </div>

                <div className="border-b border-white/[0.06] pb-3.5 space-y-1">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A909E]">
                    SCOPE
                  </dt>
                  <dd className="font-mono text-xs text-[#F4F5F7]">
                    {dossier.scope}
                  </dd>
                </div>

                <div className="border-b border-white/[0.06] pb-3.5 space-y-1">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A909E]">
                    VERIFIED OUTCOME
                  </dt>
                  <dd className="font-sans text-[14px] leading-[1.5] text-[#F4F5F7]">
                    {project.workflowImpact}
                  </dd>
                </div>

                <div className="space-y-2">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A909E]">
                    TECH STACK
                  </dt>
                  <dd className="flex flex-wrap gap-1.5">
                    {project.stack.map((tech) => (
                      <span
                        key={tech}
                        data-anim="stack-chip"
                        className={`border border-white/[0.08] bg-[#060709] px-2.5 py-1 font-mono text-[11px] text-[#F4F5F7]/90 transition-colors duration-200 ${chipHoverClass}`}
                      >
                        {tech}
                      </span>
                    ))}
                  </dd>
                </div>
              </dl>
            </div>

            {project.links.length > 0 && (
              <div className="border-t border-white/[0.08] pt-5 space-y-2">
                <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A909E]">
                  LINKS
                </span>
                <div className="flex flex-col gap-2">
                  {project.links.map((link) => (
                    <a
                      key={link.label}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center justify-between border border-white/[0.08] bg-[#060709] px-3.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#F4F5F7] transition-colors hover:border-white/25 hover:bg-white/[0.04]"
                    >
                      <span>{link.label}</span>
                      <ExternalLink
                        className="h-3.5 w-3.5 text-[#8A909E]"
                        aria-hidden="true"
                      />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </section>

        {/* 6. Bottom Navigation Rail (300ms Obsidian Calibration Wipe) */}
        <nav aria-label="Archive project navigation" className="space-y-4 pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 border border-white/[0.08] bg-white/[0.08] gap-px">
            <Link
              href={`/projects/${prevProject.slug}`}
              onClick={(e) =>
                handleWipeNav(
                  e,
                  `/projects/${prevProject.slug}`,
                  `${prevProject.index} // ${prevProject.title.toUpperCase()}`,
                  prevAccent
                )
              }
              className="group flex min-h-[76px] flex-col justify-between bg-[#0C0E13]/95 p-5 transition-colors hover:bg-[#11141B]"
            >
              <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#8A909E] tabular-nums transition-colors group-hover:text-[#F4F5F7]">
                <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                <span>PREV BUILD // {prevProject.index}</span>
              </span>
              <span className="mt-2 font-sans text-base font-medium tracking-[-0.02em] text-[#F4F5F7]">
                {prevProject.title}
              </span>
            </Link>

            <Link
              href={`/projects/${nextProject.slug}`}
              onClick={(e) =>
                handleWipeNav(
                  e,
                  `/projects/${nextProject.slug}`,
                  `${nextProject.index} // ${nextProject.title.toUpperCase()}`,
                  nextAccent
                )
              }
              className="group flex min-h-[76px] flex-col justify-between bg-[#0C0E13]/95 p-5 text-left sm:items-end sm:text-right transition-colors hover:bg-[#11141B]"
            >
              <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#8A909E] tabular-nums transition-colors group-hover:text-[#F4F5F7]">
                <span>NEXT BUILD // {nextProject.index}</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </span>
              <span className="mt-2 font-sans text-base font-medium tracking-[-0.02em] text-[#F4F5F7]">
                {nextProject.title}
              </span>
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={openDossiers}
              className="inline-flex min-h-[44px] items-center justify-center border border-white/[0.14] bg-[#0C0E13]/95 px-5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#E5B869] transition-colors hover:border-[#E5B869]/50 hover:bg-[#E5B869]/[0.06]"
            >
              [ OPEN FLAGSHIP DOSSIERS (01-04) ]
            </button>

            <Link
              href="/#archive"
              onClick={(e) =>
                handleWipeNav(e, "/#archive", "ARCHIVE // INDEX", accent)
              }
              className="inline-flex min-h-[44px] items-center justify-center border border-white/[0.08] bg-[#0C0E13]/95 px-5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#8A909E] transition-colors hover:border-white/25 hover:text-[#F4F5F7]"
            >
              [ RETURN TO ARCHIVE INDEX ]
            </Link>
          </div>
        </nav>
      </div>
    </main>
  );
}
