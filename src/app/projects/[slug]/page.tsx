import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Code2, ExternalLink } from "lucide-react";
import { ALL_PROJECTS, SPOTLIGHT_PROJECTS } from "@/data/projects";
import { SPOTLIGHT_CASE_STUDIES } from "@/data/spotlightCaseStudies";
import ProjectBreakdown from "@/components/ProjectBreakdown";
import AmbientBackground from "@/components/AmbientBackground";
import SpotlightTemplate from "@/components/spotlight/SpotlightTemplate";

export async function generateStaticParams() {
  return ALL_PROJECTS.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = ALL_PROJECTS.find((p) => p.slug === slug);
  if (!project) return { title: "Project Not Found" };
  return {
    title: `${project.title} | Vikram Varkoor`,
    description: project.tagline,
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = ALL_PROJECTS.find((p) => p.slug === slug);
  if (!project) notFound();

  const spotlightData = SPOTLIGHT_CASE_STUDIES[project.slug];
  if (project.tier === "spotlight" && spotlightData) {
    const nextProject =
      SPOTLIGHT_PROJECTS.find((p) => p.slug === spotlightData.nextSlug) ??
      SPOTLIGHT_PROJECTS[0];
    return (
      <SpotlightTemplate
        project={project}
        caseStudy={spotlightData}
        nextProject={nextProject}
      />
    );
  }

  return (
    <main className="relative min-h-screen w-full">
      <AmbientBackground />

      <div className="relative z-10 mx-auto w-full max-w-4xl px-6 py-16 sm:py-24">
        <Link
          href="/#work"
          className="inline-flex items-center gap-2 font-mono-tech text-xs text-[#8A909E] transition-colors hover:text-[#E5B869]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>BACK TO PORTFOLIO</span>
        </Link>

        <header className="mt-10 border-b border-white/[0.08] pb-10">
          <div className="font-mono-tech text-xs tracking-[0.14em] text-[#E5B869]">
            {project.index} // {project.kicker}
          </div>

          <h1 className="font-display mt-3 text-4xl font-bold text-[#F4F5F7] sm:text-5xl">
            {project.title}
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#F4F5F7]/85 sm:text-lg">
            {project.summary}
          </p>

          <div className="mt-5 rounded-xl border border-[#E5B869]/25 bg-[#E5B869]/[0.06] px-4 py-3 text-sm leading-relaxed text-[#F4F5F7]/90">
            <span className="font-mono-tech text-xs font-semibold text-[#E5B869]">
              WORKFLOW IMPACT:{" "}
            </span>
            {project.workflowImpact}
          </div>

          <div className="mt-8 flex flex-wrap gap-8">
            {project.metrics.map((m) => (
              <div key={m.label}>
                <div
                  className={`font-mono-tech text-2xl font-bold ${
                    m.accent === "gold" ? "text-[#E5B869]" : "text-[#38BDF8]"
                  }`}
                >
                  {m.value}
                </div>
                <div className="font-mono-tech mt-0.5 text-[11px] uppercase tracking-wider text-[#8A909E]">
                  {m.label}
                </div>
              </div>
            ))}
          </div>

          {project.links.length > 0 && (
            <div className="mt-8 flex flex-wrap gap-3">
              {project.links.map((link, idx) => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noreferrer"
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 font-mono-tech text-xs transition-colors ${
                    idx === 0
                      ? "border border-white/15 bg-[#0C0E13] text-[#F4F5F7] hover:border-[#E5B869]/60 hover:text-[#E5B869]"
                      : "bg-[#F4F5F7] font-semibold text-[#060709] hover:bg-[#E5B869]"
                  }`}
                >
                  {idx === 0 ? <Code2 className="h-3.5 w-3.5" /> : <ExternalLink className="h-3.5 w-3.5" />}
                  <span>{link.label}</span>
                </a>
              ))}
            </div>
          )}
        </header>

        {/* Real Demo Video if available in /public */}
        {project.demoVideo && (
          <section className="obsidian-card my-10 overflow-hidden rounded-2xl p-4 sm:p-6">
            <div className="mb-3 flex items-center justify-between font-mono-tech text-xs">
              <span className="tracking-[0.14em] text-[#38BDF8]">LIVE RECORDED DEMO</span>
              <span className="text-[#8A909E]">{project.demoVideo.replace("/", "")}</span>
            </div>
            <video
              src={project.demoVideo}
              poster={typeof project.demoVideo === "string" ? project.demoVideo.replace(/\.mp4$/, "-poster.jpg") : undefined}
              preload="none"
              controls
              playsInline
              muted
              loop
              className="w-full rounded-xl border border-white/10 bg-black"
            />
          </section>
        )}

        {/* Interactive Scroll Breakdown for Spotlights */}
        {project.tier === "spotlight" && <ProjectBreakdown slug={project.slug} />}

        {/* Full Engineering Deep-Dive Bullets */}
        <section className="obsidian-card my-10 rounded-2xl p-6 sm:p-8">
          <h2 className="font-mono-tech text-xs tracking-[0.14em] text-[#E5B869]">
            TECHNICAL ARCHITECTURE &amp; VERIFIED OUTCOMES
          </h2>
          <ul className="mt-5 space-y-4">
            {project.bullets.map((bullet) => (
              <li
                key={bullet}
                className="flex items-start gap-3 text-sm leading-relaxed text-[#F4F5F7]/85"
              >
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#38BDF8]" />
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-10">
          <h2 className="font-mono-tech text-xs tracking-[0.14em] text-[#8A909E]">CORE STACK</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {project.stack.map((tech) => (
              <span
                key={tech}
                className="rounded-full border border-white/10 bg-[#0C0E13]/80 px-3.5 py-1.5 font-mono-tech text-xs text-[#F4F5F7]"
              >
                {tech}
              </span>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
