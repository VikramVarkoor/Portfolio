import { ALL_PROJECTS } from "@/data/projects";
import { skillsData, educationRows, publicationsRows } from "../data";

const PUBLISHED_IEEE_VENUES = new Set([
  "IEEE ITEC-AP 2025",
  "IEEE ICTMOD 2024",
]);

function stripEmDash(text: string): string {
  return text.replace(/\u2014/g, "-").replace(/\u2013/g, "-");
}

function badgeText(badge: string): string {
  return badge.replace(/^[^\w(]+/u, "").trim();
}

function getPublishedIeeeRows() {
  return publicationsRows.filter((row) => PUBLISHED_IEEE_VENUES.has(row.venue));
}

export function buildChatContext(): string {
  const projectBlocks = ALL_PROJECTS.map((p) => {
    const metricsLine = p.metrics
      .map((m) => `${m.label}: ${stripEmDash(m.value)}`)
      .join(", ");
    const linksLine = p.links.length
      ? `Links: ${p.links.map((l) => `${l.label} (${l.href})`).join(", ")}`
      : "";
    const bulletsLine = p.bullets.map(stripEmDash).join(" ");

    return [
      `### ${p.index} - ${p.title} (${p.category})`,
      stripEmDash(p.kicker),
      stripEmDash(p.tagline),
      `Workflow Impact: ${stripEmDash(p.workflowImpact)}`,
      stripEmDash(p.summary),
      metricsLine ? `Metrics: ${metricsLine}` : "",
      bulletsLine ? `Details: ${bulletsLine}` : "",
      `Tech: ${p.stack.join(", ")}`,
      linksLine,
    ]
      .filter(Boolean)
      .join("\n");
  }).join("\n\n");

  const skillsBlock = skillsData
    .map((s) => `${stripEmDash(s.cat)}: ${stripEmDash(s.items)}`)
    .join("\n");

  const eduBlock = educationRows
    .map((e) => {
      const isHeriotWatt = e.venue.toLowerCase().includes("heriot-watt");
      const scholarships = isHeriotWatt
        ? "Postgraduate Merit Scholarship, Duffin Family Future Shapers Scholarship"
        : e.badge
          ? stripEmDash(badgeText(e.badge))
          : "";
      return `${stripEmDash(e.title)} - ${stripEmDash(e.venue)}, ${stripEmDash(e.note)}${
        scholarships ? ` (${scholarships})` : ""
      }. Status: ${stripEmDash(e.status)}.`;
    })
    .join("\n");

  const pubBlock = getPublishedIeeeRows()
    .map(
      (p) =>
        `${stripEmDash(p.title)} - ${stripEmDash(p.venue)} (${stripEmDash(p.status)})`
    )
    .join("\n");

  const about = [
    "Vikram Varkoor.",
    "BSc Electrical Engineering, American University in Dubai (graduated May 2026).",
    "Currently an MSc Artificial Intelligence student at Heriot-Watt University Dubai.",
    "Based in Dubai, UAE.",
    "Portfolio ships 16 projects total: 4 Flagship Spotlights and 12 Archive builds (including 4 Tier 1.5 Deep Dives).",
    "Technical identity sits at the intersection of FPGA/embedded hardware and AI/software systems.",
    "Open to full-time roles.",
    "Portfolio: vikramvarkoor.vercel.app. GitHub: github.com/VikramVarkoor. LinkedIn: linkedin.com/in/vikram-varkoor.",
  ].join(" ");

  return [
    `ABOUT VIKRAM:\n${about}`,
    `EDUCATION:\n${eduBlock}`,
    `PUBLICATIONS (STRICTLY 2 PUBLISHED IEEE PAPERS ONLY):\n${pubBlock}`,
    `SKILLS:\n${skillsBlock}`,
    `PROJECTS (${ALL_PROJECTS.length} TOTAL):\n${projectBlocks}`,
  ].join("\n\n");
}

const PROJECT_MATCH_RULES: { slug: string; patterns: string[] }[] = [
  {
    slug: "ad-measurement",
    patterns: [
      "ad measurement",
      "ad-measurement",
      "incrementality",
      "uplift",
      "criteo",
      "hillstrom",
      "cuped",
      "olist",
      "risk ratio",
      "rr 1.32",
    ],
  },
  {
    slug: "synapse-pl",
    patterns: ["synapse", "fpga", "zynq", "head system", "glcm", "alzheimer", "17s", "mri"],
  },
  {
    slug: "forecast-harness",
    patterns: ["forecast", "taxi", "electricity", "eu grid", "nyc"],
  },
  {
    slug: "paperchat",
    patterns: ["paperchat", "rag", "80mb", "fastembed", "pdf"],
  },
  {
    slug: "lumen",
    patterns: [
      "lumen",
      "jaccard",
      "judge",
      "council",
      "parallel",
      "gpt-oss",
      "singleflight",
      "redis",
      "blue/green",
      "553",
      "abuse",
      "sse batching",
      "contrarian",
      "divergence",
      "side-by-side",
      "synthesis",
    ],
  },
  {
    slug: "deriv",
    patterns: ["deriv", "trading", "95.88", "cypress", "jest", "eur/usd"],
  },
  {
    slug: "churn",
    patterns: ["churn", "clv", "dbt", "youden", "duckdb", "invoice", "gamma-gamma"],
  },
  {
    slug: "syncrow",
    patterns: ["syncrow", "iot", "422", "zigbee", "mqtt"],
  },
  {
    slug: "pitch",
    patterns: ["pitch", "pydantic", "azure"],
  },
  {
    slug: "audit",
    patterns: ["audit", "crewai", "governance", "pii"],
  },
  {
    slug: "smartmeter",
    patterns: ["smart meter", "smartmeter", "pyspark", "spark", "10.5m", "parquet", "oom"],
  },
  {
    slug: "powerquality",
    patterns: ["power quality", "powerquality", "fft", "arduino", "thd"],
  },
  {
    slug: "smartbin",
    patterns: ["smart bin", "smartbin", "recycling", "mobilenet", "raspberry pi"],
  },
  {
    slug: "carbon",
    patterns: ["carbon", "odoo", "csr", "erp"],
  },
  {
    slug: "retail",
    patterns: ["retail", "tableau", "sqlite", "window"],
  },
  {
    slug: "rgbled",
    patterns: ["rgb", "pcb", "easyeda", "altium", "mosfet", "gerber"],
  },
];

function matchesPhrase(query: string, phrase: string): boolean {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\b${escaped}\\b`, "i").test(query);
}

export function answerFromLocalContext(rawQuery: string): string {
  const q = rawQuery.toLowerCase().trim();

  // Match specific project titles, slugs, and distinctive project terms first
  for (const rule of PROJECT_MATCH_RULES) {
    if (rule.patterns.some((pat) => matchesPhrase(q, pat))) {
      const proj = ALL_PROJECTS.find((p) => p.slug === rule.slug);
      if (proj) {
        const keyFacts = proj.bullets.slice(0, 2).map(stripEmDash).join(" ");
        return `${stripEmDash(proj.title)} (${proj.index}): ${stripEmDash(proj.tagline)} ${stripEmDash(proj.workflowImpact)} ${keyFacts} [source: ${proj.title}]`;
      }
    }
  }

  if (/\b(publications?|papers?|ieee|research|published)\b/i.test(q)) {
    const pubs = getPublishedIeeeRows()
      .map((p) => `${stripEmDash(p.venue)}: "${stripEmDash(p.title)}" (${p.status})`)
      .join(" and ");
    return `Vikram has two published IEEE papers: ${pubs}. [source: Publications]`;
  }

  if (
    /\b(education|degree|university|msc|bsc|scholarships?|merit|duffin|heriot)\b/i.test(
      q
    )
  ) {
    const edu = educationRows
      .map((e) => {
        const isHeriotWatt = e.venue.toLowerCase().includes("heriot-watt");
        const badgePart = isHeriotWatt
          ? " with Postgraduate Merit Scholarship and Duffin Family Future Shapers Scholarship"
          : "";
        return `${stripEmDash(e.title)} at ${stripEmDash(e.venue)} (${stripEmDash(e.status)})${badgePart}`;
      })
      .join("; ");
    return `Vikram's education includes ${edu}. [source: Education]`;
  }

  if (/\b(stack|skills?|data engineering|ai)\b/i.test(q)) {
    const summary = skillsData
      .map((s) => `${stripEmDash(s.cat)} (${stripEmDash(s.items)})`)
      .join(". ");
    return `Across ${ALL_PROJECTS.length} shipped projects (4 Flagship Spotlights and 12 Archive builds), Vikram's core stack spans: ${summary}. [source: Skills]`;
  }

  return `Vikram Varkoor has ${ALL_PROJECTS.length} shipped engineering builds (4 Flagship Spotlights including Synapse.PL, Forecast Harness, PaperChat, and Lumen, plus 12 Archive builds including the Ad Measurement Study across 16.1M users). Ask about any specific project, FPGA accelerator, ML pipeline, or his 2 published IEEE papers. [source: Portfolio Overview]`;
}
