"use client";

import { useState } from "react";

type AdTab = "meta" | "uplift" | "nulls";
type UpliftPreset = "top20" | "rand20" | "all100";

const NULL_LEDGER = [
  {
    id: "HILLSTROM UPLIFT",
    metric: "25% vs. 20% random",
    verdict: "WEAK // REPORTED TRANSPARENTLY",
    detail:
      "Predictive targeting on the smaller Hillstrom e-mail experiment barely beat the 20% random baseline and is documented as weak.",
  },
  {
    id: "CUPED VARIANCE REDUCTION",
    metric: "0.02% CI narrowing",
    verdict: "NULL // LOW PRE-PERIOD SIGNAL",
    detail:
      "Pre-experiment covariates on Hillstrom barely predicted conversion, leaving CUPED with almost nothing to sharpen intervals.",
  },
  {
    id: "OLIST 16-WK FORECAST",
    metric: "Naive MAE 228 vs. 273",
    verdict: "BASELINE WINS // ~80 WKS HISTORY",
    detail:
      "Over rolling 16-week backtests on ~80 usable weeks of Olist history, the naive rule beat LightGBM (MAE 228 vs. 273).",
  },
  {
    id: "OLIST DELAY & MONITOR",
    metric: "1.86 vs. 4.29 stars",
    verdict: "ASSOCIATION // 25 FLAGGED WEEKS",
    detail:
      "Orders >3 days late averaged 1.86 stars vs. 4.29 on time (observational, non-randomized); backed by 39 known-answer tests and src/verify_summary.py.",
  },
] as const;

const PRESET_DATA: Record<
  UpliftPreset,
  {
    label: string;
    audiencePct: number;
    capturedPct: number;
    xCoord: number;
    yCoord: number;
    note: string;
  }
> = {
  top20: {
    label: "TOP 20% TARGETED",
    audiencePct: 20,
    capturedPct: 68,
    xCoord: 154.4,
    yCoord: 75.84,
    note: "LightGBM uplift ranking isolates responsive users: targeting the top 20% captures 68% of incremental conversions (served via FastAPI /score).",
  },
  rand20: {
    label: "RANDOM 20%",
    audiencePct: 20,
    capturedPct: 20,
    xCoord: 154.4,
    yCoord: 153.6,
    note: "Unranked random selection over 20% of Criteo users yields proportional 20% incremental capture, losing 48 pp vs. LightGBM uplift targeting.",
  },
  all100: {
    label: "100% BROADCAST",
    audiencePct: 100,
    capturedPct: 100,
    xCoord: 516,
    yCoord: 24,
    note: "Full 13.98M ITT cohort broadcast reaches 100% of lift while paying 5x impression volume for the lower 80% tail.",
  },
};

const rrToX = (rr: number) => 60 + ((rr - 0.85) / 1.15) * 520;

export default function AdMeasurementBench() {
  const [activeTab, setActiveTab] = useState<AdTab>("meta");
  const [preset, setPreset] = useState<UpliftPreset>("top20");

  const activePreset = PRESET_DATA[preset];

  const nullX = rrToX(1.0);
  const ciLowX = rrToX(1.18);
  const ciHighX = rrToX(1.48);
  const pooledX = rrToX(1.32);
  const looLowX = rrToX(1.26);
  const looHighX = rrToX(1.4);
  const spreadLowX = rrToX(1.06);
  const spreadHighX = rrToX(1.87);

  return (
    <div data-proof-bench="ad-measurement" className="space-y-5">
      {/* Bench Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div className="space-y-1">
          <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#38BDF8]">
            INTERACTIVE PROOF BENCH // 05
          </span>
          <h2 className="font-sans text-lg sm:text-xl font-semibold tracking-[-0.02em] text-[#F4F5F7]">
            Causal Incrementality &amp; Uplift Bench
          </h2>
        </div>

        <span className="border border-[#38BDF8]/30 bg-[#38BDF8]/[0.07] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#38BDF8] tabular-nums">
          16.1M USERS // 6 RCTS
        </span>
      </div>

      {/* Mode Switcher Tabs */}
      <div
        role="tablist"
        aria-label="Ad measurement verification modes"
        className="grid grid-cols-1 sm:grid-cols-3 border border-white/[0.08] bg-white/[0.08] gap-px"
      >
        {(
          [
            { id: "meta", label: "01 // 6-RCT META-ANALYSIS" },
            { id: "uplift", label: "02 // CRITEO UPLIFT CAPTURE" },
            { id: "nulls", label: "03 // TRANSPARENT NULLS" },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[44px] px-4 py-2.5 text-left font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                isActive
                  ? "bg-[#090B0F] text-[#38BDF8] border-b-2 border-[#38BDF8]"
                  : "bg-[#060709] text-[#8A909E] hover:bg-[#0C0E13] hover:text-[#F4F5F7]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Mode 01: 6-RCT Meta-Analysis */}
      {activeTab === "meta" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 border border-white/[0.08] bg-white/[0.08] gap-px">
            <div className="bg-[#090B0F] p-4 space-y-1">
              <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A909E]">
                POOLED RISK RATIO
              </span>
              <span className="block font-mono text-xl font-medium text-[#38BDF8] tabular-nums">
                RR 1.32
              </span>
              <span className="block font-mono text-[11px] text-[#8A909E] tabular-nums">
                95% CI [1.18, 1.48]
              </span>
            </div>

            <div className="bg-[#090B0F] p-4 space-y-1">
              <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A909E]">
                LEAVE-ONE-OUT RANGE
              </span>
              <span className="block font-mono text-xl font-medium text-[#E5B869] tabular-nums">
                1.26 - 1.40
              </span>
              <span className="block font-mono text-[11px] text-[#8A909E]">
                No single study owns result
              </span>
            </div>

            <div className="bg-[#090B0F] p-4 space-y-1">
              <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A909E]">
                CHANNEL SPREAD
              </span>
              <span className="block font-mono text-xl font-medium text-[#F4F5F7] tabular-nums">
                +6% to +87%
              </span>
              <span className="block font-mono text-[11px] text-[#8A909E] tabular-nums">
                I2 = 99.7% heterogeneity
              </span>
            </div>
          </div>

          <div className="border border-white/[0.08] bg-[#060709] p-4 sm:p-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A909E]">
              <span>FOREST SCALE // POOLED RISK RATIO &amp; SENSITIVITY</span>
              <span className="text-[#38BDF8]">NULL LINE RR = 1.00</span>
            </div>

            <svg
              viewBox="0 0 640 165"
              className="h-auto w-full"
              role="img"
              aria-label="Pooled Risk Ratio 1.32 forest plot with 95% confidence interval 1.18 to 1.48"
            >
              {/* Grid axis */}
              <line
                x1="60"
                y1="132"
                x2="580"
                y2="132"
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="1"
              />
              {[0.9, 1.0, 1.25, 1.5, 1.75, 2.0].map((tick) => {
                const x = rrToX(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={x}
                      y1="132"
                      x2={x}
                      y2="138"
                      stroke="rgba(255,255,255,0.28)"
                      strokeWidth="1"
                    />
                    <text
                      x={x}
                      y="153"
                      textAnchor="middle"
                      fill={tick === 1.0 ? "#F87171" : "#8A909E"}
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      {tick.toFixed(2)}
                    </text>
                  </g>
                );
              })}

              {/* 1.00 Null Vertical Reference */}
              <line
                x1={nullX}
                y1="16"
                x2={nullX}
                y2="132"
                stroke="rgba(248,113,113,0.55)"
                strokeWidth="1.2"
                strokeDasharray="4 4"
              />

              {/* Row 1: 6-Study Individual Spread (+6% to +87%) */}
              <text
                x="14"
                y="40"
                fill="#8A909E"
                fontSize="10"
                fontFamily="monospace"
              >
                SPREAD
              </text>
              <line
                x1={spreadLowX}
                y1="36"
                x2={spreadHighX}
                y2="36"
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="2"
              />
              <circle cx={spreadLowX} cy="36" r="3" fill="#8A909E" />
              <circle cx={spreadHighX} cy="36" r="3" fill="#8A909E" />
              <text
                x={spreadHighX + 8}
                y="40"
                fill="#8A909E"
                fontSize="10"
                fontFamily="monospace"
              >
                1.06-1.87
              </text>

              {/* Row 2: Pooled 95% CI [1.18, 1.48] + RR 1.32 Diamond */}
              <text
                x="14"
                y="76"
                fill="#38BDF8"
                fontSize="10"
                fontFamily="monospace"
              >
                POOLED
              </text>
              <line
                x1={ciLowX}
                y1="72"
                x2={ciHighX}
                y2="72"
                stroke="#38BDF8"
                strokeWidth="3.5"
              />
              <line
                x1={ciLowX}
                y1="64"
                x2={ciLowX}
                y2="80"
                stroke="#38BDF8"
                strokeWidth="1.5"
              />
              <line
                x1={ciHighX}
                y1="64"
                x2={ciHighX}
                y2="80"
                stroke="#38BDF8"
                strokeWidth="1.5"
              />
              <polygon
                points={`${pooledX},62 ${pooledX + 9},72 ${pooledX},82 ${pooledX - 9},72`}
                fill="#38BDF8"
              />
              <text
                x={ciHighX + 10}
                y="76"
                fill="#F4F5F7"
                fontSize="11"
                fontFamily="monospace"
              >
                1.32 [1.18, 1.48]
              </text>

              {/* Row 3: Leave-One-Out Sensitivity [1.26, 1.40] */}
              <text
                x="14"
                y="112"
                fill="#E5B869"
                fontSize="10"
                fontFamily="monospace"
              >
                LOO CI
              </text>
              <line
                x1={looLowX}
                y1="108"
                x2={looHighX}
                y2="108"
                stroke="#E5B869"
                strokeWidth="2.5"
              />
              <circle cx={looLowX} cy="108" r="3" fill="#E5B869" />
              <circle cx={looHighX} cy="108" r="3" fill="#E5B869" />
              <text
                x={looHighX + 10}
                y="112"
                fill="#E5B869"
                fontSize="10"
                fontFamily="monospace"
              >
                1.26 - 1.40
              </text>
            </svg>
          </div>

          <div className="border border-white/[0.08] bg-[#090B0F] px-4 py-3 font-mono text-xs leading-[1.6] text-[#8A909E]">
            <span className="text-[#F4F5F7]">CRITEO ITT RECEIPT: </span>
            <span className="tabular-nums">
              13.98M users counted by assigned group, 0.19% base conversion -&gt;
              +0.12 pp lift (+59% relative), bootstrap confirmed across all 6 studies.
            </span>
          </div>
        </div>
      )}

      {/* Mode 02: Criteo Uplift Capture */}
      {activeTab === "uplift" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 border border-white/[0.08] bg-white/[0.08] gap-px">
            {(["top20", "rand20", "all100"] as const).map((key) => {
              const item = PRESET_DATA[key];
              const isSelected = preset === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPreset(key)}
                  className={`min-h-[44px] px-4 py-3 text-left font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                    isSelected
                      ? "bg-[#090B0F] text-[#38BDF8] border border-[#38BDF8]/50"
                      : "bg-[#060709] text-[#8A909E] hover:bg-[#0C0E13] hover:text-[#F4F5F7]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 border border-white/[0.08] bg-white/[0.08] gap-px">
            <div className="lg:col-span-7 bg-[#060709] p-4 sm:p-5">
              <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A909E]">
                <span>CUMULATIVE UPLIFT CAPTURE CURVE</span>
                <span className="text-[#38BDF8]">LIGHTGBM VS. RANDOM</span>
              </div>

              <svg
                viewBox="0 0 560 220"
                className="h-auto w-full"
                role="img"
                aria-label="Criteo uplift curve showing 20 percent targeted capturing 68 percent of incremental conversions"
              >
                {/* Axes */}
                <line
                  x1="64"
                  y1="186"
                  x2="516"
                  y2="186"
                  stroke="rgba(255,255,255,0.18)"
                  strokeWidth="1"
                />
                <line
                  x1="64"
                  y1="24"
                  x2="64"
                  y2="186"
                  stroke="rgba(255,255,255,0.18)"
                  strokeWidth="1"
                />

                {/* Grid reference ticks */}
                <line
                  x1="154.4"
                  y1="24"
                  x2="154.4"
                  y2="186"
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="1"
                />
                <line
                  x1="64"
                  y1="75.84"
                  x2="516"
                  y2="75.84"
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="1"
                />

                {/* Random Baseline Diagonal */}
                <line
                  x1="64"
                  y1="186"
                  x2="516"
                  y2="24"
                  stroke="rgba(138,144,158,0.45)"
                  strokeWidth="1.5"
                  strokeDasharray="5 5"
                />

                {/* LightGBM Uplift Curve through (20%, 68%) */}
                <path
                  d="M 64 186 C 95 112 122 86 154.4 75.84 C 240 49 365 32 516 24"
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="2.5"
                />

                {/* Crosshair to selected operating point */}
                <line
                  x1={activePreset.xCoord}
                  y1="186"
                  x2={activePreset.xCoord}
                  y2={activePreset.yCoord}
                  stroke={preset === "rand20" ? "#8A909E" : "#38BDF8"}
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                />
                <line
                  x1="64"
                  y1={activePreset.yCoord}
                  x2={activePreset.xCoord}
                  y2={activePreset.yCoord}
                  stroke={preset === "rand20" ? "#8A909E" : "#38BDF8"}
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                />

                <circle
                  cx={activePreset.xCoord}
                  cy={activePreset.yCoord}
                  r="6"
                  fill={preset === "rand20" ? "#8A909E" : "#38BDF8"}
                />
                <circle
                  cx={activePreset.xCoord}
                  cy={activePreset.yCoord}
                  r="11"
                  fill="none"
                  stroke={preset === "rand20" ? "#8A909E" : "#38BDF8"}
                  strokeOpacity="0.35"
                  strokeWidth="1.5"
                />

                <text
                  x="64"
                  y="206"
                  fill="#8A909E"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  0%
                </text>
                <text
                  x="154.4"
                  y="206"
                  textAnchor="middle"
                  fill="#38BDF8"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  20% TARGETED
                </text>
                <text
                  x="516"
                  y="206"
                  textAnchor="end"
                  fill="#8A909E"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  100% AUDIENCE
                </text>
                <text
                  x="54"
                  y="79"
                  textAnchor="end"
                  fill="#38BDF8"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  68%
                </text>
                <text
                  x="54"
                  y="29"
                  textAnchor="end"
                  fill="#8A909E"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  100%
                </text>
              </svg>
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between gap-4 bg-[#090B0F] p-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A909E]">
                    ACTIVE OPERATING POINT
                  </span>
                  <span className="inline-flex items-center gap-1.5 border border-[#38BDF8]/30 bg-[#38BDF8]/[0.08] px-2 py-0.5 font-mono text-[10px] text-[#38BDF8]">
                    FASTAPI /SCORE
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="border border-white/[0.08] bg-[#060709] p-3">
                    <span className="block font-mono text-[10px] text-[#8A909E]">
                      MESSAGED
                    </span>
                    <span className="font-mono text-xl font-medium text-[#F4F5F7] tabular-nums">
                      {activePreset.audiencePct}%
                    </span>
                  </div>
                  <div className="border border-white/[0.08] bg-[#060709] p-3">
                    <span className="block font-mono text-[10px] text-[#8A909E]">
                      LIFT CAPTURED
                    </span>
                    <span
                      className={`font-mono text-xl font-medium tabular-nums ${
                        preset === "rand20" ? "text-[#8A909E]" : "text-[#38BDF8]"
                      }`}
                    >
                      {activePreset.capturedPct}%
                    </span>
                  </div>
                </div>

                <p className="font-sans text-[14px] leading-[1.55] text-[#8A909E]">
                  {activePreset.note}
                </p>
              </div>

              <div className="border-t border-white/[0.06] pt-3 font-mono text-[11px] text-[#8A909E]">
                DuckDB + pandas KPI crosscheck + LightGBM boosters committed
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mode 03: Transparent Nulls Audit Ledger */}
      {activeTab === "nulls" && (
        <div className="grid grid-cols-1 md:grid-cols-2 border border-white/[0.08] bg-white/[0.08] gap-px">
          {NULL_LEDGER.map((row) => (
            <div key={row.id} className="bg-[#090B0F] p-4 sm:p-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#38BDF8]">
                  {row.id}
                </span>
                <span className="border border-white/[0.1] bg-[#060709] px-2 py-0.5 font-mono text-[10px] text-[#E5B869]">
                  {row.verdict}
                </span>
              </div>
              <div className="font-mono text-base font-medium text-[#F4F5F7] tabular-nums">
                {row.metric}
              </div>
              <p className="font-sans text-[14px] leading-[1.55] text-[#8A909E]">
                {row.detail}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
