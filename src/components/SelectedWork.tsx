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
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px)", () => {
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
    }, section);

    const mobileMq = window.matchMedia("(max-width: 767px)");
    const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let io: IntersectionObserver | null = null;
    let onScroll: (() => void) | null = null;

    if (mobileMq.matches && !reducedMq.matches) {
      const targets = Array.from(
        section.querySelectorAll<HTMLElement>("[data-mobile-reveal]")
      );
      const pending = new Set<HTMLElement>();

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
        const rect = el.getBoundingClientRect();
        if (rect.top > window.innerHeight * 0.94) {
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

      onScroll = () => {
        if (pending.size > 0) checkInView();
      };
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    return () => {
      mm.revert();
      io?.disconnect();
      if (onScroll) window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const handleCardMouseMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  return (
    <section id="work" ref={sectionRef} className="relative z-10 mx-auto w-full max-w-5xl px-4 py-20 sm:px-6 sm:py-24">
      <div
        data-mobile-reveal
        data-mobile-blur="true"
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
              data-mobile-reveal
              onMouseMove={handleCardMouseMove}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                  return;
                }
                if (!navMeta) return;
                e.preventDefault();
                navigateWithWipe(navMeta.href, navMeta.wipeLabel, navMeta.accent);
              }}
              className={`spotlight-card obsidian-card group relative flex flex-col justify-between overflow-hidden rounded-2xl p-5 transition-all duration-[800ms] hover:border-white/25 active:scale-[0.98] sm:p-7 ${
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
