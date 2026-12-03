"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Play } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

type BacktestDomain = "taxi" | "grid";

interface DomainCurve {
  id: BacktestDomain;
  label: string;
  deltaLabel: string;
  unit: string;
  baseline: number[];
  model: number[];
}

const DOMAIN_CURVES: Record<BacktestDomain, DomainCurve> = {
  taxi: {
    id: "taxi",
    label: "NYC TAXI (30 ZONES)",
    deltaLabel: "-13.7% MAE",
    unit: "pickups/hr",
    baseline: [38.2, 37.5, 36.8, 36.1, 36.37],
    model: [34.4, 33.1, 32.3, 31.8, 31.38],
  },
  grid: {
    id: "grid",
    label: "EU POWER GRID (10 ZONES)",
    deltaLabel: "-44.3% MAE",
    unit: "MW",
    baseline: [812, 795, 774, 768, 759],
    model: [502, 476, 449, 434, 423],
  },
};

const PYTEST_ASSERTIONS = [
  "test_zero_future_scaler_fit",
  "test_strict_causal_lag_alignment",
  "test_expanding_fold_boundary_isolation",
  "test_exogenous_horizon_shift_guard",
  "test_deterministic_seed_reproducibility",
] as const;

const SWEEP_MS = 1500;
const TOTAL_PYTESTS = 94;

/**
 * Interactive 5-Fold Walk-Forward Convergence Canvas + 94/94 Pytest Leakage-Guard Suite.
 */
export default function ForecastBacktestBench() {
  const benchRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pytestCounterRef = useRef<HTMLSpanElement | null>(null);
  const assertionStatusRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const [domain, setDomain] = useState<BacktestDomain>("taxi");
  const [isRunning, setIsRunning] = useState(false);
  const [hasCompleted, setHasCompleted] = useState(false);
  const [mobileFoldPct, setMobileFoldPct] = useState(0);

  const stateRef = useRef({
    domain: "taxi" as BacktestDomain,
    running: false,
    progress: 0,
    startTime: 0,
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

  const drawCanvas = useCallback((progress: number, activeDomain: BacktestDomain) => {
    const canvas = canvasRef.current;
    if (!canvas || !stateRef.current.isDesktop) return;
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

    const curve = DOMAIN_CURVES[activeDomain];
    const padL = 44;
    const padR = 24;
    const padT = 22;
    const padB = 28;
    const plotW = Math.max(1, w - padL - padR);
    const plotH = Math.max(1, h - padT - padB);

    const minVal = Math.min(...curve.model) * 0.9;
    const maxVal = Math.max(...curve.baseline) * 1.06;

    const xForFold = (idx: number) => padL + (idx / 4) * plotW;
    const yForVal = (val: number) =>
      padT + plotH - ((val - minVal) / Math.max(1, maxVal - minVal)) * plotH;

    // Gridlines + Fold labels
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;
    ctx.font = "500 10px var(--font-geist-mono), monospace";
    ctx.fillStyle = "#8A909E";
    for (let i = 0; i < 5; i++) {
      const fx = xForFold(i);
      ctx.beginPath();
      ctx.moveTo(fx, padT);
      ctx.lineTo(fx, padT + plotH);
      ctx.stroke();
      ctx.fillText(`F0${i + 1}`, fx - 10, h - 8);
    }

    const activeFoldsFloat = Math.max(0, Math.min(4, progress * 4));
    const fullIdx = Math.floor(activeFoldsFloat);
    const frac = activeFoldsFloat - fullIdx;

    const interpPoint = (arr: number[], fFloat: number): [number, number] => {
      const i0 = Math.floor(fFloat);
      const i1 = Math.min(4, i0 + 1);
      const t = fFloat - i0;
      const vx = xForFold(i0) + (xForFold(i1) - xForFold(i0)) * t;
      const vy = yForVal(arr[i0] + (arr[i1] - arr[i0]) * t);
      return [vx, vy];
    };

    if (progress > 0.01) {
      // Shaded improvement delta zone between baseline and model
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= fullIdx; i++) {
        const px = xForFold(i);
        const py = yForVal(curve.baseline[i]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      if (frac > 0 && fullIdx < 4) {
        const [hx, hy] = interpPoint(curve.baseline, activeFoldsFloat);
        ctx.lineTo(hx, hy);
      }
      if (frac > 0 && fullIdx < 4) {
        const [mx, my] = interpPoint(curve.model, activeFoldsFloat);
        ctx.lineTo(mx, my);
      }
      for (let i = fullIdx; i >= 0; i--) {
        ctx.lineTo(xForFold(i), yForVal(curve.model[i]));
      }
      ctx.closePath();
      ctx.fillStyle = "rgba(56,189,248,0.14)";
      ctx.fill();
      ctx.restore();

      // Baseline dashed curve
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = "rgba(138,144,158,0.72)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i <= fullIdx; i++) {
        const px = xForFold(i);
        const py = yForVal(curve.baseline[i]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      if (frac > 0 && fullIdx < 4) {
        const [hx, hy] = interpPoint(curve.baseline, activeFoldsFloat);
        ctx.lineTo(hx, hy);
      }
      ctx.stroke();
      ctx.restore();

      // Forecast Harness Signal Cyan curve
      ctx.save();
      ctx.strokeStyle = "#38BDF8";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= fullIdx; i++) {
        const px = xForFold(i);
        const py = yForVal(curve.model[i]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      const [endX, endY] = interpPoint(curve.model, activeFoldsFloat);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      // Fold nodes
      for (let i = 0; i <= fullIdx; i++) {
        ctx.fillStyle = "#38BDF8";
        ctx.beginPath();
        ctx.arc(xForFold(i), yForVal(curve.model[i]), 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#E5B869";
      ctx.beginPath();
      ctx.arc(endX, endY, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (progress >= 0.96) {
        ctx.font = "700 11px var(--font-geist-mono), monospace";
        ctx.fillStyle = "#E5B869";
        ctx.fillText(curve.deltaLabel, Math.max(padL, xForFold(4) - 74), yForVal(curve.model[4]) - 12);
      }
    }
  }, []);

  const applyProgress = useCallback((p: number) => {
    const passedCount = Math.round(p * TOTAL_PYTESTS);
    if (pytestCounterRef.current) {
      pytestCounterRef.current.textContent = `${String(passedCount).padStart(2, "0")} / ${TOTAL_PYTESTS} PASSED`;
    }

    PYTEST_ASSERTIONS.forEach((_, idx) => {
      const el = assertionStatusRefs.current[idx];
      if (!el) return;
      const threshold = (idx + 1) / (PYTEST_ASSERTIONS.length + 0.25);
      if (p >= threshold) {
        el.textContent = "PASS";
        el.style.color = "#E5B869";
      } else if (p > threshold - 0.18) {
        el.textContent = "RUN";
        el.style.color = "#38BDF8";
      } else {
        el.textContent = "WAIT";
        el.style.color = "#8A909E";
      }
    });

    setMobileFoldPct(Math.round(p * 100));
  }, []);

  const stopRaf = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const runWalkForward = useCallback(
    (targetDomain?: BacktestDomain) => {
      cancelAutoTimer();
      stopRaf();
      const useDomain = targetDomain ?? stateRef.current.domain;
      stateRef.current.domain = useDomain;

      if (stateRef.current.isReduced) {
        stateRef.current.progress = 1;
        applyProgress(1);
        drawCanvas(1, useDomain);
        setIsRunning(false);
        setHasCompleted(true);
        return;
      }

      stateRef.current.running = true;
      stateRef.current.startTime = performance.now();
      stateRef.current.progress = 0;
      setIsRunning(true);
      setHasCompleted(false);

      const step = (now: number) => {
        rafRef.current = null;
        if (!stateRef.current.running) return;
        if (!stateRef.current.isVisible || stateRef.current.isDocHidden) {
          rafRef.current = window.requestAnimationFrame(step);
          return;
        }

        const p = Math.max(0, Math.min(1, (now - stateRef.current.startTime) / SWEEP_MS));
        stateRef.current.progress = p;
        applyProgress(p);
        drawCanvas(p, stateRef.current.domain);

        if (p < 1) {
          rafRef.current = window.requestAnimationFrame(step);
        } else {
          stateRef.current.running = false;
          setIsRunning(false);
          setHasCompleted(true);
        }
      };

      rafRef.current = window.requestAnimationFrame(step);
    },
    [applyProgress, drawCanvas, stopRaf]
  );

  const handleDomainSwitch = (next: BacktestDomain) => {
    setDomain(next);
    stateRef.current.domain = next;
    runWalkForward(next);
  };

  useEffect(() => {
    const bench = benchRef.current;
    if (!bench) return;

    stateRef.current.isDocHidden = document.hidden;

    const io = new IntersectionObserver(
      (entries) => {
        stateRef.current.isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(bench);

    const onVisibility = () => {
      stateRef.current.isDocHidden = document.hidden;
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
        stateRef.current.isDesktop = Boolean(cond.desktop);
        stateRef.current.isReduced = Boolean(cond.reduced);

        if (stateRef.current.isDesktop && !stateRef.current.running) {
          drawCanvas(stateRef.current.progress, stateRef.current.domain);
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
              runWalkForward();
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
      if (stateRef.current.isDesktop && !stateRef.current.running) {
        drawCanvas(stateRef.current.progress, stateRef.current.domain);
      }
    });
    ro.observe(bench);

    return () => {
      cancelAnimationFrame(rafRefresh);
      window.clearTimeout(timerRefresh);
      cancelAutoTimer();
      stopRaf();
      mm.revert();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [cancelAutoTimer, drawCanvas, runWalkForward, stopRaf]);

  const activeCurve = DOMAIN_CURVES[domain];

  return (
    <div ref={benchRef} className="border-b border-white/[0.08] bg-[#060709]">
      {/* Top Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[rgba(12,14,19,0.75)] px-4 py-3.5 sm:px-6">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["taxi", "grid"] as const).map((key) => {
            const item = DOMAIN_CURVES[key];
            const active = domain === key;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleDomainSwitch(key)}
                className={`rounded-[2px] border px-3 py-1.5 font-mono text-[11px] font-semibold tracking-[0.06em] transition-colors ${
                  active
                    ? "border-[#38BDF8]/70 bg-[#38BDF8]/15 text-[#38BDF8]"
                    : "border-white/[0.12] bg-[#060709] text-[#8A909E] hover:text-[#F4F5F7]"
                }`}
              >
                [ {item.label} ]
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => runWalkForward()}
          className="inline-flex items-center gap-2 rounded-[2px] border border-[#E5B869]/60 bg-[#E5B869]/15 px-3.5 py-1.5 font-mono text-[11px] font-semibold tracking-[0.06em] text-[#E5B869] transition-colors hover:bg-[#E5B869] hover:text-[#060709]"
        >
          <Play className="h-3 w-3" />
          <span>[ RUN 5-FOLD WALK-FORWARD ]</span>
        </button>
      </div>

      {/* Two-Panel Walk-Forward Convergence + 94 Pytest Suite */}
      <div className="grid grid-cols-1 divide-y divide-white/[0.08] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {/* Left Panel: Live Walk-Forward Convergence Canvas */}
        <div className="p-4 sm:p-6 lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
            <span className="tracking-[0.12em] text-[#38BDF8]">
              WALK-FORWARD CONVERGENCE // {activeCurve.label}
            </span>
            <span className="text-[#E5B869]">
              {isRunning
                ? "SWEEPING FOLDS 01..05"
                : hasCompleted
                  ? `VERIFIED ${activeCurve.deltaLabel}`
                  : "IDLE"}
            </span>
          </div>

          {/* Desktop 2D Canvas */}
          <div className="border border-white/[0.08] bg-[#060709] p-2">
            <canvas ref={canvasRef} className="hidden h-[196px] w-full md:block" />

            {/* Mobile Fallback SVG */}
            <div className="md:hidden">
              <svg viewBox="0 0 360 140" className="h-36 w-full" fill="none">
                <line x1="24" y1="30" x2="336" y2="30" stroke="rgba(255,255,255,0.06)" />
                <line x1="24" y1="75" x2="336" y2="75" stroke="rgba(255,255,255,0.06)" />
                <path
                  d="M 24 44 L 100 50 L 180 56 L 260 60 L 336 62"
                  stroke="rgba(138,144,158,0.65)"
                  strokeWidth="1.8"
                  strokeDasharray="5 4"
                />
                <path
                  d="M 24 58 L 100 72 L 180 88 L 260 100 L 336 108"
                  stroke="#38BDF8"
                  strokeWidth="2.4"
                  strokeDasharray="360"
                  strokeDashoffset={Math.round(360 * (1 - mobileFoldPct / 100))}
                />
              </svg>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[#8A909E]">
            <span>DASHED: BASELINE ERROR ({activeCurve.unit})</span>
            <span className="text-[#38BDF8]">SOLID: FORECAST HARNESS ({activeCurve.deltaLabel})</span>
          </div>
        </div>

        {/* Right Panel: Live 94/94 Pytest Leakage-Guard Suite */}
        <div className="flex flex-col justify-between p-4 sm:p-6 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
              <span className="font-mono text-[11px] tracking-[0.12em] text-[#E5B869]">
                LEAKAGE-GUARD PYTEST SUITE
              </span>
              <span
                ref={pytestCounterRef}
                className="font-mono text-xs font-bold tabular-nums text-[#F4F5F7]"
              >
                00 / 94 PASSED
              </span>
            </div>

            <div className="mt-3 divide-y divide-white/[0.06] border border-white/[0.08] bg-[rgba(12,14,19,0.9)]">
              {PYTEST_ASSERTIONS.map((name, idx) => (
                <div
                  key={name}
                  className="flex items-center justify-between gap-2 px-3 py-2.5 font-mono text-[11px]"
                >
                  <span className="truncate text-[#F4F5F7]/90">{name}</span>
                  <span
                    ref={(el) => {
                      assertionStatusRefs.current[idx] = el;
                    }}
                    className="shrink-0 font-semibold tabular-nums text-[#8A909E]"
                  >
                    WAIT
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-white/[0.08] pt-3 font-mono text-[10px] text-[#8A909E]">
            <span>PLANTED-LEAK CI GUARD</span>
            <span className="text-[#E5B869]">ENFORCED</span>
          </div>
        </div>
      </div>
    </div>
  );
}
