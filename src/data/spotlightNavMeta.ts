export interface SpotlightNavMeta {
  slug: string;
  num: string;
  label: string;
  wipeLabel: string;
  href: string;
  poster: string;
  telemetry: string;
  pill: string;
  shortPill: string;
  summary: string;
  accent: "gold" | "cyan";
  accentHex: string;
}

export const SPOTLIGHT_NAV_META: SpotlightNavMeta[] = [
  {
    slug: "synapse-pl",
    num: "01",
    label: "SYNAPSE.PL",
    wipeLabel: "01 SYNAPSE.PL",
    href: "/projects/synapse-pl",
    poster: "/synapse-demo-poster.jpg",
    telemetry: "1.32s @ 100MHz · AUC 0.903",
    pill: "13% LUT · 22% DSP · ARTIX-7",
    shortPill: "1.32s @ 100MHz",
    summary:
      "Zero-host AXI-Stream FPGA accelerator scoring 262K-neuron SNN bursts in 1.32s on a $269 Zynq-7020.",
    accent: "gold",
    accentHex: "#E5B869",
  },
  {
    slug: "forecast-harness",
    num: "02",
    label: "FORECAST HARNESS",
    wipeLabel: "02 FORECAST HARNESS",
    href: "/projects/forecast-harness",
    poster: "/forecast-taxi-poster.jpg",
    telemetry: "-44.3% EU Grid MAE · 94 Pytest",
    pill: "0 LEAKS · T_0 CAUSAL GUARD",
    shortPill: "-44.3% EU MAE",
    summary:
      "Causal walk-forward forecasting benchmark isolating look-ahead leaks across 105K multi-domain hourly rows.",
    accent: "cyan",
    accentHex: "#38BDF8",
  },
  {
    slug: "paperchat",
    num: "03",
    label: "PAPERCHAT",
    wipeLabel: "03 PAPERCHAT",
    href: "/projects/paperchat",
    poster: "/paperchat-demo-poster.jpg",
    telemetry: "<80MB RAM · 800 t/s SSE",
    pill: "100% CITED · 0 UNGROUNDED",
    shortPill: "<80MB RAM",
    summary:
      "Lightweight grounded PDF retrieval engine streaming inline sentence-level citations under an 80MB container cap.",
    accent: "cyan",
    accentHex: "#38BDF8",
  },
  {
    slug: "lumen",
    num: "04",
    label: "LUMEN",
    wipeLabel: "04 LUMEN",
    href: "/projects/lumen",
    poster: "/lumen-demo-poster.jpg",
    telemetry: "3x SSE · Redis Singleflight · 553 Tests",
    pill: "300 -> 15 HERD · 553 TESTS",
    shortPill: "Redis Singleflight",
    summary:
      "Refurbished 3-LLM workspace (GPT-OSS 120B, Qwen 3.8 27B, Gemini Flash Lite) with Contrarian lenses, Synthesis & Divergence verdict, Redis singleflight, and 30ms SSE batching.",
    accent: "gold",
    accentHex: "#E5B869",
  },
];

export const SPOTLIGHT_NAV_BY_SLUG: Record<string, SpotlightNavMeta> =
  Object.fromEntries(SPOTLIGHT_NAV_META.map((item) => [item.slug, item]));
