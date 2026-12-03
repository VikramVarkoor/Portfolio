"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Play } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

export interface SynapseExecutionBenchProps {
  highlightedRegion?: "lut" | "dsp" | null;
}

interface PipelineStageSpec {
  id: string;
  num: string;
  label: string;
  startMs: number;
  endMs: number;
  latencyLabel: string;
  color: string;
}

const TOTAL_MS = 1320;
const TOTAL_CYCLES = 132_000_000;

const PIPELINE_STAGES: PipelineStageSpec[] = [
  {
    id: "stage-1",
    num: "01",
    label: "MRI ROI CROP",
    startMs: 0,
    endMs: 180,
    latencyLabel: "0.18s",
    color: "#38BDF8",
  },
  {
    id: "stage-2",
    num: "02",
    label: "PL 3D GLCM FABRIC",
    startMs: 180,
    endMs: 860,
    latencyLabel: "0.68s",
    color: "#E5B869",
  },
  {
    id: "stage-3",
    num: "03",
    label: "AXI4-STREAM DMA",
    startMs: 860,
    endMs: 1090,
    latencyLabel: "0.23s",
    color: "#E5B869",
  },
  {
    id: "stage-4",
    num: "04",
    label: "ARM PS CASCADE -> AUC 0.903",
    startMs: 1090,
    endMs: 1320,
    latencyLabel: "0.23s",
    color: "#38BDF8",
  },
];

// 20 cols x 12 rows = 240 Artix-7 cells
// CLB/LUT region: cols 0..13 (14 * 12 = 168 cells). 13% = 22 cells.
// DSP48E1 region: cols 14..19 (6 * 12 = 72 cells). 22% = 16 cells.
const DIE_COLS = 20;
const DIE_ROWS = 12;

function getCellKind(row: number, col: number): {
  region: "lut" | "dsp";
  active: boolean;
  order: number;
} {
  if (col < 14) {
    // Contiguous 22-cell LUT cluster inside cols 2..7, rows 2..5 (4*6=24 minus 2 corners)
    const inBox = row >= 2 && row <= 5 && col >= 2 && col <= 7;
    const isCornerCut =
      (row === 2 && col === 7) || (row === 5 && col === 2);
    const active = inBox && !isCornerCut;
    const order = (row - 2) * 6 + (col - 2);
    return { region: "lut", active, order };
  }

  // Contiguous 16-cell DSP48E1 cluster inside cols 15..18, rows 3..6 (4*4=16)
  const active = row >= 3 && row <= 6 && col >= 15 && col <= 18;
  const order = 24 + (row - 3) * 4 + (col - 15);
  return { region: "dsp", active, order };
}

const DIE_CELLS = Array.from({ length: DIE_ROWS * DIE_COLS }, (_, idx) => {
  const row = Math.floor(idx / DIE_COLS);
  const col = idx % DIE_COLS;
  return { idx, row, col, ...getCellKind(row, col) };
});

const ACTIVE_DIE_ORDER_MAX = 40;

function formatCycles(cycles: number): string {
  return Math.round(cycles)
    .toString()
    .padStart(9, "0")
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/**
 * Playable 1.32s Execution Bench + stylized 20x12 Artix-7 Die Floorplan
 * proving 13% LUT and 22% DSP silicon utilization.
 */
export default function SynapseExecutionBench({
  highlightedRegion = null,
}: SynapseExecutionBenchProps) {
  const benchRef = useRef<HTMLDivElement | null>(null);
  const cycleTextRef = useRef<HTMLSpanElement | null>(null);
  const stageBarRefs = useRef<(HTMLDivElement | null)[]>([]);
  const stageStatusRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [isRunning, setIsRunning] = useState(false);
  const [hasCompleted, setHasCompleted] = useState(false);
  const [sweepOrderLimit, setSweepOrderLimit] = useState(-1);
  const [mobileLatency, setMobileLatency] = useState("0.00s");

  const runStateRef = useRef({
    running: false,
    startTime: 0,
    progress: 0,
    isVisible: true,
    isDocHidden: false,
    isDesktop: false,
    isReduced: false,
  });

  const rafRef = useRef<number | null>(null);
  const autoTimerRef = useRef<number | null>(null);

  const cancelAutoTimer = useCallback(() => {
    if (autoTimerRef.current !== null) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
  }, []);

  const drawOscilloscope = useCallback((progress: number, running: boolean, timeSec: number) => {
    const canvas = canvasRef.current;
    if (!canvas || !runStateRef.current.isDesktop) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));

    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#060709";
    ctx.fillRect(0, 0, w, h);

    // Graticule lines
    ctx.strokeStyle = "rgba(255,255,255,0.04)";
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w, h * 0.5);
    ctx.stroke();

    const midY = h * 0.54;
    const headX = running ? progress * w : w;

    // AXI4 Burst / Clock Waveform
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 2) {
      const nx = x / w;
      let y = midY;
      if (running && x <= headX) {
        const distFromHead = (headX - x) / w;
        const envelope = Math.max(0.15, 1 - distFromHead * 2.2);
        const burstZone = nx > 0.12 && nx < 0.86 ? 1.0 : 0.45;
        const wave =
          Math.sin(x * 0.28 - timeSec * 28) * 0.55 +
          Math.sin(x * 0.72 + timeSec * 42) * 0.45;
        y = midY + wave * (h * 0.34) * envelope * burstZone;
      }
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }

    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, "#38BDF8");
    grad.addColorStop(0.2, "#E5B869");
    grad.addColorStop(0.82, "#E5B869");
    grad.addColorStop(1, "#38BDF8");
    ctx.strokeStyle = running ? grad : "rgba(56,189,248,0.42)";
    ctx.stroke();

    if (running) {
      ctx.fillStyle = "#E5B869";
      ctx.beginPath();
      ctx.arc(headX, midY, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }, []);

  const applyProgressToDom = useCallback((p: number) => {
    const elapsedMs = p * TOTAL_MS;
    if (cycleTextRef.current) {
      cycleTextRef.current.textContent = `${formatCycles(p * TOTAL_CYCLES)} / 132,000,000 CYCLES @ 100MHz`;
    }

    PIPELINE_STAGES.forEach((st, idx) => {
      const bar = stageBarRefs.current[idx];
      const status = stageStatusRefs.current[idx];
      const localP = Math.max(
        0,
        Math.min(1, (elapsedMs - st.startMs) / (st.endMs - st.startMs))
      );

      if (bar) {
        bar.style.width = `${(localP * 100).toFixed(1)}%`;
      }
      if (status) {
        if (localP >= 1) {
          status.textContent = "LOCKED";
          status.style.color = st.color;
        } else if (localP > 0) {
          status.textContent = "ACTIVE";
          status.style.color = "#F4F5F7";
        } else {
          status.textContent = "IDLE";
          status.style.color = "#8A909E";
        }
      }
    });

    setMobileLatency(`${(elapsedMs / 1000).toFixed(2)}s`);
    setSweepOrderLimit(Math.floor(p * ACTIVE_DIE_ORDER_MAX));
  }, []);

  const stopSweepRaf = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const triggerInference = useCallback(() => {
    cancelAutoTimer();
    stopSweepRaf();

    if (runStateRef.current.isReduced) {
      applyProgressToDom(1);
      setSweepOrderLimit(ACTIVE_DIE_ORDER_MAX);
      setIsRunning(false);
      setHasCompleted(true);
      drawOscilloscope(1, false, 0);
      return;
    }

    runStateRef.current.running = true;
    runStateRef.current.startTime = performance.now();
    runStateRef.current.progress = 0;
    setIsRunning(true);
    setHasCompleted(false);
    setSweepOrderLimit(0);

    const step = (now: number) => {
      rafRef.current = null;
      if (!runStateRef.current.running) return;
      if (!runStateRef.current.isVisible || runStateRef.current.isDocHidden) {
        rafRef.current = window.requestAnimationFrame(step);
        return;
      }

      const elapsed = now - runStateRef.current.startTime;
      const p = Math.max(0, Math.min(1, elapsed / TOTAL_MS));
      runStateRef.current.progress = p;

      applyProgressToDom(p);
      drawOscilloscope(p, true, now / 1000);

      if (p < 1) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        runStateRef.current.running = false;
        setIsRunning(false);
        setHasCompleted(true);
        setSweepOrderLimit(ACTIVE_DIE_ORDER_MAX);
        drawOscilloscope(1, false, now / 1000);
      }
    };

    rafRef.current = window.requestAnimationFrame(step);
  }, [applyProgressToDom, drawOscilloscope, stopSweepRaf]);

  useEffect(() => {
    const bench = benchRef.current;
    if (!bench) return;

    runStateRef.current.isDocHidden = document.hidden;

    const io = new IntersectionObserver(
      (entries) => {
        runStateRef.current.isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(bench);

    const onVisibility = () => {
      runStateRef.current.isDocHidden = document.hidden;
    };
    document.addEventListener("visibilitychange", onVisibility);

    const mm = gsap.matchMedia();
    mm.add(
      {
        desktop: "(min-width: 768px) and (pointer: fine)",
        mobile: "(max-width: 767px), (pointer: coarse)",
        reduced: "(prefers-reduced-motion: reduce)",
      },
      (context) => {
        const cond = context.conditions ?? {};
        runStateRef.current.isDesktop = Boolean(cond.desktop);
        runStateRef.current.isReduced = Boolean(cond.reduced);

        if (runStateRef.current.isDesktop && !runStateRef.current.running) {
          drawOscilloscope(0, false, 0);
        }

        const st = ScrollTrigger.create({
          trigger: bench,
          start: "top 54%",
          once: true,
          refreshPriority: -1,
          onEnter: () => {
            cancelAutoTimer();
            autoTimerRef.current = window.setTimeout(() => {
              autoTimerRef.current = null;
              triggerInference();
            }, 150);
          },
        });

        return () => {
          cancelAutoTimer();
          st.kill();
        };
      }
    );

    const rafRefresh = requestAnimationFrame(() => ScrollTrigger.refresh());
    const timerRefresh = window.setTimeout(() => ScrollTrigger.refresh(), 220);

    const ro = new ResizeObserver(() => {
      if (runStateRef.current.isDesktop && !runStateRef.current.running) {
        drawOscilloscope(runStateRef.current.progress, false, 0);
      }
    });
    ro.observe(bench);

    return () => {
      cancelAnimationFrame(rafRefresh);
      window.clearTimeout(timerRefresh);
      cancelAutoTimer();
      stopSweepRaf();
      mm.revert();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [drawOscilloscope, stopSweepRaf, triggerInference]);

  return (
    <div
      ref={benchRef}
      className="grid grid-cols-1 divide-y divide-white/[0.08] border-b border-white/[0.08] bg-[#060709] lg:grid-cols-12 lg:divide-x lg:divide-y-0"
    >
      {/* LEFT PANEL: Playable 1.32s Pipeline Execution Simulator */}
      <div className="flex flex-col justify-between p-4 sm:p-6 lg:col-span-7">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
            <div>
              <div className="font-mono text-[10px] tracking-[0.14em] text-[#E5B869]">
                HARDWARE EXECUTION BENCH // ZYNQ-7020
              </div>
              <span
                ref={cycleTextRef}
                className="mt-1 block font-mono text-xs font-semibold tabular-nums text-[#F4F5F7]"
              >
                000,000,000 / 132,000,000 CYCLES @ 100MHz
              </span>
            </div>

            <button
              type="button"
              onClick={triggerInference}
              className="inline-flex items-center gap-2 rounded-[2px] border border-[#E5B869]/60 bg-[#E5B869]/15 px-3.5 py-2 font-mono text-[11px] font-semibold tracking-[0.06em] text-[#E5B869] transition-colors hover:bg-[#E5B869] hover:text-[#060709]"
            >
              <Play className="h-3 w-3" />
              <span>[ TRIGGER 1.32s INFERENCE ]</span>
            </button>
          </div>

          {/* 4 Sequential Pipeline Stages */}
          <div className="mt-4 space-y-3">
            {PIPELINE_STAGES.map((st, idx) => (
              <div
                key={st.id}
                className="border border-white/[0.08] bg-[rgba(12,14,19,0.9)] px-3.5 py-2.5"
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
                  <div className="flex items-center gap-2.5">
                    <span style={{ color: st.color }}>{st.num}</span>
                    <span className="font-semibold text-[#F4F5F7]">{st.label}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[#8A909E]">{st.latencyLabel}</span>
                    <span
                      ref={(el) => {
                        stageStatusRefs.current[idx] = el;
                      }}
                      className="min-w-[6ch] text-right font-semibold text-[#8A909E]"
                    >
                      IDLE
                    </span>
                  </div>
                </div>
                <div className="mt-2 h-[2px] w-full bg-white/[0.08]">
                  <div
                    ref={(el) => {
                      stageBarRefs.current[idx] = el;
                    }}
                    style={{ width: "0%", backgroundColor: st.color }}
                    className="h-full"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Oscilloscope / AXI4 Burst Waveform */}
        <div className="mt-4 border border-white/[0.08] bg-[#060709] p-2.5">
          <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] tabular-nums tracking-[0.1em] text-[#8A909E]">
            <span>AXI4_CH0_BURST // 100MHz CLK</span>
            <span className={isRunning ? "text-[#E5B869]" : "text-[#38BDF8]"}>
              {isRunning ? `RUNNING ${mobileLatency}` : hasCompleted ? "COMPLETE 1.32s" : "READY"}
            </span>
          </div>

          {/* Desktop 2D Canvas */}
          <canvas ref={canvasRef} className="hidden h-[84px] w-full md:block" />

          {/* Mobile CSS/SVG Fallback */}
          <div className="relative flex h-12 items-center overflow-hidden border-t border-white/[0.06] md:hidden">
            <svg viewBox="0 0 320 40" className="h-full w-full" fill="none">
              <line x1="0" y1="20" x2="320" y2="20" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
              <path
                d={
                  isRunning || hasCompleted
                    ? "M0 20 L38 20 L48 6 L58 34 L72 9 L86 31 L108 12 L134 29 L160 8 L188 32 L220 11 L248 27 L276 16 L292 20 L320 20"
                    : "M0 20 L320 20"
                }
                stroke={isRunning || hasCompleted ? "#E5B869" : "rgba(56,189,248,0.45)"}
                strokeWidth="1.5"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* RIGHT PANEL: Stylized Artix-7 Die Floorplan (13% LUT / 22% DSP) */}
      <div className="flex flex-col justify-between p-4 sm:p-6 lg:col-span-5">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
            <div>
              <div className="font-mono text-[10px] tracking-[0.14em] text-[#38BDF8]">
                ARTIX-7 DIE FLOORPLAN // XC7Z020
              </div>
              <div className="font-display mt-1 text-base font-semibold !tracking-[-0.02em] text-[#F4F5F7]">
                Programmable Logic Utilization
              </div>
            </div>
            <span className="font-mono text-[10px] tracking-[0.1em] text-[#8A909E]">
              20x12 FABRIC
            </span>
          </div>

          {/* Region Column Labels */}
          <div
            className="mt-4 mb-1.5 grid gap-[4px] font-mono text-[9px] tracking-[0.1em] text-[#8A909E]"
            style={{ gridTemplateColumns: "14fr 6fr" }}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-1 pr-1">
              <span className={highlightedRegion === "lut" ? "text-[#E5B869]" : ""}>
                CLB / LUT FABRIC
              </span>
              <span className="text-[#E5B869]">13%</span>
            </div>
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-1 pl-1">
              <span className={highlightedRegion === "dsp" ? "text-[#E5B869]" : ""}>
                DSP48E1
              </span>
              <span className="text-[#E5B869]">22%</span>
            </div>
          </div>

          {/* 20 x 12 Die Cell Matrix */}
          <div
            className="grid gap-[2px] border border-white/[0.08] bg-[#060709] p-2"
            style={{ gridTemplateColumns: "repeat(20, minmax(0, 1fr))" }}
          >
            {DIE_CELLS.map((cell) => {
              const isLitBySweep = cell.active && sweepOrderLimit >= cell.order;
              const isRegionHovered =
                cell.active && highlightedRegion === cell.region;
              const isRegionDimmed =
                cell.active &&
                highlightedRegion !== null &&
                highlightedRegion !== cell.region;

              const lit = isLitBySweep || isRegionHovered || hasCompleted;
              const bgClass =
                cell.active && lit
                  ? isRegionHovered
                    ? "bg-[#E5B869] shadow-[0_0_8px_rgba(229,184,105,0.85)]"
                    : isRegionDimmed
                      ? "bg-[#E5B869]/25"
                      : "bg-[#E5B869]/85"
                  : cell.region === "dsp"
                    ? "bg-[#10131C]"
                    : "bg-[#0B0D12]";

              return (
                <div
                  key={cell.idx}
                  className={`aspect-square w-full transition-all duration-150 ${bgClass}`}
                />
              );
            })}
          </div>
        </div>

        {/* Floorplan Readout Footer */}
        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/[0.08] pt-3 font-mono text-[10px] tabular-nums">
          <div>
            <span className="block text-[#8A909E]">CLB / LUT</span>
            <span className="font-semibold text-[#E5B869]">13% (22/168)</span>
          </div>
          <div>
            <span className="block text-[#8A909E]">DSP48E1</span>
            <span className="font-semibold text-[#E5B869]">22% (16/72)</span>
          </div>
          <div className="text-right">
            <span className="block text-[#8A909E]">HEADROOM</span>
            <span className="font-semibold text-[#F4F5F7]">~84% FREE</span>
          </div>
        </div>
      </div>
    </div>
  );
}
