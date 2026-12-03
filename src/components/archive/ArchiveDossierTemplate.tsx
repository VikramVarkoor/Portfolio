"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";
import SpecularGrid from "@/components/spotlight/SpecularGrid";
import { useShellDrawer } from "@/components/shell/ShellDrawerContext";
import type { ProjectItem } from "@/data/projects";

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
  const isHardware = project.category === "Hardware & FPGA";
  const accent: "gold" | "cyan" = isHardware ? "gold" : "cyan";
  const accentTextClass = isHardware ? "text-[#E5B869]" : "text-[#38BDF8]";
  const accentDotClass = isHardware ? "bg-[#E5B869]" : "bg-[#38BDF8]";
  const accentPillClass = isHardware
    ? "border-[#E5B869]/30 bg-[#E5B869]/[0.08] text-[#E5B869]"
    : "border-[#38BDF8]/30 bg-[#38BDF8]/[0.08] text-[#38BDF8]";

  const dossier = project.archiveDossier ?? {
    bottleneck: project.tagline,
    systemBuilt: project.summary,
    impact: project.workflowImpact,
    domain: project.category,
    scope: project.kicker,
    deliverable: project.workflowImpact,
  };

  return (
    <main className="relative min-h-screen w-full bg-[#060709] text-[#F4F5F7] pt-24 pb-20 sm:pt-28 sm:pb-24 px-4 sm:px-8">
      <div className="mx-auto max-w-[1160px] space-y-10 sm:space-y-12">
        {/* 1. Top Utility Rail */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-2 border border-white/[0.08] bg-[#0C0E13] px-3.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#8A909E] transition-colors hover:border-white/25 hover:text-[#F4F5F7]"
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
                  className="inline-flex min-h-[44px] items-center gap-2 border border-white/[0.08] bg-[#0C0E13] px-3.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#F4F5F7] transition-colors hover:border-white/25 hover:bg-white/[0.03]"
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
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#8A909E]">
              {project.kicker}
            </p>
            <h1 className="font-sans text-[clamp(2rem,4.5vw,3.35rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-[#F4F5F7]">
              {project.title}
            </h1>
            <p className="max-w-3xl font-sans text-[15px] sm:text-[16px] leading-[1.6] text-[#8A909E]">
              {project.tagline}
            </p>
          </div>

          {project.metrics.length > 0 && (
            <div
              className={`grid grid-cols-1 border border-white/[0.08] border-t-white/[0.18] bg-white/[0.08] gap-px ${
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
                  className="flex flex-col justify-between gap-1.5 bg-[#0C0E13] px-4 py-3.5 sm:px-5 sm:py-4"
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
          )}
        </header>

        {/* 3. Workflow-First 3-Column SpecularGrid Rail */}
        <section aria-label="Workflow narrative">
          <SpecularGrid
            accent={accent}
            className="grid grid-cols-1 md:grid-cols-3"
          >
            <div className="flex flex-col gap-2.5 bg-[#0C0E13] p-5 sm:p-6">
              <span
                className={`font-mono text-[10px] uppercase tracking-[0.18em] ${accentTextClass}`}
              >
                01 // WORKFLOW BOTTLENECK
              </span>
              <p className="font-sans text-[15px] leading-[1.6] text-[#F4F5F7]/90">
                {dossier.bottleneck}
              </p>
            </div>

            <div className="flex flex-col gap-2.5 bg-[#0C0E13] p-5 sm:p-6">
              <span
                className={`font-mono text-[10px] uppercase tracking-[0.18em] ${accentTextClass}`}
              >
                02 // SYSTEM BUILT
              </span>
              <p className="font-sans text-[15px] leading-[1.6] text-[#F4F5F7]/90">
                {dossier.systemBuilt}
              </p>
            </div>

            <div className="flex flex-col gap-2.5 bg-[#0C0E13] p-5 sm:p-6">
              <span
                className={`font-mono text-[10px] uppercase tracking-[0.18em] ${accentTextClass}`}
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
          aria-label="Engineering breakdown and technical specifications"
          className="grid grid-cols-1 lg:grid-cols-12 border border-white/[0.08] border-t-white/[0.18] bg-white/[0.08] gap-px"
        >
          {/* Left 65% Editorial Breakdown */}
          <div className="lg:col-span-8 bg-[#0C0E13] p-6 sm:p-8 space-y-6">
            {project.poster && (
              <div className="relative border border-white/[0.08] bg-[#060709] p-2">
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
                <img
                  src={project.poster}
                  alt={`${project.title} engineering visual`}
                  loading="lazy"
                  className="block h-auto w-full object-cover"
                />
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
              <ul className="space-y-3">
                {project.bullets.map((bullet, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 font-sans text-[15px] leading-[1.6] text-[#8A909E]"
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-2.5 h-1.5 w-1.5 shrink-0 ${accentDotClass}`}
                    />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right 35% Technical Spec Box */}
          <aside className="lg:col-span-4 flex flex-col justify-between gap-6 bg-[#0C0E13] p-6 sm:p-8">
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
                        className="border border-white/[0.08] bg-[#060709] px-2.5 py-1 font-mono text-[11px] text-[#F4F5F7]/90"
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
                      className="inline-flex min-h-[44px] items-center justify-between border border-white/[0.08] bg-[#060709] px-3.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#F4F5F7] transition-colors hover:border-white/25 hover:bg-white/[0.03]"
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

        {/* 5. Bottom Navigation Rail */}
        <nav aria-label="Archive project navigation" className="space-y-4 pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 border border-white/[0.08] bg-white/[0.08] gap-px">
            <Link
              href={`/projects/${prevProject.slug}`}
              className="group flex min-h-[76px] flex-col justify-between bg-[#0C0E13] p-5 transition-colors hover:bg-[#11141B]"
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
              className="group flex min-h-[76px] flex-col justify-between bg-[#0C0E13] p-5 text-left sm:items-end sm:text-right transition-colors hover:bg-[#11141B]"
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
              className="inline-flex min-h-[44px] items-center justify-center border border-white/[0.14] bg-[#0C0E13] px-5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#E5B869] transition-colors hover:border-[#E5B869]/50 hover:bg-[#E5B869]/[0.06]"
            >
              [ OPEN FLAGSHIP DOSSIERS (01-04) ]
            </button>

            <Link
              href="/#archive"
              className="inline-flex min-h-[44px] items-center justify-center border border-white/[0.08] bg-[#0C0E13] px-5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#8A909E] transition-colors hover:border-white/25 hover:text-[#F4F5F7]"
            >
              [ RETURN TO ARCHIVE INDEX ]
            </Link>
          </div>
        </nav>
      </div>
    </main>
  );
}
