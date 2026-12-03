import type { ReactNode } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  ALL_PROJECTS,
  ARCHIVE_PROJECTS,
  SPOTLIGHT_PROJECTS,
} from "@/data/projects";
import { SPOTLIGHT_CASE_STUDIES } from "@/data/spotlightCaseStudies";
import { SPOTLIGHT_NAV_BY_SLUG } from "@/data/spotlightNavMeta";
import SpotlightTemplate from "@/components/spotlight/SpotlightTemplate";
import ArchiveDossierTemplate from "@/components/archive/ArchiveDossierTemplate";
import AdMeasurementBench from "@/components/archive/benches/AdMeasurementBench";
import DerivRiskBench from "@/components/archive/benches/DerivRiskBench";
import ChurnRetentionBench from "@/components/archive/benches/ChurnRetentionBench";
import SmartMeterScaleBench from "@/components/archive/benches/SmartMeterScaleBench";

const DEEP_DIVE_SLUGS = new Set<string>([
  "ad-measurement",
  "churn",
  "deriv",
  "smartmeter",
]);

export async function generateStaticParams() {
  return ALL_PROJECTS.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = ALL_PROJECTS.find((p) => p.slug === slug);
  if (!project) return { title: "Project Not Found" };

  const title = `${project.title} (${project.index}) | Vikram Varkoor`;
  const description = `${project.workflowImpact} ${project.tagline}`.replace(
    /\u2014/g,
    "-"
  );
  const posterPath =
    project.poster ??
    SPOTLIGHT_NAV_BY_SLUG[project.slug]?.poster ??
    "/opengraph-image";
  const url = `https://vikramvarkoor.vercel.app/projects/${project.slug}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url,
      type: "article",
      siteName: "Vikram Varkoor Portfolio",
      images: [
        {
          url: posterPath,
          alt: `${project.title} preview`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [posterPath],
    },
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

  const archiveIndex = ARCHIVE_PROJECTS.findIndex((p) => p.slug === project.slug);
  const safeIndex = archiveIndex >= 0 ? archiveIndex : 0;
  const prevProject =
    ARCHIVE_PROJECTS[
      (safeIndex - 1 + ARCHIVE_PROJECTS.length) % ARCHIVE_PROJECTS.length
    ];
  const nextProject =
    ARCHIVE_PROJECTS[(safeIndex + 1) % ARCHIVE_PROJECTS.length];

  let featuredModule: ReactNode = undefined;
  if (project.slug === "ad-measurement") {
    featuredModule = <AdMeasurementBench key="ad-measurement" />;
  } else if (project.slug === "deriv") {
    featuredModule = <DerivRiskBench key="deriv" />;
  } else if (project.slug === "churn") {
    featuredModule = <ChurnRetentionBench key="churn" />;
  } else if (project.slug === "smartmeter") {
    featuredModule = <SmartMeterScaleBench key="smartmeter" />;
  }

  return (
    <ArchiveDossierTemplate
      project={project}
      prevProject={prevProject}
      nextProject={nextProject}
      isDeepDive={DEEP_DIVE_SLUGS.has(project.slug)}
      featuredModule={featuredModule}
    />
  );
}
