"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { ArrowUpRight } from "lucide-react";
import { SPOTLIGHT_PROJECTS, type RoleCategory } from "@/data/projects";
import { SPOTLIGHT_NAV_BY_SLUG } from "@/data/spotlightNavMeta";
import { useRouteTransition } from "@/components/shell/RouteTransitionContext";
import { SpotlightVisual } from "./SpotlightVisuals";

gsap.registerPlugin(Flip);

type FilterOption = "All" | RoleCategory;
const FILTERS: FilterOption[] = ["All", "Hardware & FPGA", "Data & ML", "AI & LLM"];

export default function SelectedWork() {
  const [activeFilter, setActiveFilter] = useState<FilterOption>("All");
  const sectionRef = useRef<HTMLElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const flipStateRef = useRef<Flip.FlipState | null>(null);
  const hasAnimatedRef = useRef(false);
  const failsafeTimerRef = useRef<number | null>(null);
  const { navigateWithWipe } = useRouteTransition();

  const visibleProjects =
    activeFilter === "All"
      ? SPOTLIGHT_PROJECTS
      : SPOTLIGHT_PROJECTS.filter((p) => p.category === activeFilter);

  const forceShowCards = useCallback(() => {
    const grid = gridRef.current;
    const section = sectionRef.current;
    if (grid) {
      const cards = Array.from(grid.querySelectorAll<HTMLElement>(".spotlight-card"));
      if (cards.length > 0) {
        gsap.killTweensOf(cards);
        gsap.set(cards, { clearProps: "opacity,visibility,transform" });
        for (const card of cards) {
          card.style.opacity = "1";
          card.style.visibility = "visible";
          card.style.transform = "none";
          const hairline = card.querySelector<HTMLElement>("[data-mobile-hairline]");
          if (hairline) {
            gsap.killTweensOf(hairline);
            hairline.style.transform = "scaleX(1)";
          }
        }
      }
    }
    if (section) {
      const header = section.querySelector<HTMLElement>("[data-work-header]");
      if (header) {
        header.style.opacity = "1";
        header.style.visibility = "visible";
        header.style.filter = "none";
        header.style.transform = "none";
      }
    }
  }, []);

  const handleFilterChange = (next: FilterOption) => {
    if (next === activeFilter || !gridRef.current) return;
    hasAnimatedRef.current = true;
    if (failsafeTimerRef.current !== null) {
      window.clearTimeout(failsafeTimerRef.current);
      failsafeTimerRef.current = null;
    }
    forceShowCards();
    flipStateRef.current = Flip.getState(gridRef.current.querySelectorAll(".spotlight-card"));
    setActiveFilter(next);
  };

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (grid) {
      const cards = Array.from(grid.querySelectorAll<HTMLElement>(".spotlight-card"));
      if (cards.length > 0) {
        gsap.killTweensOf(cards);
        gsap.set(cards, { opacity: 1, visibility: "visible", clearProps: "opacity,visibility" });
        for (const card of cards) {
          card.style.opacity = "1";
          card.style.visibility = "visible";
        }
      }
    }

    if (!flipStateRef.current) return;
    Flip.from(flipStateRef.current, {
      duration: 0.65,
      ease: "power3.out",
      scale: true,
      absolute: false,
      stagger: 0.03,
      onComplete: () => {
        if (!gridRef.current) return;
        const cards = gridRef.current.querySelectorAll<HTMLElement>(".spotlight-card");
        gsap.set(cards, { opacity: 1, visibility: "visible", clearProps: "opacity,visibility,transform" });
      },
    });
    flipStateRef.current = null;
  }, [activeFilter]);

  useEffect(() => {
    const section = sectionRef.current;
    const grid = gridRef.current;
    if (!section || !grid) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobile = window.matchMedia("(max-width: 767px)").matches;

    const armFailsafe = () => {
      if (failsafeTimerRef.current !== null) return;
      if (section.getBoundingClientRect().top >= window.innerHeight) return;
      failsafeTimerRef.current = window.setTimeout(() => {
        failsafeTimerRef.current = null;
        const cards = Array.from(grid.querySelectorAll<HTMLElement>(".spotlight-card"));
        const anyHidden = cards.some((card) => {
          const cs = window.getComputedStyle(card);
          return parseFloat(cs.opacity) < 0.99 || cs.visibility === "hidden";
        });
        if (anyHidden) {
          forceShowCards();
        }
      }, 600);
    };

    const triggerEntrance = () => {
      if (hasAnimatedRef.current) {
        armFailsafe();
        return;
      }
      hasAnimatedRef.current = true;
      armFailsafe();

      if (reducedMotion) {
        forceShowCards();
        return;
      }

      const cards = Array.from(grid.querySelectorAll<HTMLElement>(".spotlight-card"));
      if (cards.length > 0) {
        gsap.fromTo(
          cards,
          { autoAlpha: 0, y: 18 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.45,
            stagger: 0.04,
            ease: "power3.out",
            overwrite: "auto",
            clearProps: "opacity,visibility,transform",
          }
        );
      }

      if (isMobile) {
        const hairlines = Array.from(
          grid.querySelectorAll<HTMLElement>("[data-mobile-hairline]")
        );
        if (hairlines.length > 0) {
          gsap.fromTo(
            hairlines,
            { scaleX: 0, transformOrigin: "left center" },
            {
              scaleX: 1,
              duration: 0.5,
              stagger: 0.04,
              ease: "power3.out",
              clearProps: "transform",
            }
          );
        }
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          triggerEntrance();
          io.disconnect();
        }
      },
      { threshold: 0.05, rootMargin: "120px 0px" }
    );

    io.observe(grid);

    const checkPosition = () => {
      const top = section.getBoundingClientRect().top;
      if (top < window.innerHeight + 120) {
        triggerEntrance();
        io.disconnect();
      }
      if (top < window.innerHeight) {
        armFailsafe();
      }
    };

    checkPosition();
    window.addEventListener("scroll", checkPosition, { passive: true });
    window.addEventListener("resize", checkPosition, { passive: true });

    return () => {
      io.disconnect();
      window.removeEventListener("scroll", checkPosition);
      window.removeEventListener("resize", checkPosition);
      if (failsafeTimerRef.current !== null) {
        window.clearTimeout(failsafeTimerRef.current);
        failsafeTimerRef.current = null;
      }
      forceShowCards();
    };
  }, [forceShowCards]);

  const handleCardMouseMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  return (
    <section id="work" ref={sectionRef} className="relative z-10 mx-auto w-full max-w-5xl px-4 py-20 sm:px-6 sm:py-24">
      <div
        data-work-header
        className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end"
      >
        <div>
          <p className="font-mono-tech text-xs tracking-[0.14em] text-[#E5B869]">
            01 // FLAGSHIP SYSTEMS &amp; WORKFLOW IMPACT
          </p>
          <h2 className="font-display mt-2 text-3xl font-bold text-[#F4F5F7] sm:text-4xl">
            Selected Work{" "}
            <span className="font-mono-tech align-top text-sm font-normal text-[#8A909E]">
              (0{visibleProjects.length})
            </span>
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTERS.map((filter) => {
            const isActive = activeFilter === filter;
            return (
              <button
                key={filter}
                type="button"
                onClick={() => handleFilterChange(filter)}
                className={`min-h-[38px] rounded-full border px-3.5 py-1.5 font-mono-tech text-xs transition-all active:scale-[0.96] active:border-[#E5B869]/70 ${
                  isActive
                    ? "border-[#E5B869]/60 bg-[#E5B869]/15 text-[#F4F5F7]"
                    : "border-white/10 bg-[#0C0E13]/80 text-[#8A909E] hover:border-white/25 hover:text-[#F4F5F7]"
                }`}
              >
                {filter}
              </button>
            );
          })}
        </div>
      </div>

      <div ref={gridRef} className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {visibleProjects.map((project) => {
          const navMeta = SPOTLIGHT_NAV_BY_SLUG[project.slug];
          const isHardware = project.category === "Hardware & FPGA";
          return (
            <Link
              key={project.slug}
              href={`/projects/${project.slug}`}
              data-home-spotlight={project.slug}
              onMouseMove={handleCardMouseMove}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                  return;
                }
                if (!navMeta) return;
                e.preventDefault();
                navigateWithWipe(navMeta.href, navMeta.wipeLabel, navMeta.accent);
              }}
              className={`spotlight-card obsidian-card group relative flex flex-col justify-between overflow-hidden rounded-2xl p-5 transition-colors duration-[800ms] hover:border-white/25 active:scale-[0.98] sm:p-7 ${
                isHardware
                  ? "active:border-[#E5B869]/65"
                  : "active:border-[#38BDF8]/65"
              }`}
              style={{ "--mx": "50%", "--my": "0%" } as React.CSSProperties}
            >
              {/* Crisp Mobile Specular Hairline */}
              <span
                aria-hidden="true"
                data-mobile-hairline
                className={`pointer-events-none absolute top-0 right-0 left-0 h-[1px] md:hidden ${
                  isHardware
                    ? "bg-gradient-to-r from-transparent via-[#E5B869]/80 to-transparent"
                    : "bg-gradient-to-r from-transparent via-[#38BDF8]/80 to-transparent"
                }`}
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-px rounded-2xl opacity-0 transition-opacity duration-[800ms] group-hover:opacity-100"
                style={{
                  background:
                    "radial-gradient(380px circle at var(--mx) var(--my), rgba(229, 184, 105, 0.13), transparent 65%)",
                }}
              />

              <div className="relative z-10">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-mono-tech text-[11px] text-[#8A909E]">
                    {project.index} // {project.category.toUpperCase()}
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-[#8A909E] transition-transform duration-[800ms] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#E5B869]" />
                </div>

                <h3 className="font-display text-xl font-semibold text-[#F4F5F7] sm:text-2xl">
                  {project.title}
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-[#F4F5F7]/85">
                  {project.tagline}
                </p>

                {/* Explicit Business Workflow Impact callout */}
                <div className="mt-3.5 rounded-lg border border-white/[0.06] bg-white/[0.025] px-3.5 py-2.5 text-xs leading-relaxed text-[#8A909E]">
                  <span className="font-mono-tech text-[10px] text-[#E5B869]">WORKFLOW IMPACT: </span>
                  {project.workflowImpact}
                </div>

                <div className="my-4 w-full overflow-hidden rounded-xl">
                  <SpotlightVisual slug={project.slug} />
                </div>
              </div>

              <div className="relative z-10 mt-2 flex flex-col gap-3.5 border-t border-white/[0.07] pt-4 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
                <div className="grid grid-cols-2 gap-4 sm:flex sm:gap-6">
                  {project.metrics.map((m) => (
                    <div key={m.label} className="min-w-0">
                      <div
                        className={`font-mono-tech text-lg font-semibold tabular-nums ${
                          m.accent === "gold" ? "text-[#E5B869]" : "text-[#38BDF8]"
                        }`}
                      >
                        {m.value}
                      </div>
                      <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[#8A909E]">
                        {m.label}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-end border-t border-white/[0.06] pt-3 sm:shrink-0 sm:border-t-0 sm:pt-0">
                  <span className="font-mono-tech text-xs text-[#F4F5F7]/80 transition-colors group-hover:text-[#E5B869]">
                    Case Study &rarr;
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
