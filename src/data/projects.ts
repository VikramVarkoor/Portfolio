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
    kicker: "PRODUCTION DEPLOYED // MULTI-AGENT LLM",
    tagline: "Parallel 3-LLM consensus engine (Llama 3.3, Qwen 3, Kimi K2) with an automated judge agent.",
    workflowImpact:
      "Stops teams from trusting a single hallucinating model by streaming three frontier models in parallel, scoring inter-model agreement, and synthesizing one reconciled answer.",
    category: "AI & LLM",
    tier: "spotlight",
    metrics: [
      { value: "3x SSE", label: "Parallel Models", accent: "cyan" },
      { value: "0–100%", label: "Jaccard Judge", accent: "gold" },
    ],
    stack: ["Next.js 15", "TypeScript", "Supabase Postgres", "Groq API", "SSE", "Vercel"],
    links: [
      { label: "GitHub", href: "https://github.com/VikramVarkoor/Lumen" },
      { label: "Live Dashboard", href: "https://lumen-ten-psi.vercel.app/dashboard" },
    ],
    demoVideo: "/lumen-demo.mp4",
    summary:
      "Multi-agent LLM aggregator running concurrent worker streams across Llama 3.3 70B, Qwen 3 32B, and Kimi K2, reconciled by a two-step judge orchestrator.",
    bullets: [
      "Concurrent SSE streaming architecture populates all three model cards simultaneously via Promise.all instead of waiting on the slowest provider.",
      "Judge orchestrator performs Jaccard similarity inter-agent agreement scoring (0–100%), then synthesizes a unified answer drawing from all outputs.",
      "Automated per-agent benchmarking scores each model 1–10 on accuracy, depth, and clarity with a one-line critique and winner selection.",
      "Backed by Supabase Postgres on Vercel for auth-gated query history, shareable links, and one-click markdown export.",
    ],
  },
];

export const ARCHIVE_PROJECTS: ProjectItem[] = [
  {
    slug: "deriv",
    index: "05",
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
    summary: "Autonomous EUR/USD paper-trading agent ingesting 5-minute candles, enforcing 2:1 R:R and 0.55 confidence gates, and streaming live P&L over Supabase real-time subscriptions.",
    bullets: [
      "Risk rules enforced at both prompt and code level: 0.55 minimum confidence, mandatory 2:1 reward-to-risk, no pyramiding, automatic SL/TP closure.",
      "Caught and fixed a data-leakage bug causing a misleading 95.88% backtest, then verified the honest 52.51% directional accuracy vs. 46.59% baseline with Wilson CIs.",
      "61-test Jest/RTL suite (including strict red-green-refactor TDD) plus a 9-assertion Cypress E2E suite and custom Webpack SVGR config.",
    ],
  },
  {
    slug: "churn",
    index: "06",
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
    summary: "Parameterised customer analytics warehouse over 1,067,371 invoice lines and 5,942 customers with dual leakage tests, Youden's J thresholding, and BG/NBD + Gamma-Gamma CLV.",
    bullets: [
      "Dual leakage guard (dbt singular test + pytest) verified by planting and reverting a real leak.",
      "Fixed F1-threshold collapse under a 66.8% base rate by switching to Youden's J (49-day threshold, 0.885 recall).",
      "Deterministic verifier checks LLM summary numbers against warehouse outputs, with an offline stub client for CI testing.",
    ],
  },
  {
    slug: "syncrow",
    index: "07",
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
    summary: "Hardware R&D Intern in Dubai (May–Sep 2025) executing structured validation on intercoms, radar presence sensors, smart locks, ACs, energy clamps, and multi-mode gateways.",
    bullets: [
      "Designed a 17-step testing SOP covering power-up, protocol handshake, latency, backend telemetry validation, and stress testing.",
      "Built a 30+ device spec and reliability catalogue and authored cross-functional validation requirements with product and data science.",
      "Ran regression QA on the Syncrow Analytics dashboard and evaluated MQTT, ZigBee, and Tuya integration architectures.",
    ],
  },
  {
    slug: "pitch",
    index: "08",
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
    summary: "Full-stack AI PR tooling enforcing five newsworthiness criteria with strict Pydantic validation, automated retry paths, and side-by-side Azure + Vercel CI/CD.",
    bullets: [
      "Built retry handling for incomplete outputs and malformed JSON, verified by automated tests exercising the live retry path.",
      "Diagnosed and resolved 4 real Azure free-tier deployment failures (CPU quota, Basic Auth publish block, OAuth workflow scopes, build-time env wiring).",
    ],
  },
  {
    slug: "audit",
    index: "09",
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
    summary: "Sequential 4-agent CrewAI workflow (Risk Identifier, Internal Controls Specialist, Report Writer, Governance Reviewer) ingesting PDF/text business documents.",
    bullets: [
      "Governance Reviewer acts as a mandatory final gate checking for hallucinations, PII leakage, and enterprise tone compliance.",
      "LangChain document ingestion paired with Streamlit drag-and-drop UI and real-time agent status feedback.",
    ],
  },
  {
    slug: "smartmeter",
    index: "10",
    title: "Smart Meter Analytics",
    kicker: "DATA ENGINEERING // PYSPARK",
    tagline: "Honest PySpark vs. pandas benchmark across 100k to 10.5M synthetic IoT smart-meter rows.",
    workflowImpact: "Shows engineering teams exactly where Spark beats pandas (8–10x at 5M rows) and where JVM/shuffle overhead makes Spark the wrong tool.",
    category: "Data & ML",
    tier: "archive",
    metrics: [
      { value: "10.5M", label: "Parquet Rows", accent: "cyan" },
      { value: "8–10x", label: "Spark @ 5M", accent: "gold" },
    ],
    stack: ["PySpark", "Spark SQL", "Parquet", "pandas", "SQLite"],
    links: [{ label: "GitHub", href: "https://github.com/VikramVarkoor/Smart-meter-analytics" }],
    summary: "300-device synthetic IoT utility dataset (10,512,000 rows in partitioned Parquet) benchmarking identical windowed analytics queries in PySpark vs. pandas/SQLite.",
    bullets: [
      "Benchmarked at 100k, 1M, and 5M rows: pandas wins 7–30x at 100k; Spark wins 8–10x on windowed aggregations at 5M; pandas OOMs on the full 10.5M set.",
      "Honestly reports shuffle-heavy interval detection where pandas remains faster through 5M rows.",
    ],
  },
  {
    slug: "powerquality",
    index: "11",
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
    summary: "Streams 64-point analog voltage transducer bursts over Serial into a live Python FFT analyzer with dual time/frequency visualization and noise-resilient UTF-8 framing.",
    bullets: [
      "Computes fundamental frequency and Total Harmonic Distortion (THD) in real time with highlighted harmonic peaks.",
      "Explicit UTF-8 stream error handling keeps the serial link alive under electromagnetic interference.",
    ],
  },
  {
    slug: "smartbin",
    index: "12",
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
    summary: "Autonomous waste segregation system running MobileNet inference, OpenCV capture, and GPIO motor actuation fully offline on a Raspberry Pi.",
    bullets: [
      "Fine-tuned MobileNet CNN across 12 waste classes hitting ~97% Top-1 accuracy after 50 epochs.",
      "Drives stepper and servo gates directly from Raspberry Pi GPIO for live closed-loop sorting.",
    ],
  },
  {
    slug: "carbon",
    index: "13",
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
    summary: "Enterprise sustainability and CSR module featuring geospatial site comparisons, cron-scheduled KPI alerts, and supplier risk scoring.",
    bullets: [
      "Automated cron jobs evaluate KPI thresholds across sites without manual spreadsheet checks.",
      "Supplier compliance module includes risk scoring, audit trails, and Odoo security rule RBAC.",
    ],
  },
  {
    slug: "retail",
    index: "14",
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
    summary: "End-to-end retail operations pipeline pairing Python ETL and advanced SQL (LAG, CTEs, HAVING) with interactive Tableau Public views.",
    bullets: [
      "Four core business queries: regional margins, MoM sales growth (LAG), top margin products (CTEs), and unprofitable repeat buyers.",
    ],
  },
  {
    slug: "rgbled",
    index: "15",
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
    summary: "USB-C / Micro-USB RGB controller PCB with independent 2N7002 N-Channel MOSFET drivers, LDO regulation, and 10uF rail decoupling.",
    bullets: [
      "Includes complete Altium schematic/layout, PDF export, BOM, and fabrication-ready Gerber files.",
    ],
  },
];

export const ALL_PROJECTS = [...SPOTLIGHT_PROJECTS, ...ARCHIVE_PROJECTS];
