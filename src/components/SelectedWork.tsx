"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Flip } from "gsap/Flip";
import { ArrowUpRight } from "lucide-react";
import { SPOTLIGHT_PROJECTS, type RoleCategory } from "@/data/projects";
import { SPOTLIGHT_NAV_BY_SLUG } from "@/data/spotlightNavMeta";
import { useRouteTransition } from "@/components/shell/RouteTransitionContext";
import { SpotlightVisual } from "./SpotlightVisuals";

gsap.registerPlugin(ScrollTrigger, Flip);

type FilterOption = "All" | RoleCategory;
const FILTERS: FilterOption[] = ["All", "Hardware & FPGA", "Data & ML", "AI & LLM"];

export default function SelectedWork() {
  const [activeFilter, setActiveFilter] = useState<FilterOption>("All");
  const sectionRef = useRef<HTMLElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const flipStateRef = useRef<Flip.FlipState | null>(null);
  const { navigateWithWipe } = useRouteTransition();

  const visibleProjects =
    activeFilter === "All"
      ? SPOTLIGHT_PROJECTS
      : SPOTLIGHT_PROJECTS.filter((p) => p.category === activeFilter);

  const handleFilterChange = (next: FilterOption) => {
    if (next === activeFilter || !gridRef.current) return;
    flipStateRef.current = Flip.getState(gridRef.current.querySelectorAll(".spotlight-card"));
    setActiveFilter(next);
  };

  useLayoutEffect(() => {
    if (!flipStateRef.current) return;
    Flip.from(flipStateRef.current, {
      duration: 0.95,
      ease: "power3.out",
      scale: true,
      absolute: false,
      stagger: 0.04,
    });
    flipStateRef.current = null;
  }, [activeFilter]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".spotlight-card", {
        y: 44,
        opacity: 0,
        duration: 1.2,
        stagger: 0.1,
        ease: "power3.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: gridRef.current,
          start: "top 84%",
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const handleCardMouseMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  return (
    <section id="work" ref={sectionRef} className="relative z-10 mx-auto w-full max-w-5xl px-4 py-20 sm:px-6 sm:py-24">
      <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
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
                className={`rounded-full border px-3.5 py-1.5 font-mono-tech text-xs transition-all ${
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
              className="spotlight-card obsidian-card group relative flex flex-col justify-between overflow-hidden rounded-2xl p-5 transition-colors duration-[800ms] hover:border-white/25 sm:p-7"
              style={{ "--mx": "50%", "--my": "0%" } as React.CSSProperties}
            >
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
