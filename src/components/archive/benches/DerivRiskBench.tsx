"use client";

import { useState } from "react";

type DerivTab = "audit" | "gate";

const RR_PRESETS = [1.0, 1.5, 2.0, 2.5] as const;

export default function DerivRiskBench() {
  const [activeTab, setActiveTab] = useState<DerivTab>("audit");
  const [auditView, setAuditView] = useState<"post" | "pre">("post");

  // Risk gate simulator controls
  const [confidence, setConfidence] = useState<number>(0.62);
  const [rrRatio, setRrRatio] = useState<number>(2.0);
  const [hasOpenPosition, setHasOpenPosition] = useState<boolean>(false);

  const confidenceOk = confidence >= 0.55;
  const rrOk = rrRatio >= 2.0;
  const noPyramidOk = !hasOpenPosition;
  const gatePassed = confidenceOk && rrOk && noPyramidOk;

  const violations: string[] = [];
  if (!confidenceOk) violations.push("CONFIDENCE < 0.55 MINIMUM");
  if (!rrOk) violations.push("REWARD:RISK < 2:1 MANDATE");
  if (!noPyramidOk) violations.push("NO PYRAMIDING (OPEN POSITION)");

  const accuracyPct = auditView === "pre" ? 95.88 : 52.51;
  const baselinePct = 46.59;

  return (
    <div data-proof-bench="deriv" className="space-y-5">
      {/* Bench Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div className="space-y-1">
          <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#38BDF8]">
            INTERACTIVE PROOF BENCH // 06
          </span>
          <h2 className="font-sans text-lg sm:text-xl font-semibold tracking-[-0.02em] text-[#F4F5F7]">
            Leakage Audit &amp; Deterministic Risk-Gate Bench
          </h2>
        </div>

        <span className="border border-[#38BDF8]/30 bg-[#38BDF8]/[0.07] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#38BDF8] tabular-nums">
          61 JEST + 9 CYPRESS
        </span>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Deriv verification modes"
        className="grid grid-cols-1 sm:grid-cols-2 border border-white/[0.08] bg-white/[0.08] gap-px"
      >
        {(
          [
            { id: "audit", label: "01 // BACKTEST LEAKAGE AUDIT" },
            { id: "gate", label: "02 // CODE-LEVEL RISK GATE SIMULATOR" },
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

      {/* Mode 01: Backtest Leakage Audit */}
      {activeTab === "audit" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 border border-white/[0.08] bg-white/[0.08] gap-px">
            <button
              type="button"
              onClick={() => setAuditView("pre")}
              className={`min-h-[44px] px-4 py-3 text-left font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                auditView === "pre"
                  ? "bg-[#090B0F] text-[#F87171] border border-[#F87171]/50"
                  : "bg-[#060709] text-[#8A909E] hover:bg-[#0C0E13] hover:text-[#F4F5F7]"
              }`}
            >
              [ PRE-FIX: LEAKED ]
            </button>
            <button
              type="button"
              onClick={() => setAuditView("post")}
              className={`min-h-[44px] px-4 py-3 text-left font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                auditView === "post"
                  ? "bg-[#090B0F] text-[#38BDF8] border border-[#38BDF8]/50"
                  : "bg-[#060709] text-[#8A909E] hover:bg-[#0C0E13] hover:text-[#F4F5F7]"
              }`}
            >
              [ POST-FIX: VERIFIED ]
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 border border-white/[0.08] bg-white/[0.08] gap-px">
            <div className="lg:col-span-5 bg-[#060709] p-5 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em]">
                <span className="text-[#8A909E]">DIRECTIONAL ACCURACY</span>
                <span
                  className={
                    auditView === "pre" ? "text-[#F87171]" : "text-[#38BDF8]"
                  }
                >
                  {auditView === "pre" ? "TAINTED" : "WILSON CI VERIFIED"}
                </span>
              </div>

              <svg
                viewBox="0 0 240 132"
                className="mx-auto h-auto w-full max-w-[240px]"
                role="img"
                aria-label={`Directional accuracy gauge showing ${accuracyPct}%`}
              >
                {/* Semi-circle track */}
                <path
                  d="M 24 114 A 96 96 0 0 1 216 114"
                  fill="none"
                  stroke="rgba(255,255,255,0.1)"
                  strokeWidth="12"
                  strokeLinecap="butt"
                />
                <path
                  d="M 24 114 A 96 96 0 0 1 216 114"
                  fill="none"
                  stroke={auditView === "pre" ? "#F87171" : "#38BDF8"}
                  strokeWidth="12"
                  strokeLinecap="butt"
                  pathLength={100}
                  strokeDasharray={`${accuracyPct} 100`}
                  className="transition-all duration-300 motion-reduce:transition-none"
                />
                <text
                  x="120"
                  y="92"
                  textAnchor="middle"
                  fill="#F4F5F7"
                  fontSize="26"
                  fontWeight="600"
                  fontFamily="monospace"
                >
                  {accuracyPct.toFixed(2)}%
                </text>
                <text
                  x="120"
                  y="113"
                  textAnchor="middle"
                  fill="#8A909E"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  BASELINE {baselinePct}% (5,000H)
                </text>
              </svg>
            </div>

            <div className="lg:col-span-7 bg-[#090B0F] p-5 flex flex-col justify-between gap-4">
              <div
                className={`border px-3.5 py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] ${
                  auditView === "pre"
                    ? "border-[#F87171]/40 bg-[#F87171]/[0.08] text-[#F87171]"
                    : "border-[#38BDF8]/35 bg-[#38BDF8]/[0.08] text-[#38BDF8]"
                }`}
              >
                {auditView === "pre"
                  ? "FEATURE LEAKAGE DETECTED // REJECTED BEFORE DEPLOY"
                  : "HONEST EDGE CONFIRMED // 52.51% VS. 46.59% BASELINE"}
              </div>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="flex justify-between font-mono text-[11px] tabular-nums">
                    <span className="text-[#F4F5F7]">
                      {auditView === "pre"
                        ? "PRE-FIX BACKTEST (LEAKED)"
                        : "POST-FIX DIRECTIONAL ACC."}
                    </span>
                    <span
                      className={
                        auditView === "pre"
                          ? "text-[#F87171]"
                          : "text-[#38BDF8]"
                      }
                    >
                      {accuracyPct.toFixed(2)}%
                    </span>
                  </div>
                  <div className="h-3 w-full bg-[#060709] border border-white/[0.08]">
                    <div
                      className={`h-full transition-all duration-300 motion-reduce:transition-none ${
                        auditView === "pre" ? "bg-[#F87171]" : "bg-[#38BDF8]"
                      }`}
                      style={{ width: `${accuracyPct}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between font-mono text-[11px] tabular-nums">
                    <span className="text-[#8A909E]">BASELINE (5,000H EUR/USD)</span>
                    <span className="text-[#E5B869]">{baselinePct}%</span>
                  </div>
                  <div className="h-3 w-full bg-[#060709] border border-white/[0.08]">
                    <div
                      className="h-full bg-[#E5B869]/80"
                      style={{ width: `${baselinePct}%` }}
                    />
                  </div>
                </div>
              </div>

              <p className="font-sans text-[14px] leading-[1.55] text-[#8A909E]">
                {auditView === "pre"
                  ? "Initial backtest reported an implausible 95.88% accuracy. Root-cause inspection caught future feature leakage before production deployment."
                  : "Removed the leaky feature and validated an honest 52.51% directional edge vs. the 46.59% baseline across 5,000h of 5-minute EUR/USD candles."}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Mode 02: Code-Level Risk Gate Simulator */}
      {activeTab === "gate" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 border border-white/[0.08] bg-white/[0.08] gap-px">
            {/* Control 1: Confidence Slider */}
            <div className="bg-[#090B0F] p-4 space-y-2.5">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.15em]">
                <label htmlFor="deriv-confidence" className="text-[#8A909E]">
                  MODEL CONFIDENCE
                </label>
                <span
                  className={`tabular-nums ${
                    confidenceOk ? "text-[#38BDF8]" : "text-[#F87171]"
                  }`}
                >
                  {confidence.toFixed(2)} (MIN 0.55)
                </span>
              </div>
              <div className="flex min-h-[44px] items-center">
                <input
                  id="deriv-confidence"
                  type="range"
                  min={0.4}
                  max={0.85}
                  step={0.01}
                  value={confidence}
                  onChange={(e) => setConfidence(parseFloat(e.target.value))}
                  className="min-h-[44px] w-full cursor-pointer accent-[#38BDF8]"
                />
              </div>
              <div className="flex justify-between font-mono text-[10px] text-[#8A909E] tabular-nums">
                <span>0.40</span>
                <span className="text-[#E5B869]">GATE 0.55</span>
                <span>0.85</span>
              </div>
            </div>

            {/* Control 2: Reward:Risk Presets */}
            <div className="bg-[#090B0F] p-4 space-y-2.5">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.15em]">
                <span className="text-[#8A909E]">REWARD : RISK</span>
                <span
                  className={`tabular-nums ${
                    rrOk ? "text-[#E5B869]" : "text-[#F87171]"
                  }`}
                >
                  {rrRatio.toFixed(1)}:1 (MIN 2:1)
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {RR_PRESETS.map((val) => {
                  const selected = rrRatio === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setRrRatio(val)}
                      className={`min-h-[44px] border font-mono text-[11px] tabular-nums transition-colors ${
                        selected
                          ? val >= 2
                            ? "border-[#E5B869] bg-[#E5B869]/15 text-[#E5B869]"
                            : "border-[#F87171] bg-[#F87171]/15 text-[#F87171]"
                          : "border-white/[0.08] bg-[#060709] text-[#8A909E] hover:text-[#F4F5F7]"
                      }`}
                    >
                      {val.toFixed(1)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Control 3: No Pyramiding */}
            <div className="bg-[#090B0F] p-4 space-y-2.5">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.15em]">
                <span className="text-[#8A909E]">OPEN POSITION</span>
                <span
                  className={
                    noPyramidOk ? "text-[#38BDF8]" : "text-[#F87171]"
                  }
                >
                  NO PYRAMIDING
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setHasOpenPosition(false)}
                  className={`min-h-[44px] border font-mono text-[11px] uppercase transition-colors ${
                    !hasOpenPosition
                      ? "border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]"
                      : "border-white/[0.08] bg-[#060709] text-[#8A909E] hover:text-[#F4F5F7]"
                  }`}
                >
                  NONE
                </button>
                <button
                  type="button"
                  onClick={() => setHasOpenPosition(true)}
                  className={`min-h-[44px] border font-mono text-[11px] uppercase transition-colors ${
                    hasOpenPosition
                      ? "border-[#F87171] bg-[#F87171]/15 text-[#F87171]"
                      : "border-white/[0.08] bg-[#060709] text-[#8A909E] hover:text-[#F4F5F7]"
                  }`}
                >
                  OPEN
                </button>
              </div>
            </div>
          </div>

          {/* Live Deterministic Verdict Banner */}
          <div
            data-gate-status={gatePassed ? "pass" : "blocked"}
            className={`flex flex-wrap items-center justify-between gap-3 border px-4 py-3.5 ${
              gatePassed
                ? "border-[#38BDF8]/40 bg-[#38BDF8]/[0.08]"
                : "border-[#F87171]/45 bg-[#F87171]/[0.09]"
            }`}
          >
            <div className="space-y-1">
              <span
                className={`block font-mono text-xs font-semibold uppercase tracking-[0.15em] ${
                  gatePassed ? "text-[#38BDF8]" : "text-[#F87171]"
                }`}
              >
                {gatePassed
                  ? "GATE PASS // ORDER ARMED (AUTO SL/TP)"
                  : `GATE BLOCKED // ${violations.join(" + ")}`}
              </span>
              <span className="block font-sans text-[13px] text-[#8A909E]">
                Enforced at both prompt and code level with automatic SL/TP closure.
              </span>
            </div>

            <span className="border border-white/[0.12] bg-[#060709] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#E5B869]">
              61 JEST/RTL + 9 CYPRESS E2E
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
