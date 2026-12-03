"use client";

import { useState } from "react";

type DatasetScale = "100k" | "1m" | "5m" | "10.5m";
type QueryProfile = "windowed" | "shuffle";

interface EngineBar {
  name: string;
  barWidth: number;
  status: string;
  tone: "winner" | "secondary" | "oom";
}

interface ScaleScenario {
  verdictBadge: string;
  verdictTone: "cyan" | "gold" | "alert";
  takeaway: string;
  engines: EngineBar[];
}

const SCENARIOS: Record<QueryProfile, Record<DatasetScale, ScaleScenario>> = {
  windowed: {
    "100k": {
      verdictBadge: "PANDAS WINS // 7-30X FASTER",
      verdictTone: "gold",
      takeaway:
        "At 100k rows, pandas completes 7-30x faster in-memory while PySpark pays fixed JVM startup and scheduling overhead.",
      engines: [
        {
          name: "pandas (in-memory)",
          barWidth: 92,
          status: "WINNER // 7-30x faster",
          tone: "winner",
        },
        {
          name: "SQLite (indexed)",
          barWidth: 56,
          status: "Low overhead single-node",
          tone: "secondary",
        },
        {
          name: "PySpark / Spark SQL",
          barWidth: 24,
          status: "JVM startup overhead dominates",
          tone: "secondary",
        },
      ],
    },
    "1m": {
      verdictBadge: "CROSSOVER ZONE // ENGINE PARITY CONVERGING",
      verdictTone: "cyan",
      takeaway:
        "At 1M rows, Spark amortizes JVM startup across partitioned Parquet scans while pandas and SQLite approach the crossover boundary.",
      engines: [
        {
          name: "PySpark / Spark SQL",
          barWidth: 74,
          status: "JVM cost amortized",
          tone: "winner",
        },
        {
          name: "pandas (in-memory)",
          barWidth: 68,
          status: "Crossover boundary",
          tone: "secondary",
        },
        {
          name: "SQLite",
          barWidth: 42,
          status: "Window scan scaling slows",
          tone: "secondary",
        },
      ],
    },
    "5m": {
      verdictBadge: "PYSPARK WINS // 8-10X FASTER",
      verdictTone: "cyan",
      takeaway:
        "On 5M windowed aggregation rows, PySpark outpaces pandas by 8-10x over columnar Parquet.",
      engines: [
        {
          name: "PySpark / Spark SQL",
          barWidth: 94,
          status: "WINNER // 8-10x faster @ 5M",
          tone: "winner",
        },
        {
          name: "pandas (in-memory)",
          barWidth: 22,
          status: "Single-thread RAM bottleneck",
          tone: "secondary",
        },
        {
          name: "SQLite",
          barWidth: 16,
          status: "Disk-bound window pass",
          tone: "secondary",
        },
      ],
    },
    "10.5m": {
      verdictBadge: "PYSPARK COMPLETES // PANDAS OOM",
      verdictTone: "alert",
      takeaway:
        "At full 10,512,000 Parquet rows (300 meters), pandas crashes with Out-Of-Memory while PySpark completes windowed aggregations cleanly.",
      engines: [
        {
          name: "PySpark / Spark SQL",
          barWidth: 92,
          status: "COMPLETED CLEANLY // 10.5M PARQUET",
          tone: "winner",
        },
        {
          name: "pandas (in-memory)",
          barWidth: 100,
          status: "OOM [OUT OF MEMORY]",
          tone: "oom",
        },
        {
          name: "SQLite",
          barWidth: 14,
          status: "Impractical window latency",
          tone: "secondary",
        },
      ],
    },
  },
  shuffle: {
    "100k": {
      verdictBadge: "PANDAS WINS // 7-30X FASTER",
      verdictTone: "gold",
      takeaway:
        "Small-scale shuffle intervals favor in-memory pandas by 7-30x over PySpark JVM initialization and shuffle planning.",
      engines: [
        {
          name: "pandas (in-memory)",
          barWidth: 94,
          status: "WINNER // 7-30x faster",
          tone: "winner",
        },
        {
          name: "SQLite",
          barWidth: 52,
          status: "Zero JVM cold-start",
          tone: "secondary",
        },
        {
          name: "PySpark / Spark SQL",
          barWidth: 20,
          status: "JVM + shuffle planning overhead",
          tone: "secondary",
        },
      ],
    },
    "1m": {
      verdictBadge: "PANDAS LEADS // SHUFFLE PENALTY",
      verdictTone: "gold",
      takeaway:
        "For shuffle-heavy interval detection at 1M rows, Spark partition shuffles negate columnar gains and pandas stays ahead.",
      engines: [
        {
          name: "pandas (in-memory)",
          barWidth: 84,
          status: "Faster in-memory sort/scan",
          tone: "winner",
        },
        {
          name: "PySpark / Spark SQL",
          barWidth: 46,
          status: "Shuffle partition overhead",
          tone: "secondary",
        },
        {
          name: "SQLite",
          barWidth: 38,
          status: "Single-node scan",
          tone: "secondary",
        },
      ],
    },
    "5m": {
      verdictBadge: "HONEST FLIP: PANDAS STILL WINS @ 5M",
      verdictTone: "gold",
      takeaway:
        "Honest benchmark finding: on shuffle-heavy interval detection, Spark's shuffle latency keeps pandas faster through 5M rows.",
      engines: [
        {
          name: "pandas (in-memory)",
          barWidth: 82,
          status: "WINNER // Beats Spark shuffle @ 5M",
          tone: "winner",
        },
        {
          name: "PySpark / Spark SQL",
          barWidth: 48,
          status: "Penalized by Spark shuffle I/O",
          tone: "secondary",
        },
        {
          name: "SQLite",
          barWidth: 22,
          status: "Slow multi-pass intervals",
          tone: "secondary",
        },
      ],
    },
    "10.5m": {
      verdictBadge: "PYSPARK COMPLETES // PANDAS OOM",
      verdictTone: "alert",
      takeaway:
        "At full 10,512,000 Parquet scale, pandas runs out of memory while PySpark remains the only viable execution engine.",
      engines: [
        {
          name: "PySpark / Spark SQL",
          barWidth: 86,
          status: "COMPLETED CLEANLY // 10.5M SCALE",
          tone: "winner",
        },
        {
          name: "pandas (in-memory)",
          barWidth: 100,
          status: "OOM [OUT OF MEMORY]",
          tone: "oom",
        },
        {
          name: "SQLite",
          barWidth: 12,
          status: "Exceeded practical latency",
          tone: "secondary",
        },
      ],
    },
  },
};

export default function SmartMeterScaleBench() {
  const [scale, setScale] = useState<DatasetScale>("5m");
  const [profile, setProfile] = useState<QueryProfile>("windowed");

  const scenario = SCENARIOS[profile][scale];

  return (
    <div data-proof-bench="smartmeter" className="space-y-5">
      {/* Bench Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div className="space-y-1">
          <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#38BDF8]">
            INTERACTIVE PROOF BENCH // 11
          </span>
          <h2 className="font-sans text-lg sm:text-xl font-semibold tracking-[-0.02em] text-[#F4F5F7]">
            PySpark vs. pandas Scaling Crossover Bench
          </h2>
        </div>

        <span className="border border-[#38BDF8]/30 bg-[#38BDF8]/[0.07] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#38BDF8] tabular-nums">
          10,512,000 ROWS // 300 METERS
        </span>
      </div>

      {/* Controls: Scale + Query Profile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 border border-white/[0.08] bg-white/[0.08] gap-px">
        <div className="lg:col-span-6 bg-[#090B0F] p-4 space-y-2.5">
          <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A909E]">
            DATASET SCALE (PARTITIONED PARQUET)
          </span>
          <div className="grid grid-cols-4 gap-1.5">
            {(["100k", "1m", "5m", "10.5m"] as const).map((item) => {
              const selected = scale === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setScale(item)}
                  className={`min-h-[44px] border font-mono text-xs uppercase tabular-nums transition-colors ${
                    selected
                      ? item === "10.5m"
                        ? "border-[#E5B869] bg-[#E5B869]/15 text-[#E5B869]"
                        : "border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]"
                      : "border-white/[0.08] bg-[#060709] text-[#8A909E] hover:text-[#F4F5F7]"
                  }`}
                >
                  {item.toUpperCase()}
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6 bg-[#090B0F] p-4 space-y-2.5">
          <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A909E]">
            QUERY PROFILE
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {(
              [
                { id: "windowed", label: "WINDOWED AGGREGATIONS" },
                { id: "shuffle", label: "SHUFFLE-HEAVY INTERVALS" },
              ] as const
            ).map((opt) => {
              const selected = profile === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setProfile(opt.id)}
                  className={`min-h-[44px] border px-3 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors ${
                    selected
                      ? "border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]"
                      : "border-white/[0.08] bg-[#060709] text-[#8A909E] hover:text-[#F4F5F7]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Engine Scaling Comparison */}
      <div className="border border-white/[0.08] bg-[#060709] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A909E]">
            RELATIVE EXECUTION READOUT
          </span>
          <span
            data-smartmeter-verdict="true"
            className={`border px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.14em] tabular-nums ${
              scenario.verdictTone === "alert"
                ? "border-[#F87171]/45 bg-[#F87171]/10 text-[#F87171]"
                : scenario.verdictTone === "gold"
                  ? "border-[#E5B869]/40 bg-[#E5B869]/10 text-[#E5B869]"
                  : "border-[#38BDF8]/40 bg-[#38BDF8]/10 text-[#38BDF8]"
            }`}
          >
            {scenario.verdictBadge}
          </span>
        </div>

        <div className="space-y-3.5">
          {scenario.engines.map((engine) => {
            const barClass =
              engine.tone === "oom"
                ? "bg-[#F87171]/85"
                : engine.tone === "winner"
                  ? "bg-[#38BDF8]"
                  : "bg-white/[0.22]";
            const statusClass =
              engine.tone === "oom"
                ? "text-[#F87171]"
                : engine.tone === "winner"
                  ? "text-[#38BDF8]"
                  : "text-[#8A909E]";

            return (
              <div key={engine.name} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                  <span className="text-[#F4F5F7]">{engine.name}</span>
                  <span className={`tabular-nums ${statusClass}`}>
                    {engine.status}
                  </span>
                </div>
                <div className="h-3 w-full border border-white/[0.08] bg-[#090B0F]">
                  <div
                    className={`h-full transition-all duration-300 motion-reduce:transition-none ${barClass}`}
                    style={{ width: `${engine.barWidth}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="border-t border-white/[0.08] pt-3 font-sans text-[14px] leading-[1.55] text-[#8A909E]">
          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#F4F5F7] mr-2">
            TAKEAWAY //
          </span>
          {scenario.takeaway}
        </div>
      </div>
    </div>
  );
}
