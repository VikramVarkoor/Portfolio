"use client";

import { useState } from "react";

type ChurnTab = "threshold" | "pareto" | "verifier";

export default function ChurnRetentionBench() {
  const [activeTab, setActiveTab] = useState<ChurnTab>("threshold");
  const [thresholdMode, setThresholdMode] = useState<"f1" | "youden">("youden");
  const [simulateTamper, setSimulateTamper] = useState<boolean>(false);

  return (
    <div data-proof-bench="churn" className="space-y-5">
      {/* Bench Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div className="space-y-1">
          <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#38BDF8]">
            INTERACTIVE PROOF BENCH // 07
          </span>
          <h2 className="font-sans text-lg sm:text-xl font-semibold tracking-[-0.02em] text-[#F4F5F7]">
            Leakage-Safe Retention &amp; CLV Bench
          </h2>
        </div>

        <span className="border border-[#38BDF8]/30 bg-[#38BDF8]/[0.07] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#38BDF8] tabular-nums">
          1,067,371 ROWS // 5,942 CUST
        </span>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Churn and CLV verification modes"
        className="grid grid-cols-1 sm:grid-cols-3 border border-white/[0.08] bg-white/[0.08] gap-px"
      >
        {(
          [
            { id: "threshold", label: "01 // THRESHOLD COLLAPSE FIX" },
            { id: "pareto", label: "02 // BG/NBD + GAMMA-GAMMA PARETO" },
            { id: "verifier", label: "03 // DUAL LEAKAGE & LLM VERIFIER" },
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

      {/* Mode 01: Threshold Collapse Fix */}
      {activeTab === "threshold" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 border border-white/[0.08] bg-white/[0.08] gap-px">
            <button
              type="button"
              onClick={() => setThresholdMode("f1")}
              className={`min-h-[44px] px-4 py-3 text-left font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                thresholdMode === "f1"
                  ? "bg-[#090B0F] text-[#F87171] border border-[#F87171]/50"
                  : "bg-[#060709] text-[#8A909E] hover:bg-[#0C0E13] hover:text-[#F4F5F7]"
              }`}
            >
              [ F1 THRESHOLD (COLLAPSED) ]
            </button>
            <button
              type="button"
              onClick={() => setThresholdMode("youden")}
              className={`min-h-[44px] px-4 py-3 text-left font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                thresholdMode === "youden"
                  ? "bg-[#090B0F] text-[#38BDF8] border border-[#38BDF8]/50"
                  : "bg-[#060709] text-[#8A909E] hover:bg-[#0C0E13] hover:text-[#F4F5F7]"
              }`}
            >
              [ YOUDEN&apos;S J (ACTIVE) ]
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 border border-white/[0.08] bg-white/[0.08] gap-px">
            <div className="bg-[#090B0F] p-4 space-y-1">
              <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A909E]">
                COHORT BASE RATE
              </span>
              <span className="block font-mono text-xl font-medium text-[#E5B869] tabular-nums">
                66.8%
              </span>
              <span className="block font-mono text-[11px] text-[#8A909E]">
                Skewed positive class
              </span>
            </div>

            <div className="bg-[#090B0F] p-4 space-y-1">
              <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A909E]">
                CALIBRATED HORIZON
              </span>
              <span className="block font-mono text-xl font-medium text-[#F4F5F7] tabular-nums">
                {thresholdMode === "youden" ? "49-Day" : "COLLAPSED"}
              </span>
              <span className="block font-mono text-[11px] text-[#8A909E]">
                {thresholdMode === "youden"
                  ? "Youden's J operating cut"
                  : "F1 degenerates under base rate"}
              </span>
            </div>

            <div className="bg-[#090B0F] p-4 space-y-1">
              <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A909E]">
                CHURN RECALL
              </span>
              <span
                className={`block font-mono text-xl font-medium tabular-nums ${
                  thresholdMode === "youden"
                    ? "text-[#38BDF8]"
                    : "text-[#F87171]"
                }`}
              >
                {thresholdMode === "youden" ? "0.885" : "DEGRADED"}
              </span>
              <span className="block font-mono text-[11px] text-[#8A909E]">
                {thresholdMode === "youden"
                  ? "Restored LightGBM discrimination"
                  : "Naive F1 optimizes majority bias"}
              </span>
            </div>
          </div>

          <div className="border border-white/[0.08] bg-[#060709] p-4 space-y-2">
            <div className="flex justify-between font-mono text-[11px] text-[#8A909E]">
              <span>THRESHOLD STABILITY INDICATOR</span>
              <span
                className={
                  thresholdMode === "youden"
                    ? "text-[#38BDF8]"
                    : "text-[#F87171]"
                }
              >
                {thresholdMode === "youden"
                  ? "YOUDEN'S J LOCKED // 49-DAY HORIZON"
                  : "F1 THRESHOLD COLLAPSE DETECTED"}
              </span>
            </div>
            <div className="h-3 w-full border border-white/[0.08] bg-[#090B0F]">
              <div
                className={`h-full transition-all duration-300 motion-reduce:transition-none ${
                  thresholdMode === "youden" ? "bg-[#38BDF8]" : "bg-[#F87171]"
                }`}
                style={{ width: thresholdMode === "youden" ? "88.5%" : "18%" }}
              />
            </div>
            <p className="font-sans text-[14px] leading-[1.55] text-[#8A909E]">
              {thresholdMode === "youden"
                ? "Switching to Youden's J prevented F1-threshold collapse under the 66.8% base rate, stabilizing a 49-day horizon and 0.885 recall across 5,942 customers."
                : "Under a 66.8% churn base rate, naive F1 thresholding collapses toward trivial predictions. Youden's J balances sensitivity and specificity cleanly."}
            </p>
          </div>
        </div>
      )}

      {/* Mode 02: BG/NBD + Gamma-Gamma Pareto */}
      {activeTab === "pareto" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 border border-white/[0.08] bg-white/[0.08] gap-px">
          <div className="lg:col-span-7 bg-[#060709] p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A909E]">
              <span>REVENUE CONCENTRATION CURVE</span>
              <span className="text-[#E5B869]">BG/NBD + GAMMA-GAMMA</span>
            </div>

            <svg
              viewBox="0 0 560 170"
              className="h-auto w-full"
              role="img"
              aria-label="Pareto chart showing top 16.5 percent of customers driving 68.1 percent of revenue"
            >
              {/* Customer Share Bar */}
              <text
                x="12"
                y="28"
                fill="#8A909E"
                fontSize="10"
                fontFamily="monospace"
              >
                CUSTOMERS (5,942)
              </text>
              <rect
                x="12"
                y="36"
                width="88"
                height="24"
                fill="#E5B869"
              />
              <rect
                x="102"
                y="36"
                width="446"
                height="24"
                fill="rgba(255,255,255,0.08)"
              />
              <text
                x="56"
                y="52"
                textAnchor="middle"
                fill="#060709"
                fontSize="11"
                fontWeight="700"
                fontFamily="monospace"
              >
                16.5%
              </text>
              <text
                x="325"
                y="52"
                textAnchor="middle"
                fill="#8A909E"
                fontSize="11"
                fontFamily="monospace"
              >
                83.5% REMAINING COHORT
              </text>

              {/* Revenue Share Bar */}
              <text
                x="12"
                y="96"
                fill="#8A909E"
                fontSize="10"
                fontFamily="monospace"
              >
                REVENUE CONCENTRATION (1,067,371 LINES)
              </text>
              <rect
                x="12"
                y="104"
                width="365"
                height="28"
                fill="#E5B869"
              />
              <rect
                x="379"
                y="104"
                width="169"
                height="28"
                fill="rgba(56,189,248,0.18)"
              />
              <text
                x="194"
                y="122"
                textAnchor="middle"
                fill="#060709"
                fontSize="12"
                fontWeight="700"
                fontFamily="monospace"
              >
                68.1% TOP-TIER REVENUE
              </text>
              <text
                x="463"
                y="122"
                textAnchor="middle"
                fill="#F4F5F7"
                fontSize="11"
                fontFamily="monospace"
              >
                31.9%
              </text>
            </svg>
          </div>

          <div className="lg:col-span-5 bg-[#090B0F] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#E5B869]">
                PARETO DISCOVERY
              </span>
              <div className="font-mono text-2xl font-medium text-[#E5B869] tabular-nums">
                16.5% -&gt; 68.1%
              </div>
              <p className="font-sans text-[14px] leading-[1.55] text-[#8A909E]">
                Parameterised dbt + DuckDB aggregations paired with PyMC-Marketing
                BG/NBD and Gamma-Gamma modeling proved that the top 16.5% of
                accounts generate 68.1% of revenue.
              </p>
            </div>
            <div className="border-t border-white/[0.06] pt-3 font-mono text-[11px] text-[#8A909E] tabular-nums">
              1,067,371 invoice lines across 5,942 customers
            </div>
          </div>
        </div>
      )}

      {/* Mode 03: Dual Leakage & LLM Verifier */}
      {activeTab === "verifier" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 border border-white/[0.08] bg-white/[0.08] gap-px">
            <button
              type="button"
              onClick={() => setSimulateTamper(false)}
              className={`min-h-[44px] px-4 py-3 text-left font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                !simulateTamper
                  ? "bg-[#090B0F] text-[#38BDF8] border border-[#38BDF8]/50"
                  : "bg-[#060709] text-[#8A909E] hover:bg-[#0C0E13] hover:text-[#F4F5F7]"
              }`}
            >
              [ CLEAN PIPELINE ]
            </button>
            <button
              type="button"
              onClick={() => setSimulateTamper(true)}
              className={`min-h-[44px] px-4 py-3 text-left font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                simulateTamper
                  ? "bg-[#090B0F] text-[#F87171] border border-[#F87171]/50"
                  : "bg-[#060709] text-[#8A909E] hover:bg-[#0C0E13] hover:text-[#F4F5F7]"
              }`}
            >
              [ SIMULATE LEAK / HALLUCINATION ]
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 border border-white/[0.08] bg-white/[0.08] gap-px">
            <div className="bg-[#090B0F] p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A909E]">
                  STAGE 01 // WAREHOUSE GUARD
                </span>
                <span
                  data-verifier-stage="warehouse"
                  className={`border px-2 py-0.5 font-mono text-[10px] ${
                    simulateTamper
                      ? "border-[#F87171]/40 bg-[#F87171]/10 text-[#F87171]"
                      : "border-[#38BDF8]/40 bg-[#38BDF8]/10 text-[#38BDF8]"
                  }`}
                >
                  {simulateTamper ? "LEAK CAUGHT // BLOCKED" : "DBT + PYTEST PASS"}
                </span>
              </div>
              <p className="font-sans text-[14px] leading-[1.55] text-[#8A909E]">
                {simulateTamper
                  ? "Dual leakage guard (dbt singular test + pytest) immediately flags injected future-horizon invoice rows before training completes."
                  : "Dual leakage guard verified by planting and reverting a real temporal leak across dbt singular tests and pytest suites."}
              </p>
            </div>

            <div className="bg-[#090B0F] p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A909E]">
                  STAGE 02 // LLM VERIFIER
                </span>
                <span
                  data-verifier-stage="llm"
                  className={`border px-2 py-0.5 font-mono text-[10px] ${
                    simulateTamper
                      ? "border-[#F87171]/40 bg-[#F87171]/10 text-[#F87171]"
                      : "border-[#38BDF8]/40 bg-[#38BDF8]/10 text-[#38BDF8]"
                  }`}
                >
                  {simulateTamper ? "MISMATCH BLOCKED" : "VERIFIED MATCH"}
                </span>
              </div>
              <p className="font-sans text-[14px] leading-[1.55] text-[#8A909E]">
                {simulateTamper
                  ? "Deterministic verifier detects fabricated summary figures against DuckDB outputs and blocks publication (backed by offline CI stub)."
                  : "Every numeric claim in Groq API executive summaries is verified deterministically against DuckDB warehouse tables, with an offline stub for CI."}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
