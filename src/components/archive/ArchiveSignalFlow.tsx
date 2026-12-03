"use client";

interface ArchiveSignalFlowProps {
  accent: "gold" | "cyan";
  domain: string;
  stack: string[];
  deliverable: string;
  index: string;
}

export default function ArchiveSignalFlow({
  accent,
  domain,
  stack,
  deliverable,
  index,
}: ArchiveSignalFlowProps) {
  const isGold = accent === "gold";
  const accentHex = isGold ? "#E5B869" : "#38BDF8";
  const accentTextClass = isGold ? "text-[#E5B869]" : "text-[#38BDF8]";
  const accentBgClass = isGold ? "bg-[#E5B869]" : "bg-[#38BDF8]";
  const accentBorderTopClass = isGold
    ? "border-t-[#E5B869]/70"
    : "border-t-[#38BDF8]/70";

  const visibleStack = stack.slice(0, 4);
  const overflowCount = Math.max(0, stack.length - visibleStack.length);

  return (
    <div
      data-signal-flow="true"
      data-signal-accent={accent}
      className="relative border border-white/[0.08] bg-[#060709]/90 p-4 sm:p-5"
    >
      <style>{`
        @keyframes archive-signal-packet {
          0% { stroke-dashoffset: 48; }
          100% { stroke-dashoffset: 0; }
        }
        .archive-signal-trace {
          animation: archive-signal-packet 2.1s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .archive-signal-trace {
            animation: none;
          }
        }
      `}</style>

      {/* Topology Strip Header */}
      <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-white/[0.06] pb-2.5">
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8A909E] tabular-nums">
          SIGNAL TOPOLOGY // {index}
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A909E]">
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 motion-reduce:animate-none animate-pulse ${accentBgClass}`}
          />
          <span>ACTIVE PATH</span>
        </span>
      </div>

      {/* 3-Node System Flow */}
      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_36px_minmax(0,1.35fr)_36px_minmax(0,1fr)] items-stretch">
        {/* Node 01: Domain / Input */}
        <div className="flex flex-col justify-between gap-1.5 border border-white/[0.08] bg-[#0C0E13] p-3">
          <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-[#8A909E]">
            01 // INPUT DOMAIN
          </span>
          <span className="font-mono text-[11px] leading-[1.4] text-[#F4F5F7]">
            {domain}
          </span>
        </div>

        {/* Connector 1 */}
        <div
          aria-hidden="true"
          className="flex h-5 items-center justify-center md:h-auto"
        >
          <div className="h-full w-px bg-white/[0.12] md:hidden" />
          <svg
            viewBox="0 0 36 16"
            className="hidden h-4 w-9 md:block"
            fill="none"
          >
            <line
              x1="0"
              y1="8"
              x2="36"
              y2="8"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="1"
            />
            <line
              x1="0"
              y1="8"
              x2="36"
              y2="8"
              stroke={accentHex}
              strokeWidth="1.5"
              strokeDasharray="10 38"
              strokeLinecap="square"
              className="archive-signal-trace"
            />
            <path
              d="M16 4.5L20 8L16 11.5"
              stroke={accentHex}
              strokeWidth="1.2"
              strokeOpacity="0.85"
            />
          </svg>
        </div>

        {/* Node 02: Stack Pipeline */}
        <div className="flex flex-col justify-between gap-2 border border-white/[0.08] bg-[#0C0E13] p-3">
          <span className={`font-mono text-[9px] uppercase tracking-[0.18em] ${accentTextClass}`}>
            02 // EXECUTION STACK
          </span>
          <div className="flex flex-wrap gap-1">
            {visibleStack.map((item) => (
              <span
                key={item}
                className="border border-white/[0.08] bg-[#060709] px-1.5 py-0.5 font-mono text-[10px] text-[#F4F5F7]/90"
              >
                {item}
              </span>
            ))}
            {overflowCount > 0 && (
              <span className="border border-white/[0.08] bg-[#060709] px-1.5 py-0.5 font-mono text-[10px] text-[#8A909E] tabular-nums">
                +{overflowCount}
              </span>
            )}
          </div>
        </div>

        {/* Connector 2 */}
        <div
          aria-hidden="true"
          className="flex h-5 items-center justify-center md:h-auto"
        >
          <div className="h-full w-px bg-white/[0.12] md:hidden" />
          <svg
            viewBox="0 0 36 16"
            className="hidden h-4 w-9 md:block"
            fill="none"
          >
            <line
              x1="0"
              y1="8"
              x2="36"
              y2="8"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="1"
            />
            <line
              x1="0"
              y1="8"
              x2="36"
              y2="8"
              stroke={accentHex}
              strokeWidth="1.5"
              strokeDasharray="10 38"
              strokeLinecap="square"
              style={{ animationDelay: "0.7s" }}
              className="archive-signal-trace"
            />
            <path
              d="M16 4.5L20 8L16 11.5"
              stroke={accentHex}
              strokeWidth="1.2"
              strokeOpacity="0.85"
            />
          </svg>
        </div>

        {/* Node 03: Verified Output */}
        <div
          className={`flex flex-col justify-between gap-1.5 border border-white/[0.08] border-t ${accentBorderTopClass} bg-[#0C0E13] p-3`}
        >
          <span className={`font-mono text-[9px] uppercase tracking-[0.18em] ${accentTextClass}`}>
            03 // DELIVERABLE
          </span>
          <span className="font-mono text-[11px] leading-[1.4] text-[#F4F5F7]">
            {deliverable}
          </span>
        </div>
      </div>
    </div>
  );
}
