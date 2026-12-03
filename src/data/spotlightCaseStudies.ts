export interface SummaryCell {
  claim: string;
  metric: string;
  claimTail?: string;
  proof: string;
}

export interface SpecReadout {
  value: string;
  primaryDisplay: string;
  inlineUnit: string;
  prefix?: string;
  numericTarget?: number;
  decimals?: number;
  primarySuffix?: string;
  utilizationPct?: number;
  floorplanRegion?: "lut" | "dsp";
  label: string;
  sublabel: string;
  accent: "gold" | "cyan";
}

export interface SpecLedgerKeyValue {
  key: string;
  value: string;
}

export interface SpecLedgerRow {
  specId: string;
  subsystem: string;
  metricTag: string;
  decision: string;
  deepDive: string;
  deepDiveSpecs: SpecLedgerKeyValue[];
  accent: "gold" | "cyan";
}

export interface EnterpriseTransferColumn {
  headline: string;
  detail: string;
}

export interface EnterpriseTransferData {
  targetTeams: EnterpriseTransferColumn;
  workflowUpgrade: EnterpriseTransferColumn;
  deploymentValue: EnterpriseTransferColumn;
}

export interface SpotlightCaseStudyData {
  slug: string;
  indexLabel: string;
  targetHardware: string;
  statusLabel: string;
  categoryPills: string[];
  subtitle: string;
  summaryStrip: {
    bottleneck: SummaryCell;
    systemBuilt: SummaryCell;
    businessImpact: SummaryCell;
  };
  demoButtonLabel: string;
  demoCaption?: string;
  mediaMeta: string;
  demoAccent: "gold" | "cyan";
  specReadouts: [SpecReadout, SpecReadout, SpecReadout, SpecReadout];
  specLedger: SpecLedgerRow[];
  enterpriseTransfer: EnterpriseTransferData;
  nextSlug: string;
}

export const SPOTLIGHT_CASE_STUDIES: Record<string, SpotlightCaseStudyData> = {
  "synapse-pl": {
    slug: "synapse-pl",
    indexLabel: "01 / 04",
    targetHardware: "ZYNQ-7020 ARTIX-7",
    statusLabel: "VERIFIED",
    categoryPills: ["Hardware & FPGA", "Clinical AI", "Zynq-7020 SoC"],
    subtitle:
      "End-to-end 17-second MRI Alzheimer's screening on a $269 Xilinx Zynq-7020 FPGA SoC with explainable clinical reporting.",
    summaryStrip: {
      bottleneck: {
        claim: "Clinical MRI texture extraction stalls on",
        metric: "$3k-$10k GPU servers",
        proof: "Remote cloud queues block offline edge diagnostics.",
      },
      systemBuilt: {
        claim: "Vitis HLS 3D GLCM fabric linked via",
        metric: "zero-copy AXI4 DMA",
        proof: "252 Haralick features fused with ARM XGBoost cascade.",
      },
      businessImpact: {
        claim: "On-device screening completes in",
        metric: "17s at $269 BOM",
        proof: "0.903 AUC with local Grad-CAM and PDF reports.",
      },
    },
    demoButtonLabel: "Watch Hardware Demo",
    demoCaption: "ZYNQ-7020 ARTIX-7 // 1.32s @ 100MHz // EDGE INFERENCE",
    mediaMeta: "1080P · 60FPS · ON-DEMAND",
    demoAccent: "gold",
    specReadouts: [
      {
        value: "1.32s @ 100MHz",
        primaryDisplay: "1.32s",
        inlineUnit: "@ 100MHz",
        numericTarget: 1.32,
        decimals: 2,
        primarySuffix: "s",
        label: "3D GLCM EXTRACTION",
        sublabel: "Closed 10.0ns (100MHz) timing",
        accent: "gold",
      },
      {
        value: "13% LUT",
        primaryDisplay: "13%",
        inlineUnit: "LUT",
        numericTarget: 13,
        decimals: 0,
        primarySuffix: "%",
        utilizationPct: 13,
        floorplanRegion: "lut",
        label: "ARTIX-7 LOGIC FABRIC",
        sublabel: "Zynq-7020 PL slice utilization",
        accent: "gold",
      },
      {
        value: "22% DSP",
        primaryDisplay: "22%",
        inlineUnit: "DSP",
        numericTarget: 22,
        decimals: 0,
        primarySuffix: "%",
        utilizationPct: 22,
        floorplanRegion: "dsp",
        label: "FIXED-POINT COMPUTE",
        sublabel: "252 Haralick features across 13 dirs",
        accent: "gold",
      },
      {
        value: "0.903 AUC",
        primaryDisplay: "0.903",
        inlineUnit: "AUC",
        numericTarget: 0.903,
        decimals: 3,
        primarySuffix: "",
        label: "AD VS. CN CASCADE",
        sublabel: "3,436 ADNI MRI scans validated",
        accent: "cyan",
      },
    ],
    specLedger: [
      {
        specId: "[SPEC_01]",
        subsystem: "PL / PS Hardware Partitioning",
        metricTag: "1.32s @ 100MHz",
        decision: "Offload 8-block 3D GLCM texture math to Artix-7 PL; run cascade on ARM.",
        deepDive:
          "Sole-authored an 8-block (2x2x2) hippocampal ROI 3D GLCM pipeline in Vitis HLS 2022.1 C++ with loop pipelining directives while keeping ARM Cortex-A9 free for classification and UI telemetry.",
        deepDiveSpecs: [
          { key: "HLS IP PIPELINE", value: "2x2x2 block 3D GLCM · 13 dirs · 3 distances" },
          { key: "FEATURE MATRIX", value: "252 Haralick descriptors computed in 1.32s" },
          { key: "SOC PARTITION", value: "PL compute fabric + ARM PS orchestration" },
        ],
        accent: "gold",
      },
      {
        specId: "[SPEC_02]",
        subsystem: "AXI4-Stream Zero-Copy DMA Pipeline",
        metricTag: "64-BIT HP0 BURST",
        decision: "Stream quantized ROI voxels over shared DDR with zero CPU copy stalls.",
        deepDive:
          "Architected deterministic bidirectional transfers between ARM PS and FPGA PL over 64-bit AXI4-Stream DMA HP0 ports, eliminating intermediate buffer copies.",
        deepDiveSpecs: [
          { key: "BUS TOPOLOGY", value: "64-bit AXI4-Stream DMA over coherent HP0" },
          { key: "MEMORY PATH", value: "Zero-copy shared DDR3 voxel ring buffer" },
          { key: "TIMING BUDGET", value: "Deterministic burst transfer without CPU stall" },
        ],
        accent: "gold",
      },
      {
        specId: "[SPEC_03]",
        subsystem: "Fixed-Point Quantization & ML Cascade",
        metricTag: "13% LUT · 22% DSP",
        decision: "Close 10.0ns timing inside compact PL slices to feed Optuna XGBoost.",
        deepDive:
          "Quantized co-occurrence accumulators to close 10.0ns timing at 100MHz, driving a three-task XGBoost cascade validated across 3,436 ADNI scans.",
        deepDiveSpecs: [
          { key: "TIMING CLOSURE", value: "10.0ns clock period @ 100MHz (13% LUT, 22% DSP)" },
          { key: "CASCADE SCORES", value: "AUC 0.903 (AD/CN) · 0.803 (CN/MCI) · 0.779 (s/cMCI)" },
          { key: "EXPLAINABILITY", value: "On-device Grad-CAM heatmaps & PDF clinical summary" },
        ],
        accent: "cyan",
      },
    ],
    enterpriseTransfer: {
      targetTeams: {
        headline: "Edge MedTech, ADAS & Industrial Hardware",
        detail:
          "Embedded AI teams deploying deterministic imaging or sensor pipelines directly on edge SoCs.",
      },
      workflowUpgrade: {
        headline: "Sub-2s Deterministic Inference Without Cloud",
        detail:
          "Moves heavy 3D spatial kernels onto fixed-point PL fabrics with zero-copy DMA transport.",
      },
      deploymentValue: {
        headline: "Zero Cloud GPU Spend & Zero Data Egress",
        detail:
          "Meets strict latency SLAs and patient/factory data privacy inside a $269 edge envelope.",
      },
    },
    nextSlug: "forecast-harness",
  },
  "forecast-harness": {
    slug: "forecast-harness",
    indexLabel: "02 / 04",
    targetHardware: "DUCKDB + LIGHTGBM",
    statusLabel: "VERIFIED",
    categoryPills: ["Data & ML", "Forecasting", "Leakage Guard"],
    subtitle:
      "Leak-guarded day-ahead demand forecasting across 30 NYC taxi zones and 10 European electricity grids scored on 28 held-out days.",
    summaryStrip: {
      bottleneck: {
        claim: "Standard rolling backtests mask",
        metric: "silent target leakage",
        proof: "Repeat holdout tuning inflates offline forecast accuracy.",
      },
      systemBuilt: {
        claim: "Deterministic LightGBM harness with",
        metric: "physical holdout locks",
        proof: "Strict DuckDB causal lags backed by 94 pytest checks.",
      },
      businessImpact: {
        claim: "Cuts true held-out error by",
        metric: "44.3% on EU grids",
        proof: "423 MW vs 759 MW baseline and -13.7% across 30 NYC zones.",
      },
    },
    demoButtonLabel: "Launch Live Demos",
    demoCaption: "DUCKDB + LIGHTGBM // 28-DAY LOCKED HOLDOUT // 94 PYTEST CHECKS",
    mediaMeta: "STATIC ARTIFACTS · VERIFIED",
    demoAccent: "cyan",
    specReadouts: [
      {
        value: "-13.7% MAE",
        primaryDisplay: "-13.7%",
        inlineUnit: "MAE",
        prefix: "-",
        numericTarget: 13.7,
        decimals: 1,
        primarySuffix: "%",
        label: "NYC TAXI MAE",
        sublabel: "31.38 vs. 36.37 across 30 zones",
        accent: "cyan",
      },
      {
        value: "-44.3% MAE",
        primaryDisplay: "-44.3%",
        inlineUnit: "MAE",
        prefix: "-",
        numericTarget: 44.3,
        decimals: 1,
        primarySuffix: "%",
        label: "EU GRID MAE",
        sublabel: "423 MW vs. 759 MW baseline",
        accent: "gold",
      },
      {
        value: "94 PYTEST",
        primaryDisplay: "94",
        inlineUnit: "PYTEST",
        numericTarget: 94,
        decimals: 0,
        primarySuffix: "",
        label: "PYTEST GUARDS",
        sublabel: "Planted-leak failure test enforced",
        accent: "gold",
      },
      {
        value: "0 LEAKS",
        primaryDisplay: "0",
        inlineUnit: "LEAKS",
        numericTarget: 0,
        decimals: 0,
        primarySuffix: "",
        label: "LEAKAGE EVENTS",
        sublabel: "Physical holdout double-score lock",
        accent: "cyan",
      },
    ],
    specLedger: [
      {
        specId: "[SPEC_01]",
        subsystem: "Causal Pipeline Enforcement",
        metricTag: "0 LEAKS",
        decision: "Lock 28-day holdout after one scoring run and fail CI on planted future leaks.",
        deepDive:
          "Engineered a filesystem holdout lock that refuses repeat scoring runs unless explicitly reset, paired with an adversarial planted-leak test that blocks tainted merges.",
        deepDiveSpecs: [
          { key: "HOLDOUT LOCK", value: "Write-once 28-day seal preventing repeat peeking" },
          { key: "ADVERSARIAL CI", value: "Planted future-row injection test required to fail" },
          { key: "CUTOFF DISCIPLINE", value: "Strict T_0 dispatch origin boundary enforced" },
        ],
        accent: "gold",
      },
      {
        specId: "[SPEC_02]",
        subsystem: "Multi-Domain Feature Store",
        metricTag: "2 DOMAINS · 40 ZONES",
        decision: "Unify 30 NYC taxi zones and 10 EU power grids on lag-shifted DuckDB tables.",
        deepDive:
          "Built reproducible DuckDB feature pipelines enforcing causal lags and exogenous weather alignment across 30 NYC zones and 10 European grids.",
        deepDiveSpecs: [
          { key: "NYC MOBILITY", value: "30 zones · 31.38 vs 36.37 MAE (-13.7%)" },
          { key: "EU POWER GRIDS", value: "10 grids · 423 MW vs 759 MW MAE (-44.3%)" },
          { key: "EXOGENOUS LAG", value: "Aligned weather features isolate ~14% error drop" },
        ],
        accent: "cyan",
      },
      {
        specId: "[SPEC_03]",
        subsystem: "CI / Pytest Regression Suite",
        metricTag: "94 / 94 PASS",
        decision: "Validate temporal bounds, feature schemas, and serialized Vega-Lite artifacts.",
        deepDive:
          "Backed every forecast evaluation artifact with 94 automated pytest checks and static Vega-Lite dashboards compiled straight from logged Python outputs.",
        deepDiveSpecs: [
          { key: "TEST COVERAGE", value: "94 / 94 pytest invariants green across PRs" },
          { key: "ARTIFACT TRACE", value: "Vega-Lite charts trace directly to serialized CSV/JSON" },
          { key: "DETERMINISM", value: "Reproducible LightGBM seeds & pinned DuckDB queries" },
        ],
        accent: "gold",
      },
    ],
    enterpriseTransfer: {
      targetTeams: {
        headline: "Mobility, Logistics & Energy Ops Teams",
        detail:
          "ML platform and forecasting teams shipping demand, load, and ETA models into live dispatch.",
      },
      workflowUpgrade: {
        headline: "Auditable Causal Feature & Holdout Locks",
        detail:
          "Eliminates silent future-target leakage and optimistic offline backtests before model release.",
      },
      deploymentValue: {
        headline: "Reliable Surge, Pricing & Grid Allocation",
        detail:
          "Prevents costly live forecast regressions on day-one rollout across multi-region ops.",
      },
    },
    nextSlug: "paperchat",
  },
  paperchat: {
    slug: "paperchat",
    indexLabel: "03 / 04",
    targetHardware: "ONNX RUNTIME · GROQ SSE",
    statusLabel: "VERIFIED",
    categoryPills: ["AI & LLM", "ONNX RAG", "FastAPI + Next.js"],
    subtitle:
      "Grounded PDF retrieval and citation workspace streaming at 800 tokens/sec under an <80MB RAM ceiling with zero infrastructure cost.",
    summaryStrip: {
      bottleneck: {
        claim: "Legacy PyTorch + ChromaDB stacks burn",
        metric: "500MB+ RAM idle",
        proof: "Bloated dependencies force paid GPU containers for PDF RAG.",
      },
      systemBuilt: {
        claim: "FastAPI fastembed ONNX wired with",
        metric: "NumPy cosine retrieval",
        proof: "8-chunk rolling batches stream 800 t/s over Groq SSE.",
      },
      businessImpact: {
        claim: "Audits dense technical PDFs under",
        metric: "<80MB RAM at $0",
        proof: "100% inline paragraph citations with zero ungrounded claims.",
      },
    },
    demoButtonLabel: "Watch System Demo",
    demoCaption: "PAPERCHAT // <80MB RAM · 800 t/s SSE // GROUNDED PDF RAG",
    mediaMeta: "1080P · 60FPS · ON-DEMAND",
    demoAccent: "cyan",
    specReadouts: [
      {
        value: "<80 MB RAM",
        primaryDisplay: "<80",
        inlineUnit: "MB RAM",
        prefix: "<",
        numericTarget: 80,
        decimals: 0,
        primarySuffix: "",
        utilizationPct: 16,
        label: "PROCESS FOOTPRINT",
        sublabel: "16% of legacy 500MB PyTorch stack",
        accent: "gold",
      },
      {
        value: "800 t/s SSE",
        primaryDisplay: "800",
        inlineUnit: "t/s SSE",
        numericTarget: 800,
        decimals: 0,
        primarySuffix: "",
        label: "SSE TOKEN STREAM",
        sublabel: "Low-latency Groq API inference",
        accent: "cyan",
      },
      {
        value: "100% CITED",
        primaryDisplay: "100%",
        inlineUnit: "CITED",
        numericTarget: 100,
        decimals: 0,
        primarySuffix: "%",
        label: "SPAN ATTRIBUTION",
        sublabel: "Exact top-K paragraph mapping",
        accent: "cyan",
      },
      {
        value: "0 SPANS",
        primaryDisplay: "0",
        inlineUnit: "SPANS",
        numericTarget: 0,
        decimals: 0,
        primarySuffix: "",
        label: "UNGROUNDED CLAIMS",
        sublabel: "Strict top-K context window lock",
        accent: "gold",
      },
    ],
    specLedger: [
      {
        specId: "[SPEC_01]",
        subsystem: "Lightweight <80MB Indexing Engine",
        metricTag: "<80MB RAM",
        decision: "Replace PyTorch and ChromaDB with fastembed ONNX Runtime and NumPy search.",
        deepDive:
          "Eliminated 500MB+ of PyTorch and ChromaDB runtime weight by embedding 500-word overlapping chunks in rolling 8-chunk batches via fastembed ONNX (BAAI/bge-small-en-v1.5).",
        deepDiveSpecs: [
          { key: "EMBEDDER", value: "fastembed ONNX Runtime (bge-small-en-v1.5)" },
          { key: "INDEX STORE", value: "L2-normalized float32 NumPy matrix (384-dim)" },
          { key: "INGESTION CAP", value: "Rolling 8-chunk batches keep RSS ~74.2 MB" },
        ],
        accent: "gold",
      },
      {
        specId: "[SPEC_02]",
        subsystem: "Low-Latency 800 t/s SSE Pipeline",
        metricTag: "800 T/S SSE",
        decision: "Stream Groq inference tokens directly over FastAPI Server-Sent Events.",
        deepDive:
          "Streams response tokens to the Next.js workspace at ~800 t/s over Server-Sent Events while keeping FastAPI worker memory flat on free-tier CPU nodes.",
        deepDiveSpecs: [
          { key: "STREAM TRANSPORT", value: "FastAPI Uvicorn SSE -> Next.js client reader" },
          { key: "TOKEN THROUGHPUT", value: "~800 tokens/sec via Groq inference API" },
          { key: "SPLIT DEPLOYMENT", value: "Vercel frontend + Render free-tier CORS API" },
        ],
        accent: "cyan",
      },
      {
        specId: "[SPEC_03]",
        subsystem: "Deterministic Inline Citation Verification",
        metricTag: "100% CITED",
        decision: "Bind every streamed claim to ranked top-K source spans with page coordinates.",
        deepDive:
          "Resolves inline [1], [2], and [3] tokens against top-K cosine similarity hits so every claim links directly to its highlighted PDF paragraph.",
        deepDiveSpecs: [
          { key: "RETRIEVAL LOCK", value: "Top-K cosine spans constrain prompt context" },
          { key: "UI GROUNDING", value: "Interactive [1][2][3] tethers to source paragraph" },
          { key: "DRIFT POLICY", value: "0 ungrounded spans permitted outside context" },
        ],
        accent: "gold",
      },
    ],
    enterpriseTransfer: {
      targetTeams: {
        headline: "Legal, Fintech & Internal Engineering Docs",
        detail:
          "Product and enterprise knowledge teams needing verifiable document Q&A over sensitive PDFs.",
      },
      workflowUpgrade: {
        headline: "Strict Grounded Retrieval in <80MB Containers",
        detail:
          "Cuts vector stack bloat by 84% while enforcing inline source paragraph traceability.",
      },
      deploymentValue: {
        headline: "Zero GPU Cluster Cost & Instant Audit Trail",
        detail:
          "Runs on commodity CPU workers with zero unverified claims during compliance reviews.",
      },
    },
    nextSlug: "lumen",
  },
  lumen: {
    slug: "lumen",
    indexLabel: "04 / 04",
    targetHardware: "GROQ · GEMINI · REDIS · NGINX",
    statusLabel: "VERIFIED",
    categoryPills: ["AI & LLM", "Redis Singleflight", "SSE Consensus"],
    subtitle:
      "Refurbished 3-LLM workspace & hardened gateway (GPT-OSS 120B, Qwen 3.8 27B, Gemini Flash Lite) featuring Contrarian lens refraction, agreement ring, streaming Synthesis + Divergence judge, Redis singleflight, and 30ms SSE batching.",
    summaryStrip: {
      bottleneck: {
        claim: "Single-model chats hide drift & diverge",
        metric: "blindly under load",
        proof: "Users miss nuance without disagreement views, while bursts and unbatched SSE stall APIs.",
      },
      systemBuilt: {
        claim: "3-LLM council with Contrarian lens &",
        metric: "Synthesis + Divergence",
        proof: "Live agreement ring, Side-by-side compare, Redis singleflight (300 -> 15) & 30ms SSE batching.",
      },
      businessImpact: {
        claim: "Verified under k6 fault tests & floods:",
        metric: "553 tests · 369K blocked",
        proof: "Zero service-role RLS, 45s blue/green drain & -23% CPU per request.",
      },
    },
    demoButtonLabel: "Watch System Demo",
    demoCaption: "LUMEN // CONTRARIAN LENS · AGREEMENT RING · SYNTHESIS & DIVERGENCE · SIDE-BY-SIDE COMPARE",
    mediaMeta: "HD · 60FPS · 31S DEMO",
    demoAccent: "cyan",
    specReadouts: [
      {
        value: "553 TESTS",
        primaryDisplay: "553",
        inlineUnit: "TESTS",
        numericTarget: 553,
        decimals: 0,
        primarySuffix: "",
        label: "VITEST VERIFICATION",
        sublabel: "41 unit & integration suites + k6",
        accent: "cyan",
      },
      {
        value: "23% CPU/REQ",
        primaryDisplay: "23%",
        inlineUnit: "CPU/REQ",
        numericTarget: 23,
        decimals: 0,
        primarySuffix: "%",
        utilizationPct: 77,
        label: "30MS SSE BATCHING",
        sublabel: "3.89ms -> 3.00ms median at 300 req/s",
        accent: "gold",
      },
      {
        value: "20x COALESCED",
        primaryDisplay: "20x",
        inlineUnit: "COALESCED",
        numericTarget: 20,
        decimals: 0,
        primarySuffix: "x",
        label: "REDIS SINGLEFLIGHT",
        sublabel: "300 herd hits -> 15 model runs",
        accent: "cyan",
      },
      {
        value: "369K BLOCKED",
        primaryDisplay: "369K",
        inlineUnit: "BLOCKED",
        numericTarget: 369,
        decimals: 0,
        primarySuffix: "K",
        label: "ABUSE FLOOD SURVIVED",
        sublabel: "Only 10 reached providers · 200 health",
        accent: "gold",
      },
    ],
    specLedger: [
      {
        specId: "[SPEC_01]",
        subsystem: "3-Model Workspace, Lenses & Divergence Judge",
        metricTag: "SYNTHESIS + DIVERGENCE",
        decision: "Stream GPT-OSS 120B, Qwen 3.8 27B & Gemini Flash Lite in parallel with Contrarian lenses, live agreement ring, and separate-quota Gemini Verdict.",
        deepDive:
          "Combines Groq's openai/gpt-oss-120b and qwen/qwen3.8-27b with a dependency-free Gemini 3.5 Flash-Lite HTTP SSE client, rendering Side-by-side or One-at-a-time comparisons, a live Jaccard agreement ring, streaming executive Synthesis, Where They Diverged callouts, and 10/10 Judge's Verdict.",
        deepDiveSpecs: [
          { key: "WORKSPACE UX", value: "6 prompt lenses (Contrarian, Debate this), Cmd+K, Compare toggle" },
          { key: "SYNTHESIS & VERDICT", value: "Gemini completeGemini off Groq 8K TPM; Where They Diverged + 1-10 scores" },
          { key: "UPSTREAM POLICY", value: "45s deadline, 15s stall timer, 20% retry budget, 32 max inflight" },
        ],
        accent: "cyan",
      },
      {
        specId: "[SPEC_02]",
        subsystem: "Redis Singleflight & 30ms SSE Batching",
        metricTag: "-23% CPU · 20X HERD",
        decision: "Coalesce identical inflight bursts in Redis and coalesce SSE socket writes every 30ms.",
        deepDive:
          "SHA-256 Redis caching (3600s TTL) pairs with SET NX PX singleflight locks (20s lease, 5s heartbeat, Lua owner release), cutting 300 burst queries to 15 runs while 30ms frame flushing cuts CPU/req by 23%.",
        deepDiveSpecs: [
          { key: "THUNDERING HERD", value: "300 burst calls collapsed into 15 computed answers (285 waiting)" },
          { key: "SSE WRITE BATCH", value: "SSE_FLUSH_MS=30 lowers median CPU/req from 3.89ms to 3.00ms" },
          { key: "DISCONNECT ABORT", value: "Closed browser tabs detected in 18-19ms through nginx (0 leaks)" },
        ],
        accent: "gold",
      },
      {
        specId: "[SPEC_03]",
        subsystem: "Zero-Service-Role RLS & Blue/Green Drain",
        metricTag: "553 TESTS · 7 K6 SCENARIOS",
        decision: "Eliminate privileged DB keys, harden nginx/Redis rate caps, and drain replicas gracefully on deploy.",
        deepDive:
          "Replaced SUPABASE_SERVICE_ROLE_KEY with strict caller-token query_history RLS, per-request nonce CSP, and multi-tier flood limits tested across 369,461 requests, Redis/replica outages, and 45s SIGTERM drains.",
        deepDiveSpecs: [
          { key: "ABUSE DEFENSE", value: "369,461 flood hits -> 10 provider calls; 400 slowloris dropped 9.9s" },
          { key: "FAULT SURVIVAL", value: "6,001/6,001 (Redis stop) & 5,836/5,836 (replica stop) completed" },
          { key: "DEPLOYMENT & QA", value: "553 Vitest specs (41 files) + 45s blue/green drain (78/78 probes)" },
        ],
        accent: "cyan",
      },
    ],
    enterpriseTransfer: {
      targetTeams: {
        headline: "Production AI Gateway & Platform Teams",
        detail:
          "Teams operating multi-provider LLM products under real concurrency, token budgets, and hostile traffic.",
      },
      workflowUpgrade: {
        headline: "Singleflight Coalescing, Quota Isolation & Consensus",
        detail:
          "Eliminates duplicate burst spend, separates judge rate limits, and surfaces deterministic Jaccard agreement.",
      },
      deploymentValue: {
        headline: "Load-Tested & Abuse-Hardened from Day 1",
        detail:
          "Proven with 553 automated tests, 7 k6 chaos scenarios, caller-token RLS, and zero-downtime blue/green deploys.",
      },
    },
    nextSlug: "synapse-pl",
  },
};
