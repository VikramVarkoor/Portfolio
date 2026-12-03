export type RoleCategory = "Data & ML" | "AI & LLM" | "Hardware & FPGA";

export interface ProjectMetric {
  value: string;
  label: string;
  accent?: "gold" | "cyan";
}

export interface ProjectLink {
  label: string;
  href: string;
}

export interface ArchiveDossierFields {
  bottleneck: string;
  systemBuilt: string;
  impact: string;
  domain: string;
  scope: string;
  deliverable: string;
}

export interface ProjectItem {
  slug: string;
  index: string;
  title: string;
  kicker: string;
  tagline: string;
  workflowImpact: string;
  category: RoleCategory;
  tier: "spotlight" | "archive";
  metrics: ProjectMetric[];
  stack: string[];
  links: ProjectLink[];
  demoVideo?: string;
  poster?: string;
  archiveDossier?: ArchiveDossierFields;
  summary: string;
  bullets: string[];
}

export const SPOTLIGHT_PROJECTS: ProjectItem[] = [
  {
    slug: "synapse-pl",
    index: "01",
    title: "Synapse.PL / HEAD System",
    kicker: "SENIOR DESIGN // FPGA & CLINICAL AI",
    tagline: "17-second MRI Alzheimer's screening on a $269 Zynq-7020 FPGA instead of $3k–$10k GPUs.",
    workflowImpact:
      "Replaces slow cloud/GPU radiology bottlenecks with edge silicon screening, Grad-CAM explainability, and one-click PDF clinical reports.",
    category: "Hardware & FPGA",
    tier: "spotlight",
    metrics: [
      { value: "17s", label: "End-to-End", accent: "gold" },
      { value: "AUC 0.903", label: "3,436 Scans", accent: "cyan" },
    ],
    stack: ["Vitis HLS", "Vivado", "Zynq-7020", "AXI4-Stream DMA", "XGBoost", "Next.js 16", "TypeScript"],
    links: [],
    demoVideo: "/synapse-demo.mp4",
    summary:
      "Hardware-Accelerated Explainable Alzheimer's Detection (HEAD) system achieving end-to-end MRI-to-diagnosis inference in 17 seconds on a $269 Xilinx Zynq-7020 SoC (PYNQ-Z2), versus $3,000–$10,000 GPU setups.",
    bullets: [
      "Sole contributor for 3D GLCM texture extraction: designed an 8-block (2x2x2) hippocampal ROI pipeline extracting 252 Haralick features across 13 spatial directions and 3 voxel distances.",
      "Implemented the accelerator in Vitis HLS 2022.1 (C++ with pipeline directives) and synthesized via Vivado: 1.32s bilateral extraction at 100 MHz (10.95ns actual vs. 15ns constraint), 13% LUT and 22% DSP utilization.",
      "Architected an ARM Cortex-A9 to FPGA interface over AXI4-Stream DMA on shared DDR memory for zero-overhead data transfer while keeping the ARM core free.",
      "Three-task cascade classifier (XGBoost + Optuna) hitting AUC 0.903 (AD vs. CN), 0.803 (CN vs. MCI), and 0.779 (Stable vs. Converting MCI) across 3,436 ADNI scans.",
      "Built the full-stack Next.js 16 / React 19 clinical dashboard with an interactive 3D MRI viewer, Grad-CAM overlays, SHAP attribution, FPGA vs. CPU benchmarks, and one-click PDF report export.",
    ],
  },
  {
    slug: "forecast-harness",
    index: "02",
    title: "Forecast Harness",
    kicker: "PRODUCTION DEPLOYED // FORECASTING & DATA SCIENCE",
    tagline: "Leak-guarded day-ahead demand forecasting across 30 NYC taxi zones and 10 EU power grids.",
    workflowImpact:
      "Eliminates silent backtest leakage in operational forecasting by physically blocking double-scoring and tracing every published KPI to raw result files.",
    category: "Data & ML",
    tier: "spotlight",
    metrics: [
      { value: "-13.7%", label: "NYC Taxi MAE", accent: "cyan" },
      { value: "-44.3%", label: "EU Grid MAE", accent: "gold" },
    ],
    stack: ["Python", "LightGBM", "DuckDB", "pandas", "Vega-Lite", "pytest", "Vercel"],
    links: [
      { label: "GitHub", href: "https://github.com/VikramVarkoor/Forecast-harness" },
      { label: "Taxi Demo", href: "https://forecast-harness.vercel.app" },
      { label: "Electricity Demo", href: "https://forecast-harness.vercel.app/elec.html" },
    ],
    summary:
      "Day-ahead demand forecasting harness predicting hourly NYC ride-hail trips (30 zones) and European electricity load (10 countries), scored on 28 held-out days with strict automated leakage prevention.",
    bullets: [
      "Cut held-out MAE 13.7% on NYC taxi pickups (31.38 vs. 36.37) and 44.3% on European electricity load (423 vs. 759 MW) against baselines, winning 26/28 and 27/28 days respectively.",
      "Built a held-out guard that physically refuses a second scoring run unless forced, plus a leak test proven to fail when a deliberate leak is planted.",
      "Benchmarked honestly against European grid operators' own forecasts (468 MW) and ran a separate weather test where measured temperature cut error ~14% across all 10 countries.",
      "Generated a static Vega-Lite results dashboard directly from Python outputs so every chart traces to a source file, backed by 94 automated pytest tests.",
    ],
  },
  {
    slug: "paperchat",
    index: "03",
    title: "PaperChat",
    kicker: "PRODUCTION DEPLOYED // GROUNDED RAG",
    tagline: "Zero-cost RAG PDF workspace streaming ~800 tokens/sec under 80MB RAM with inline citations.",
    workflowImpact:
      "Cuts technical document and contract review from hours to seconds while running at $0 cloud cost instead of heavy GPU/PyTorch vector servers.",
    category: "AI & LLM",
    tier: "spotlight",
    metrics: [
      { value: "<80MB", label: "RAM Footprint", accent: "cyan" },
      { value: "800 t/s", label: "SSE Stream", accent: "gold" },
    ],
    stack: ["Next.js 14", "FastAPI", "fastembed (ONNX)", "NumPy", "Groq API", "Tailwind CSS"],
    links: [
      { label: "GitHub", href: "https://github.com/VikramVarkoor/PaperChat" },
      { label: "Live App", href: "https://paper-chat-five.vercel.app" },
    ],
    demoVideo: "/paperchat-demo.mp4",
    summary:
      "Full-stack RAG application where users upload dense technical PDFs and query them in real time with semantic retrieval and exact source citations, engineered to run under 80MB RAM.",
    bullets: [
      "Replaced PyTorch + ChromaDB (~500MB) with fastembed (ONNX runtime, BAAI/bge-small-en-v1.5) and custom NumPy cosine similarity to run under 80MB RAM on Render's free tier.",
      "Implemented 8-chunk batched indexing (~500-word overlapping chunks, 384-dim cosine top-K retrieval) to eliminate memory spikes during ingestion.",
      "Streams answers over Server-Sent Events at ~800 tokens/sec via Groq API alongside a live sources panel surfacing the exact referenced spans.",
      "Split production deployment: Next.js 14 frontend on Vercel and FastAPI/Uvicorn backend on Render with full CORS and zero infrastructure cost.",
    ],
  },
  {
    slug: "lumen",
    index: "04",
    title: "Lumen",
    kicker: "PRODUCTION HARDENED // MULTI-LLM GATEWAY",
    tagline:
      "Parallel 3-LLM consensus engine (GPT-OSS 120B, Qwen 3.8 27B, Gemini Flash Lite) with Contrarian lens refraction, streaming Synthesis & Divergence verdict, Redis singleflight, and 30ms SSE batching.",
    workflowImpact:
      "Turns multi-model disagreement into signal while protecting LLM budgets under bursts: streams 3 frontier models side-by-side or one-at-a-time, renders a real-time Jaccard agreement ring, streams an executive Synthesis + Divergence verdict via a separate Gemini judge, and collapses 300 thundering-herd requests into 15 model runs.",
    category: "AI & LLM",
    tier: "spotlight",
    metrics: [
      { value: "300 -> 15", label: "Singleflight Herd", accent: "cyan" },
      { value: "553 Tests", label: "Vitest + k6 Suite", accent: "gold" },
    ],
    stack: ["Next.js 15", "TypeScript", "Redis (ioredis)", "Groq + Gemini", "Supabase RLS", "Docker + k6"],
    links: [
      { label: "GitHub", href: "https://github.com/VikramVarkoor/Lumen" },
      { label: "Live Dashboard", href: "https://lumen-ten-psi.vercel.app/dashboard" },
    ],
    demoVideo: "/lumen-demo.mp4",
    summary:
      "Refurbished multi-LLM workspace & production gateway streaming GPT-OSS 120B, Qwen 3.8 27B (Groq), and Gemini 3.5 Flash-Lite (HTTP SSE) with 6 prompt lenses (Contrarian, Debate this, Best stack), live agreement ring, streaming Synthesis + Where They Diverged verdict, Redis singleflight, and 30ms SSE batching.",
    bullets: [
      "Refurbished workspace features 6 prompt lenses (Contrarian, Debate this, Explain simply, Best stack, Predict, Compare), Cmd+K command bar, Side-by-side vs One-at-a-time view toggle, live agreement ring, streaming Synthesis + Where They Diverged card, 10/10 Judge's Verdict, Markdown export, and auth-gated History.",
      "Cross-provider parallel SSE council streams GPT-OSS 120B and Qwen 3.8 27B on Groq alongside Gemini 3.5 Flash-Lite over header-authed HTTP SSE, moving Synthesis and the 1-10 Judge off Groq's 8K TPM ceiling onto Gemini.",
      "SHA-256 Redis cache (ioredis, 3600s TTL) and SET NX PX singleflight coalescing (20s lease, 5s heartbeat, Lua owner release) collapse 300 concurrent herd requests into 15 computed answers; 30ms SSE frame batching cuts median CPU/req by 23% (3.89ms to 3.00ms at 300 req/s) with 18-19ms closed-tab abort.",
      "Eliminated Supabase service-role DB keys for strict caller-token RLS, added per-request nonce CSP, survived 369,461 flood requests, and passed 553 Vitest tests (41 files), 7 k6 fault scenarios, and 45s blue/green drain rehearsals (78/78 probes).",
    ],
  },
];

export const ARCHIVE_PROJECTS: ProjectItem[] = [
  {
    slug: "ad-measurement",
    index: "05",
    title: "Ad Measurement Study",
    kicker: "CAUSAL INFERENCE // INCREMENTALITY & UPLIFT",
    tagline: "Causal incrementality study across 6 randomized experiments (16.1M users) with LightGBM uplift scoring and DuckDB SQL verification.",
    workflowImpact: "Separates true ad-driven conversions from organic buyers (pooled RR 1.32, 95% CI 1.18-1.48) and proves messaging the top 20% of Criteo users captures 68% of incremental conversions.",
    category: "Data & ML",
    tier: "archive",
    metrics: [
      { value: "16.1M", label: "Users (6 RCTs)", accent: "cyan" },
      { value: "RR 1.32", label: "95% CI 1.18-1.48", accent: "gold" },
      { value: "20% -> 68%", label: "Uplift Capture", accent: "cyan" },
    ],
    stack: ["Python", "DuckDB SQL", "LightGBM", "FastAPI", "pandas", "Tableau Public", "Looker Studio"],
    links: [
      { label: "GitHub", href: "https://github.com/VikramVarkoor/Ad-Measurement-Study" },
      { label: "Live Scoring API", href: "https://uplift-scoring-api.onrender.com" },
      { label: "Tableau Dashboard", href: "https://public.tableau.com/app/profile/vikram.varkoor/viz/Marketing-Incrementality-Experiments/Dashboard1" },
      { label: "Looker Studio", href: "https://datastudio.google.com/reporting/91ee4f11-caab-4b8e-8fd7-fdde1dca2961" },
    ],
    archiveDossier: {
      bottleneck: "Counting every exposed buyer as an ad win over-credits marketing spend because many converters would have bought organically without seeing an ad.",
      systemBuilt: "Pre-registered causal pipeline across 6 randomized experiments (16.1M users) pairing DuckDB SQL + pandas KPI cross-checks, LightGBM uplift modeling, FastAPI serving, and an Olist weekly monitor.",
      impact: "Measured pooled risk ratio 1.32 (95% CI 1.18-1.48; channel spread +6% to +87%, I2 = 99.7%), isolated 68% of Criteo lift in the top 20% deciles, and reported CUPED and Hillstrom nulls honestly.",
      domain: "Causal Inference & Uplift Modeling",
      scope: "6 RCTs, Meta-Analysis, Uplift API & 39 Tests",
      deliverable: "Verified Incrementality Pipeline + FastAPI Uplift Service",
    },
    summary: "Randomized incrementality measurement across 6 public experiments covering 16.1 million users (including 13.98M Criteo ITT users), paired with a live FastAPI uplift scorer, Olist weekly anomaly monitor, and build-time number verifier.",
    bullets: [
      "Every one of the 6 experiments shows positive lift excluding zero (confirmed by independent bootstrap): Criteo display ads lift conversion +0.12 pp on a 0.19% base (+59% relative, 13.98M ITT users); pooled RR 1.32 (95% CI 1.18-1.48, leave-one-out 1.26-1.40, I2 = 99.7%).",
      "Ranking Criteo users with a LightGBM uplift model captures 68% of incremental conversions by messaging only the top 20%, served via FastAPI (/score).",
      "Weak and null results reported transparently: Hillstrom uplift barely beats random (25% vs. 20%), CUPED narrowed Hillstrom intervals by only 0.02%, and naive baseline beat LightGBM across 16 rolling Olist forecast weeks (MAE 228 vs. 273).",
      "Olist monitor flags 25 unusual weeks and measures late orders (>3 days late) averaging 1.86 stars vs. 4.29 on time; KPIs cross-checked across DuckDB SQL, pandas, and Excel formulas with 39 known-answer tests and src/verify_summary.py.",
    ],
  },
  {
    slug: "deriv",
    index: "06",
    title: "Deriv Trading Agent",
    kicker: "PRODUCTION DEPLOYED // TRADING & AI",
    tagline: "Autonomous EUR/USD paper-trading agent with 61 Jest tests, Cypress E2E, and honest backtesting.",
    workflowImpact: "Enforces deterministic risk gates around LLM decisions and caught a 95.88% backtest leakage bug before deployment.",
    category: "AI & LLM",
    tier: "archive",
    metrics: [
      { value: "61 Tests", label: "Jest + Cypress", accent: "cyan" },
      { value: "5,000h", label: "Validated Data", accent: "gold" },
    ],
    stack: ["Next.js 14", "TypeScript", "Redux Toolkit", "Jest/RTL", "Cypress", "Supabase", "scikit-learn"],
    links: [
      { label: "GitHub", href: "https://github.com/VikramVarkoor/Deriv-Trading-Agent" },
      { label: "Live App", href: "https://deriv-agent.vercel.app" },
    ],
    archiveDossier: {
      bottleneck: "Unconstrained LLM trading signals suffer from over-trading, missing stop-losses, and inflated backtest accuracy caused by subtle feature leakage.",
      systemBuilt: "Autonomous EUR/USD 5-minute candle paper-trading agent enforcing code-level 0.55 confidence and 2:1 reward-to-risk gates over live Supabase subscriptions.",
      impact: "Isolated and eliminated a 95.88% backtest leakage bug, validating an honest 52.51% directional accuracy vs. 46.59% baseline across 61 Jest/RTL and 9 Cypress checks.",
      domain: "Autonomous Trading & Full-Stack QA",
      scope: "Solo System Architecture, TDD & Backtest Validation",
      deliverable: "Deterministic Risk-Gated Trading Agent + 70 Automated Tests",
    },
    summary: "Autonomous EUR/USD paper-trading agent ingesting 5-minute candles, enforcing 2:1 R:R and 0.55 confidence gates, and streaming live P&L over Supabase real-time subscriptions.",
    bullets: [
      "Risk rules enforced at both prompt and code level: 0.55 minimum confidence, mandatory 2:1 reward-to-risk, no pyramiding, automatic SL/TP closure.",
      "Caught and fixed a data-leakage bug causing a misleading 95.88% backtest, then verified the honest 52.51% directional accuracy vs. 46.59% baseline with Wilson CIs.",
      "61-test Jest/RTL suite (including strict red-green-refactor TDD) plus a 9-assertion Cypress E2E suite and custom Webpack SVGR config.",
    ],
  },
  {
    slug: "churn",
    index: "07",
    title: "Churn-CLV-DBT",
    kicker: "DATA ENGINEERING // DBT & DUCKDB",
    tagline: "Parameterised dbt + DuckDB warehouse over 1.06M invoice lines for leakage-safe churn & CLV.",
    workflowImpact: "Proves top 16.5% of customers drive 68.1% of revenue while guarding LLM executive summaries with a deterministic number verifier.",
    category: "Data & ML",
    tier: "archive",
    metrics: [
      { value: "1.06M", label: "Invoice Rows", accent: "cyan" },
      { value: "68.1%", label: "Top-Tier Rev", accent: "gold" },
    ],
    stack: ["dbt", "DuckDB", "Python", "LightGBM", "PyMC-Marketing", "pytest", "Groq API"],
    links: [{ label: "GitHub", href: "https://github.com/VikramVarkoor/Churn-CLV-DBT" }],
    archiveDossier: {
      bottleneck: "Raw retail invoice warehouses commonly leak future purchase labels into churn models and allow LLM executive reports to hallucinate revenue figures.",
      systemBuilt: "Parameterised dbt + DuckDB analytical pipeline over 1,067,371 invoice lines pairing LightGBM churn prediction with BG/NBD + Gamma-Gamma CLV modeling.",
      impact: "Switched thresholding to Youden's J (49-day horizon, 0.885 recall), surfaced that 16.5% of accounts generate 68.1% of revenue, and verified all LLM numbers deterministically.",
      domain: "Analytical Warehouse & Retention ML",
      scope: "dbt Modeling, Leakage Testing & Bayesian CLV",
      deliverable: "Leakage-Guarded DuckDB Warehouse + Deterministic Verifier",
    },
    summary: "Parameterised customer analytics warehouse over 1,067,371 invoice lines and 5,942 customers with dual leakage tests, Youden's J thresholding, and BG/NBD + Gamma-Gamma CLV.",
    bullets: [
      "Dual leakage guard (dbt singular test + pytest) verified by planting and reverting a real leak.",
      "Fixed F1-threshold collapse under a 66.8% base rate by switching to Youden's J (49-day threshold, 0.885 recall).",
      "Deterministic verifier checks LLM summary numbers against warehouse outputs, with an offline stub client for CI testing.",
    ],
  },
  {
    slug: "syncrow",
    index: "08",
    title: "Syncrow IoT R&D",
    kicker: "INTERNSHIP // HARDWARE R&D",
    tagline: "422-hour hardware validation internship designing a 17-step QA protocol across 15+ IoT device types.",
    workflowImpact: "Standardized smart-home hardware onboarding and built a 30+ device reliability catalogue used across product and data teams.",
    category: "Hardware & FPGA",
    tier: "archive",
    metrics: [
      { value: "422 Hrs", label: "Hardware R&D", accent: "gold" },
      { value: "30+", label: "Device Catalogue", accent: "cyan" },
    ],
    stack: ["MQTT", "ZigBee", "Tuya Platform", "Hikvision", "Hardware QA"],
    links: [],
    archiveDossier: {
      bottleneck: "Smart-building hardware onboarding lacked uniform bench validation across MQTT, ZigBee, and Tuya endpoints, delaying production telemetry integration.",
      systemBuilt: "Structured 17-step validation SOP and regression bench covering intercoms, radar presence sensors, smart locks, HVAC controls, energy clamps, and multi-mode gateways.",
      impact: "Standardized hardware sign-off across 15+ device categories and authored a 30+ device reliability catalogue shared by engineering, product, and data science teams.",
      domain: "Industrial IoT Hardware Validation",
      scope: "422-Hour Hardware R&D Internship (Dubai, May-Sep 2025)",
      deliverable: "17-Step Hardware QA SOP & 30+ Device Spec Catalogue",
    },
    summary: "Hardware R&D Intern in Dubai (May-Sep 2025) executing structured validation on intercoms, radar presence sensors, smart locks, ACs, energy clamps, and multi-mode gateways.",
    bullets: [
      "Designed a 17-step testing SOP covering power-up, protocol handshake, latency, backend telemetry validation, and stress testing.",
      "Built a 30+ device spec and reliability catalogue and authored cross-functional validation requirements with product and data science.",
      "Ran regression QA on the Syncrow Analytics dashboard and evaluated MQTT, ZigBee, and Tuya integration architectures.",
    ],
  },
  {
    slug: "pitch",
    index: "09",
    title: "Pitch Angle Finder",
    kicker: "DUAL-CLOUD // AI & DEVOPS",
    tagline: "Pydantic-validated PR angle generator deployed independently on Vercel/Render and Microsoft Azure.",
    workflowImpact: "Eliminates malformed LLM JSON in production with schema-enforced retries and dual-cloud GitHub Actions CI/CD.",
    category: "AI & LLM",
    tier: "archive",
    metrics: [
      { value: "2 Clouds", label: "Azure + Vercel", accent: "cyan" },
      { value: "Pydantic", label: "Retry Guard", accent: "gold" },
    ],
    stack: ["FastAPI", "Pydantic", "Next.js", "Azure App Service", "GitHub Actions", "pytest"],
    links: [
      { label: "GitHub", href: "https://github.com/VikramVarkoor/pitch-angle-finder" },
      { label: "Live App", href: "https://pitch-angle-finder.vercel.app" },
    ],
    archiveDossier: {
      bottleneck: "Unstructured LLM responses frequently break downstream UI contracts with missing fields or invalid JSON during multi-criteria PR angle generation.",
      systemBuilt: "FastAPI + Next.js application enforcing five newsworthiness constraints through strict Pydantic schemas, live retry fallback loops, and dual-cloud deployment.",
      impact: "Prevented schema regressions in production via automated retry-path pytest coverage and resolved 4 live Azure App Service CI/CD infrastructure blockers.",
      domain: "Structured LLM APIs & Cloud DevOps",
      scope: "Full-Stack Implementation & Dual-Cloud CI/CD",
      deliverable: "Pydantic-Guarded FastAPI Backend + Azure/Vercel Pipelines",
    },
    summary: "Full-stack AI PR tooling enforcing five newsworthiness criteria with strict Pydantic validation, automated retry paths, and side-by-side Azure + Vercel CI/CD.",
    bullets: [
      "Built retry handling for incomplete outputs and malformed JSON, verified by automated tests exercising the live retry path.",
      "Diagnosed and resolved 4 real Azure free-tier deployment failures (CPU quota, Basic Auth publish block, OAuth workflow scopes, build-time env wiring).",
    ],
  },
  {
    slug: "audit",
    index: "10",
    title: "AI Audit Risk Analyzer",
    kicker: "MULTI-AGENT // AI GOVERNANCE",
    tagline: "4-agent CrewAI audit pipeline with a dedicated AI Governance Reviewer sign-off gate.",
    workflowImpact: "Automates control-gap analysis on business documents while screening every draft for hallucinations, PII leakage, and compliance tone.",
    category: "AI & LLM",
    tier: "archive",
    metrics: [
      { value: "4 Agents", label: "CrewAI Chain", accent: "cyan" },
      { value: "PII Gate", label: "Governance QA", accent: "gold" },
    ],
    stack: ["Python", "CrewAI", "LangChain", "Gemini API", "Streamlit"],
    links: [{ label: "GitHub", href: "https://github.com/VikramVarkoor/Audit-agent" }],
    archiveDossier: {
      bottleneck: "Single-prompt document audit tools mix risk extraction with draft generation and lack an independent compliance check against PII leakage or unsupported claims.",
      systemBuilt: "Sequential 4-agent CrewAI chain separating Risk Identification, Internal Controls Mapping, Report Writing, and final Governance Review over LangChain ingestion.",
      impact: "Enforced a deterministic Governance Reviewer gate inspecting every report draft for PII exposure, hallucinations, and enterprise tone inside a live Streamlit interface.",
      domain: "Multi-Agent Orchestration & AI Governance",
      scope: "Agent Chain Architecture & Compliance Gate Design",
      deliverable: "4-Agent CrewAI Audit Pipeline with Mandatory PII Gate",
    },
    summary: "Sequential 4-agent CrewAI workflow (Risk Identifier, Internal Controls Specialist, Report Writer, Governance Reviewer) ingesting PDF/text business documents.",
    bullets: [
      "Governance Reviewer acts as a mandatory final gate checking for hallucinations, PII leakage, and enterprise tone compliance.",
      "LangChain document ingestion paired with Streamlit drag-and-drop UI and real-time agent status feedback.",
    ],
  },
  {
    slug: "smartmeter",
    index: "11",
    title: "Smart Meter Analytics",
    kicker: "DATA ENGINEERING // PYSPARK",
    tagline: "Honest PySpark vs. pandas benchmark across 100k to 10.5M synthetic IoT smart-meter rows.",
    workflowImpact: "Shows engineering teams exactly where Spark beats pandas (8-10x at 5M rows) and where JVM/shuffle overhead makes Spark the wrong tool.",
    category: "Data & ML",
    tier: "archive",
    metrics: [
      { value: "10.5M", label: "Parquet Rows", accent: "cyan" },
      { value: "8-10x", label: "Spark @ 5M", accent: "gold" },
    ],
    stack: ["PySpark", "Spark SQL", "Parquet", "pandas", "SQLite"],
    links: [{ label: "GitHub", href: "https://github.com/VikramVarkoor/Smart-meter-analytics" }],
    archiveDossier: {
      bottleneck: "Data teams routinely adopt distributed Spark pipelines by default without measuring the crossover scale where JVM startup and shuffle latency hurt small-batch workloads.",
      systemBuilt: "Reproducible Parquet benchmark over 10,512,000 rows from 300 synthetic IoT meters running identical windowed aggregations across PySpark, pandas, and SQLite.",
      impact: "Documented exact scaling thresholds: pandas wins 7-30x at 100k rows, Spark leads 8-10x on windowed queries at 5M rows, and pandas OOMs at full 10.5M scale.",
      domain: "Distributed Compute Benchmarking",
      scope: "Data Synthesis, Query Parity & Memory Profiling",
      deliverable: "10.5M-Row Parquet Benchmark Suite (PySpark vs. pandas)",
    },
    summary: "300-device synthetic IoT utility dataset (10,512,000 rows in partitioned Parquet) benchmarking identical windowed analytics queries in PySpark vs. pandas/SQLite.",
    bullets: [
      "Benchmarked at 100k, 1M, and 5M rows: pandas wins 7-30x at 100k; Spark wins 8-10x on windowed aggregations at 5M; pandas OOMs on the full 10.5M set.",
      "Honestly reports shuffle-heavy interval detection where pandas remains faster through 5M rows.",
    ],
  },
  {
    slug: "powerquality",
    index: "12",
    title: "Power Quality Analyzer",
    kicker: "EMBEDDED // DSP & FFT",
    tagline: "Real-time Arduino Uno + NumPy FFT harmonic distortion monitor over live serial bursts.",
    workflowImpact: "Catches AC power harmonic anomalies live on low-cost hardware instead of waiting for offline batch logs.",
    category: "Hardware & FPGA",
    tier: "archive",
    metrics: [
      { value: "64-Pt", label: "Live FFT", accent: "gold" },
      { value: "THD", label: "Dual-Domain", accent: "cyan" },
    ],
    stack: ["Arduino Uno", "Python", "NumPy FFT", "PySerial", "matplotlib"],
    links: [{ label: "GitHub", href: "https://github.com/VikramVarkoor/Power-Quality-Spectral-Analyzer" }],
    archiveDossier: {
      bottleneck: "Low-cost microcontroller power monitors typically log raw voltage samples for delayed offline analysis and crash when EMI corrupts serial UTF-8 byte framing.",
      systemBuilt: "Streaming 64-point analog transducer pipeline pairing Arduino Uno acquisition over PySerial with live NumPy FFT computation and dual-domain visualization.",
      impact: "Computes fundamental frequency and Total Harmonic Distortion (THD) in real time while recovering cleanly from serial framing glitches under electrical noise.",
      domain: "Embedded DSP & Spectral Diagnostics",
      scope: "Microcontroller Acquisition & Live Python FFT Pipeline",
      deliverable: "Real-Time 64-Pt Harmonic Distortion Monitor",
    },
    summary: "Streams 64-point analog voltage transducer bursts over Serial into a live Python FFT analyzer with dual time/frequency visualization and noise-resilient UTF-8 framing.",
    bullets: [
      "Computes fundamental frequency and Total Harmonic Distortion (THD) in real time with highlighted harmonic peaks.",
      "Explicit UTF-8 stream error handling keeps the serial link alive under electromagnetic interference.",
    ],
  },
  {
    slug: "smartbin",
    index: "13",
    title: "Smart Recycling Bin",
    kicker: "EDGE CV // TOP 5 OF 50 TEAMS",
    tagline: "97% Top-1 MobileNet waste classifier driving closed-loop stepper/servo sorting on Raspberry Pi.",
    workflowImpact: "Closes the loop from edge computer vision straight to physical actuation with zero cloud dependency.",
    category: "Hardware & FPGA",
    tier: "archive",
    metrics: [
      { value: "97%", label: "Top-1 Accuracy", accent: "gold" },
      { value: "12-Class", label: "Offline Edge", accent: "cyan" },
    ],
    stack: ["Raspberry Pi", "MobileNet", "OpenCV", "TensorFlow", "GPIO Stepper/Servo"],
    links: [{ label: "GitHub", href: "https://github.com/VikramVarkoor/Smart-Bin" }],
    archiveDossier: {
      bottleneck: "Automated waste sorting stalls when edge devices depend on cloud inference latency or fail to translate class predictions into deterministic mechanical actuation.",
      systemBuilt: "Offline Raspberry Pi vision and actuation controller combining OpenCV capture, a 12-class MobileNet CNN, and direct GPIO stepper/servo gate sequencing.",
      impact: "Achieved ~97% Top-1 classification accuracy across 12 waste classes after 50 epochs and placed Top 5 out of 50 competing engineering teams.",
      domain: "Edge Computer Vision & Mechatronics",
      scope: "Model Training, Embedded Inference & GPIO Actuation",
      deliverable: "Offline 12-Class Edge Sorter (Top 5 of 50 Teams)",
    },
    summary: "Autonomous waste segregation system running MobileNet inference, OpenCV capture, and GPIO motor actuation fully offline on a Raspberry Pi.",
    bullets: [
      "Fine-tuned MobileNet CNN across 12 waste classes hitting ~97% Top-1 accuracy after 50 epochs.",
      "Drives stepper and servo gates directly from Raspberry Pi GPIO for live closed-loop sorting.",
    ],
  },
  {
    slug: "carbon",
    index: "14",
    title: "Carbon & CSR Odoo ERP",
    kicker: "ENTERPRISE // ODOO & POSTGRES",
    tagline: "Full-stack Odoo ERP module for multi-site CSR KPI tracking, cron alerts, and supplier audits.",
    workflowImpact: "Automates ESG threshold alerting and role-based supplier compliance directly inside an existing Odoo ERP workflow.",
    category: "Data & ML",
    tier: "archive",
    metrics: [
      { value: "Odoo", label: "ERP Module", accent: "cyan" },
      { value: "RBAC", label: "Audit Trails", accent: "gold" },
    ],
    stack: ["Python", "Odoo Framework", "PostgreSQL", "JavaScript"],
    links: [{ label: "GitHub", href: "https://github.com/VikramVarkoor/Carbon-Emission-and-Sustainabillity-tracker-with-image-detection" }],
    archiveDossier: {
      bottleneck: "Multi-site sustainability audits frequently sit outside core ERP workflows in fragmented spreadsheets lacking automated threshold alerts or role-based audit trails.",
      systemBuilt: "Custom Odoo ERP + PostgreSQL extension integrating geospatial facility comparisons, cron-driven KPI monitors, and supplier risk scoring tables.",
      impact: "Replaced manual threshold checks with scheduled Odoo cron alerts while enforcing role-based access rules and immutable audit records across supplier reviews.",
      domain: "Enterprise ERP & Sustainability Data",
      scope: "Odoo Model Design, Cron Automation & PostgreSQL RBAC",
      deliverable: "Multi-Site CSR Compliance & Alerting Odoo Module",
    },
    summary: "Enterprise sustainability and CSR module featuring geospatial site comparisons, cron-scheduled KPI alerts, and supplier risk scoring.",
    bullets: [
      "Automated cron jobs evaluate KPI thresholds across sites without manual spreadsheet checks.",
      "Supplier compliance module includes risk scoring, audit trails, and Odoo security rule RBAC.",
    ],
  },
  {
    slug: "retail",
    index: "15",
    title: "Retail Operations Analytics",
    kicker: "ANALYTICS // SQL & TABLEAU",
    tagline: "Normalized SQLite ETL, window-function anomaly queries, and executive Tableau dashboard.",
    workflowImpact: "Surfaces unprofitable repeat customers and margin leakage across 10k US retail orders.",
    category: "Data & ML",
    tier: "archive",
    metrics: [
      { value: "10k", label: "Retail Orders", accent: "cyan" },
      { value: "SQL+BI", label: "Window Funcs", accent: "gold" },
    ],
    stack: ["Python", "SQLite", "SQL Window Functions", "Tableau Public"],
    links: [{ label: "GitHub", href: "https://github.com/VikramVarkoor/Retail-Operations-Analytics" }],
    archiveDossier: {
      bottleneck: "Flat transactional spreadsheets hide negative-margin repeat buyers and mask month-over-month discount erosion across regional retail segments.",
      systemBuilt: "Normalized Python-to-SQLite ETL pipeline paired with analytical SQL queries (LAG window functions, CTEs, HAVING filters) feeding an interactive Tableau view.",
      impact: "Isolated unprofitable repeat accounts, ranked top-margin SKUs, and exposed regional MoM variance across 10,000 US retail transactions.",
      domain: "Relational ETL & Business Intelligence",
      scope: "Schema Normalization, Window SQL & Tableau Design",
      deliverable: "Normalized SQLite Pipeline + Executive Tableau Views",
    },
    summary: "End-to-end retail operations pipeline pairing Python ETL and advanced SQL (LAG, CTEs, HAVING) with interactive Tableau Public views.",
    bullets: [
      "Four core business queries: regional margins, MoM sales growth (LAG), top margin products (CTEs), and unprofitable repeat buyers.",
    ],
  },
  {
    slug: "rgbled",
    index: "16",
    title: "USB RGB Controller PCB",
    kicker: "HARDWARE // PCB DESIGN",
    tagline: "Schematic-to-Gerber triple-MOSFET PWM controller PCB exported for Altium & KiCad.",
    workflowImpact: "Fabrication-ready hardware package with full BOM, LDO power regulation, and crosstalk-free channel switching.",
    category: "Hardware & FPGA",
    tier: "archive",
    metrics: [
      { value: "3-Ch", label: "2N7002 PWM", accent: "gold" },
      { value: "Gerbers", label: "Fab-Ready", accent: "cyan" },
    ],
    stack: ["EasyEDA Pro", "Altium Designer", "LDO", "MOSFET PWM"],
    links: [{ label: "GitHub", href: "https://github.com/VikramVarkoor/USB-RGB-LED-Controller-using-EasyEDA" }],
    archiveDossier: {
      bottleneck: "Prototype breadboard RGB drivers suffer voltage sag, channel crosstalk, and lack manufacturable power decoupling and documentation for board fabrication.",
      systemBuilt: "USB-C / Micro-USB PCB routing three isolated 2N7002 N-Channel MOSFET PWM stages backed by LDO rail regulation and 10uF decoupling capacitors.",
      impact: "Delivered a complete manufacturing release containing Altium schematics, routed layout, PDF documentation, full BOM, and verified Gerber packages.",
      domain: "Board-Level Power & PWM PCB Design",
      scope: "Schematic Capture, PCB Routing & Fabrication Release",
      deliverable: "Triple-MOSFET USB PWM Controller BOM & Gerber Package",
    },
    summary: "USB-C / Micro-USB RGB controller PCB with independent 2N7002 N-Channel MOSFET drivers, LDO regulation, and 10uF rail decoupling.",
    bullets: [
      "Includes complete Altium schematic/layout, PDF export, BOM, and fabrication-ready Gerber files.",
    ],
  },
];

export const ALL_PROJECTS = [...SPOTLIGHT_PROJECTS, ...ARCHIVE_PROJECTS];
