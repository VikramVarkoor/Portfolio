"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { ARCHIVE_PROJECTS, type ProjectItem } from "@/data/projects";
import { useRouteTransition } from "@/components/shell/RouteTransitionContext";

const DEEP_DIVE_SLUGS = new Set([
  "ad-measurement",
  "deriv",
  "churn",
  "smartmeter",
]);

export default function MoreBuildsRail() {
  const [activeIndex, setActiveIndex] = useState(0);
  const sectionRef = useRef<HTMLElement | null>(null);
  const dragStartX = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const slideDirRef = useRef<1 | -1>(1);
  const hasSteppedRef = useRef(false);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const { navigateWithWipe } = useRouteTransition();
  const total = ARCHIVE_PROJECTS.length;

  const broadcastConstellation = (idx: number, dragDelta = 0) => {
    window.dispatchEvent(
      new CustomEvent("archive-constellation", {
        detail: { activeIndex: idx, dragDelta },
      })
    );
  };

  useEffect(() => {
    broadcastConstellation(activeIndex, 0);

    if (!hasSteppedRef.current) return;
    if (
      !window.matchMedia("(max-width: 767px)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const activeEl = cardRefs.current[activeIndex];
    if (!activeEl || typeof activeEl.animate !== "function") return;

    const dir = slideDirRef.current;
    activeEl.animate(
      [
        { opacity: 0, transform: `translate3d(${dir * 16}px, 0, 0)` },
        { opacity: 1, transform: "translate3d(0, 0, 0)" },
      ],
      {
        duration: 240,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      }
    );
  }, [activeIndex]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mobileMq = window.matchMedia("(max-width: 767px)");
    const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!mobileMq.matches || reducedMq.matches) return;

    const targets = Array.from(
      section.querySelectorAll<HTMLElement>("[data-mobile-reveal]")
    );
    const pending = new Set<HTMLElement>();
    let io: IntersectionObserver | null = null;

    const revealNode = (el: HTMLElement) => {
      if (!pending.has(el)) return;
      pending.delete(el);
      io?.unobserve(el);
      el.style.transition =
        "opacity 520ms cubic-bezier(0.22, 1, 0.36, 1), transform 520ms cubic-bezier(0.22, 1, 0.36, 1), filter 520ms cubic-bezier(0.22, 1, 0.36, 1)";
      el.style.opacity = "1";
      el.style.transform = "translate3d(0, 0, 0)";
      if (el.dataset.mobileBlur === "true") {
        el.style.filter = "blur(0px)";
      }
      const hairline = el.querySelector<HTMLElement>("[data-mobile-hairline]");
      if (hairline) {
        hairline.style.transition = "transform 620ms cubic-bezier(0.22, 1, 0.36, 1) 90ms";
        hairline.style.transform = "scaleX(1)";
      }
    };

    const checkInView = () => {
      const cutoff = window.innerHeight - 16;
      for (const el of Array.from(pending)) {
        if (el.getBoundingClientRect().top <= cutoff) {
          revealNode(el);
        }
      }
    };

    io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            revealNode(entry.target as HTMLElement);
          }
        }
      },
      { threshold: 0.05, rootMargin: "0px 0px -20px 0px" }
    );

    for (const el of targets) {
      if (el.getBoundingClientRect().top > window.innerHeight * 0.94) {
        el.style.opacity = "0";
        el.style.transform = "translate3d(0, 18px, 0)";
        if (el.dataset.mobileBlur === "true") {
          el.style.filter = "blur(6px)";
        }
        const hairline = el.querySelector<HTMLElement>("[data-mobile-hairline]");
        if (hairline) {
          hairline.style.transformOrigin = "left";
          hairline.style.transform = "scaleX(0)";
        }
        pending.add(el);
        io.observe(el);
      }
    }

    const onScroll = () => {
      if (pending.size > 0) checkInView();
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      io?.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const step = (dir: number) => {
    hasSteppedRef.current = true;
    slideDirRef.current = dir >= 0 ? 1 : -1;
    setActiveIndex((prev) => (prev + dir + total) % total);
  };

  const jumpTo = (idx: number) => {
    if (idx === activeIndex) return;
    hasSteppedRef.current = true;
    slideDirRef.current = idx > activeIndex ? 1 : -1;
    setActiveIndex(idx);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === "touch") return;
    dragStartX.current = e.clientX;
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (e.pointerType === "touch" || dragStartX.current === null) return;
    broadcastConstellation(activeIndex, e.clientX - dragStartX.current);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (e.pointerType === "touch" || dragStartX.current === null) return;
    const delta = e.clientX - dragStartX.current;
    dragStartX.current = null;
    if (delta < -40) step(1);
    else if (delta > 40) step(-1);
    else broadcastConstellation(activeIndex, 0);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    const t = e.changedTouches[0];
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      step(dx < 0 ? 1 : -1);
    }
  };

  const handleInspectClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    project: ProjectItem
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    const targetAccent =
      project.category === "Hardware & FPGA" ? "gold" : "cyan";
    navigateWithWipe(
      `/projects/${project.slug}`,
      `${project.index} // ${project.title.toUpperCase()}`,
      targetAccent
    );
  };

  const progressFraction = (activeIndex + 1) / total;

  return (
    <section
      id="archive"
      ref={sectionRef}
      className="relative z-10 w-full overflow-hidden pt-14 pb-10"
    >
      <div
        data-mobile-reveal
        data-mobile-blur="true"
        className="mx-auto mb-10 flex max-w-5xl flex-col justify-between gap-4 px-4 sm:mb-20 sm:flex-row sm:items-end sm:px-6 md:mb-36"
      >
        <div>
          <p className="font-mono-tech text-xs tracking-[0.14em] text-[#38BDF8]">
            02 // INTERACTIVE 3D ARCHIVE
          </p>
          <h2 className="font-display mt-2 text-2xl font-bold text-[#F4F5F7] sm:text-3xl">
            More Builds{" "}
            <span className="font-mono-tech align-top text-xs font-normal text-[#8A909E]">
              ({activeIndex + 1} / {total})
            </span>
          </h2>
          <div className="mt-2.5 flex flex-wrap items-center gap-4 font-mono-tech text-[10px] tracking-[0.12em] text-[#8A909E]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#E5B869]" />
              HARDWARE
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />
              DATA &amp; ML
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#9EC5FF]" />
              AI &amp; LLM
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden font-mono-tech text-[11px] text-[#8A909E] sm:inline">
            DRAG TO ROTATE CONSTELLATION
          </span>
          <button
            type="button"
            aria-label="Previous build"
            onClick={() => step(-1)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#0C0E13] text-[#F4F5F7] transition-all hover:border-[#E5B869] hover:text-[#E5B869] active:scale-[0.94] active:border-[#E5B869] active:text-[#E5B869] sm:h-10 sm:w-10"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Next build"
            onClick={() => step(1)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#0C0E13] text-[#F4F5F7] transition-all hover:border-[#E5B869] hover:text-[#E5B869] active:scale-[0.94] active:border-[#E5B869] active:text-[#E5B869] sm:h-10 sm:w-10"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Interactive 3D Coverflow Stage (Swipeable on mobile) */}
      <div
        data-mobile-reveal
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onPointerLeave={() => {
          if (dragStartX.current !== null) {
            dragStartX.current = null;
            broadcastConstellation(activeIndex, 0);
          }
        }}
        className="relative mx-auto flex w-full max-w-6xl cursor-grab touch-pan-y items-center justify-center px-4 py-2 select-none active:cursor-grabbing md:h-[420px] md:px-0 md:py-0"
        style={{ perspective: "1400px" }}
      >
        {ARCHIVE_PROJECTS.map((project, idx) => {
          let offset = idx - activeIndex;
          if (offset > total / 2) offset -= total;
          if (offset < -total / 2) offset += total;

          const abs = Math.abs(offset);
          const isVisible = abs <= 2;
          const isCenter = offset === 0;
          const hasThreeMetrics = project.metrics.length >= 3;
          const isHardware = project.category === "Hardware & FPGA";

          const translateX = offset * 415;
          const translateZ = isCenter ? 50 : -abs * 130;
          const rotateY = offset * -18;
          const scale = isCenter ? 1 : abs === 1 ? 0.86 : 0.74;
          const opacity = isCenter ? 1 : abs === 1 ? 0.58 : abs === 2 ? 0.2 : 0;

          return (
            <div
              key={project.slug}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              onClick={() => {
                if (!isCenter) jumpTo(idx);
              }}
              className={`${
                isCenter
                  ? "relative w-full max-w-[calc(100vw-2rem)] sm:max-w-[400px]"
                  : "hidden"
              } transition-all duration-[1000ms] ease-out md:absolute md:block md:w-[400px] md:[opacity:var(--cf-opacity)] md:[transform:var(--cf-transform)]`}
              style={
                {
                  "--cf-transform": `translate3d(${translateX}px, 0, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                  "--cf-opacity": `${opacity}`,
                  zIndex: 20 - abs,
                  pointerEvents: isVisible ? "auto" : "none",
                } as React.CSSProperties
              }
            >
              <div
                className={`relative flex min-h-[340px] flex-col justify-between overflow-hidden rounded-2xl border p-5 transition-all duration-[800ms] sm:p-6 md:min-h-[378px] ${
                  isCenter
                    ? "border-[#E5B869]/55 bg-[#0B0D12] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_28px_70px_-15px_rgba(0,0,0,0.95),0_0_32px_rgba(229,184,105,0.12)] active:border-[#E5B869]/80"
                    : "cursor-pointer border-white/10 bg-[#0A0C10]/90 blur-[1px] hover:border-white/25 hover:blur-0"
                }`}
              >
                {isCenter && (
                  <span
                    aria-hidden="true"
                    data-mobile-hairline
                    className={`pointer-events-none absolute top-0 right-0 left-0 h-[1px] md:hidden ${
                      isHardware
                        ? "bg-gradient-to-r from-transparent via-[#E5B869]/85 to-transparent"
                        : "bg-gradient-to-r from-transparent via-[#38BDF8]/85 to-transparent"
                    }`}
                  />
                )}

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[11px] text-[#8A909E]">
                    <span>
                      {project.index} // {project.category.toUpperCase()}
                    </span>
                    <div className="flex items-center gap-2">
                      {DEEP_DIVE_SLUGS.has(project.slug) && (
                        <span className="border border-[#38BDF8]/35 bg-[#38BDF8]/[0.08] px-1.5 py-0.5 text-[9px] tracking-[0.12em] text-[#38BDF8]">
                          DEEP DIVE
                        </span>
                      )}
                      <span className={isCenter ? "text-[#E5B869]" : "text-[#8A909E]"}>
                        {isCenter ? "ACTIVE" : "CLICK TO FOCUS"}
                      </span>
                    </div>
                  </div>

                  <h3 className="font-display mt-3 text-xl font-semibold text-[#F4F5F7]">
                    {project.title}
                  </h3>

                  <p className="mt-2 text-sm leading-relaxed text-[#F4F5F7]/85">
                    {project.tagline}
                  </p>

                  <p className="mt-3 text-xs leading-relaxed text-[#8A909E]">
                    {project.workflowImpact}
                  </p>
                </div>

                <div
                  className={`mt-5 flex flex-col gap-3.5 border-t border-white/[0.08] pt-4 ${
                    hasThreeMetrics
                      ? ""
                      : "sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                  }`}
                >
                  <div
                    className={
                      hasThreeMetrics
                        ? "grid w-full grid-cols-3 gap-2"
                        : "grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto sm:flex-wrap sm:gap-4"
                    }
                  >
                    {project.metrics.map((m) => (
                      <div key={m.label} className="min-w-0 font-mono-tech text-xs">
                        <div
                          className={`font-semibold tabular-nums leading-tight ${
                            m.accent === "gold" ? "text-[#E5B869]" : "text-[#38BDF8]"
                          }`}
                        >
                          {m.value}
                        </div>
                        <div className="mt-0.5 truncate text-[10px] leading-tight text-[#8A909E]">
                          {m.label}
                        </div>
                      </div>
                    ))}
                  </div>

                  {isCenter && (
                    <div
                      className={`flex items-center justify-end border-t border-white/[0.06] pt-3 ${
                        hasThreeMetrics ? "" : "sm:shrink-0 sm:border-t-0 sm:pt-0"
                      }`}
                    >
                      <Link
                        href={`/projects/${project.slug}`}
                        onClick={(e) => handleInspectClick(e, project)}
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-1 rounded-full bg-[#F4F5F7] px-4 py-2 font-mono-tech text-[11px] font-semibold text-[#060709] transition-all hover:bg-[#E5B869] active:scale-[0.98] active:bg-[#E5B869] sm:min-h-[34px] sm:w-auto sm:px-3.5 sm:py-1.5"
                      >
                        <span>Inspect</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Mobile Swipe / Active Index Progress Track */}
      <div className="mx-auto mt-4 flex max-w-[220px] items-center gap-2.5 px-4 md:hidden">
        <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-[#E5B869]" />
        <div className="h-[2px] flex-1 overflow-hidden bg-white/[0.1]">
          <div
            className="h-full w-full origin-left bg-[#E5B869] transition-transform duration-300 ease-out"
            style={{ transform: `scaleX(${progressFraction.toFixed(3)})` }}
          />
        </div>
        <span className="font-mono-tech text-[10px] tabular-nums text-[#8A909E]">
          SWIPE
        </span>
      </div>

      {/* Dot indicators */}
      <div className="mt-3 flex items-center justify-center gap-2 md:mt-4">
        {ARCHIVE_PROJECTS.map((p, idx) => (
          <button
            key={p.slug}
            type="button"
            aria-label={`Jump to ${p.title}`}
            onClick={() => jumpTo(idx)}
            className={`h-1.5 rounded-full transition-all duration-[800ms] active:scale-95 ${
              idx === activeIndex ? "w-7 bg-[#E5B869]" : "w-1.5 bg-white/20 hover:bg-white/40"
            }`}
          />
        ))}
      </div>
    </section>
  );
}
