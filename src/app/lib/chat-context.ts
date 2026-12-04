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

function formatLumenReply(q: string): string {
  const backendFocus =
    /\b(redis|singleflight|sse|batching|load|abuse|rls|security|blue\/green|553|outage|flood|cache)\b/i.test(
      q
    );

  if (backendFocus) {
    return (
      "Lumen (04) is hardened as a Parallel 3-LLM gateway (GPT-OSS 120B, Qwen 3.8 27B on Groq, and Gemini Flash-Lite over HTTP SSE) using Redis SET NX PX singleflight to collapse 300 concurrent herd requests into 15 model runs and 30ms SSE frame batching to cut median replica CPU/req by 23%. Security and resilience rely on caller-token Supabase RLS with zero service-role keys, surviving a 369,461-request flood test, and 553 Vitest tests plus 7 k6 outage and 45s blue/green drain rehearsals, alongside real-time Jaccard consensus scoring and a separate-quota Gemini Judge. [source: Lumen]"
    );
  }

  return (
    "Lumen (04) runs a Parallel 3-LLM council (GPT-OSS 120B, Qwen 3.8 27B, and Gemini Flash-Lite) with 6 prompt lenses (including Contrarian and Debate this) and a Side-by-side or One-at-a-time view. It scores pairwise Jaccard overlap (0-100%) on a live agreement ring while a separate-quota Gemini Judge streams an executive Synthesis, Where They Diverged callouts, and 1-10 verdicts. Under the hood, Redis singleflight (300 herd hits down to 15 runs), 30ms SSE batching, caller-token Supabase RLS, and 553 Vitest tests keep traffic fast and bounded. [source: Lumen]"
  );
}

function formatProjectReply(slug: string, q: string): string | null {
  if (slug === "lumen") {
    return formatLumenReply(q);
  }

  if (slug === "ad-measurement") {
    return (
      "Ad Measurement Study (05) analyzes causal incrementality across 6 randomized experiments covering 16.1M users. It separates true ad-driven conversions from organic buyers at a pooled Risk Ratio of 1.32 (95% CI 1.18-1.48), and pairs LightGBM uplift scoring with DuckDB SQL verification to show messaging the top 20% of Criteo users captures 68% of incremental conversions. [source: Ad Measurement Study]"
    );
  }

  const proj = ALL_PROJECTS.find((p) => p.slug === slug);
  if (!proj) return null;

  const metricsSummary = proj.metrics
    .map((m) => `${stripEmDash(m.value)} ${stripEmDash(m.label)}`)
    .join(", ");
  const stackSummary = proj.stack.slice(0, 5).join(", ");
  const tagline = stripEmDash(proj.tagline).replace(/\.$/, "");
  const impact = stripEmDash(proj.workflowImpact);

  return `${stripEmDash(proj.title)} (${proj.index}): ${tagline}. ${impact}${metricsSummary ? ` Key metrics: ${metricsSummary}.` : ""} Stack: ${stackSummary}. [source: ${proj.title}]`;
}

export function answerFromLocalContext(rawQuery: string): string {
  const q = rawQuery.toLowerCase().trim();

  // Match specific project titles, slugs, and distinctive project terms first
  for (const rule of PROJECT_MATCH_RULES) {
    if (rule.patterns.some((pat) => matchesPhrase(q, pat))) {
      const reply = formatProjectReply(rule.slug, q);
      if (reply) return reply;
    }
  }

  if (/\b(publications?|papers?|ieee|research|published)\b/i.test(q)) {
    const pubs = getPublishedIeeeRows()
      .map((p) => `${stripEmDash(p.venue)}: "${stripEmDash(p.title)}" (${p.status})`)
      .join("; and ");
    return `Vikram has strictly two published IEEE papers: ${pubs}. Ask about either system if you want the hardware setup or evaluation results. [source: Publications]`;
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
          ? " with the Postgraduate Merit Scholarship and Duffin Family Future Shapers Scholarship"
          : "";
        return `${stripEmDash(e.title)} at ${stripEmDash(e.venue)} (${stripEmDash(e.status)})${badgePart}`;
      })
      .join(", following his ");
    return `Vikram's education covers ${edu}. [source: Education]`;
  }

  if (
    /\b(goat|best|why hire|hire|strengths?|stand out|who is|about vikram|tell me about|background)\b/i.test(
      q
    )
  ) {
    return `Vikram spans hardware-to-production-AI rather than staying siloed in one layer: from a $269 Zynq FPGA medical imaging accelerator (17s screening) and 2 published IEEE papers to 16.1M-user causal uplift ML, leakage-proof time-series benchmarking, and a Redis-coalesced multi-LLM gateway verified by 553 Vitest tests. Ask about Synapse.PL, Lumen, Forecast Harness, or the Ad Measurement Study to dig into the architecture. [source: Portfolio Overview]`;
  }

  if (/\b(stack|skills?|data engineering|ai)\b/i.test(q)) {
    const summary = skillsData
      .map((s) => `${stripEmDash(s.cat)}: ${stripEmDash(s.items)}`)
      .join("; ");
    return `Across ${ALL_PROJECTS.length} shipped projects (4 Flagship Spotlights and 12 Archive builds), Vikram's stack covers ${summary}. Ask about any build to see those tools in production. [source: Skills]`;
  }

  if (/^(hi|hello|hey|yo|sup|greetings)\b/i.test(q)) {
    return `Hi there. You can ask about any of Vikram's ${ALL_PROJECTS.length} shipped projects (4 Flagship Spotlights: Synapse.PL, Forecast Harness, PaperChat, and Lumen, plus 12 Archive builds like the Ad Measurement Study), his engineering stack, education, or his 2 published IEEE papers. [source: Portfolio Overview]`;
  }

  return `Vikram has ${ALL_PROJECTS.length} shipped builds: 4 Flagship Spotlights (Synapse.PL, Forecast Harness, PaperChat, and Lumen) and 12 Archive builds (including the 16.1M-user Ad Measurement Study), plus 2 published IEEE papers. Ask about a specific project, architecture trade-off, or stack area. [source: Portfolio Overview]`;
}
