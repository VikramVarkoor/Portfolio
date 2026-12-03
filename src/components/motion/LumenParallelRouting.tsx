"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { RotateCcw } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

interface WorkerLaneDef {
  id: number;
  tag: string;
  cursorTag: string;
  cursorColor: string;
  targetRate: number;
  yFrac: number;
  claim1Tag: string;
  claim1: string;
  claim2Tag: string;
  claim2: string;
  isOutlier?: boolean;
}

const WORKER_LANES: WorkerLaneDef[] = [
  {
    id: 1,
    tag: "LANE 01 // GPT-OSS 120B (GROQ)",
    cursorTag: "GPT-OSS-120B",
    cursorColor: "#38BDF8",
    targetRate: 780,
    yFrac: 0.21,
    claim1Tag: "CONSENSUS HIT",
    claim1: "Raft blocks split-brain via monotonic term epochs.",
    claim2Tag: "CONSENSUS HIT",
    claim2: "Leader leases bound clock-skew read safety.",
  },
  {
    id: 2,
    tag: "LANE 02 // QWEN 3.8 27B (GROQ)",
    cursorTag: "QWEN-3.8-27B",
    cursorColor: "#E2E8F0",
    targetRate: 640,
    yFrac: 0.5,
    claim1Tag: "CONSENSUS HIT",
    claim1: "Monotonic Raft terms guard majority commits.",
    claim2Tag: "CONSENSUS HIT",
    claim2: "Quorum heartbeats bound read-index validity.",
  },
  {
    id: 3,
    tag: "LANE 03 // GEMINI FLASH LITE",
    cursorTag: "GEMINI-LITE",
    cursorColor: "#E5B869",
    targetRate: 710,
    yFrac: 0.79,
    claim1Tag: "CONSENSUS HIT",
    claim1: "Raft term epochs guard majority quorums.",
    claim2Tag: "OUTLIER // LOW OVERLAP",
    claim2: "Byzantine 2-phase locks replace quorum elections.",
    isOutlier: true,
  },
];

const JACCARD_PAIRS = [
  { pair: "G∩Q", score: "0.89", pct: 89 },
  { pair: "Q∩F", score: "0.87", pct: 87 },
  { pair: "G∩F", score: "0.84", pct: 84 },
] as const;

const PROOF_PLATES = [
  {
    tag: "REDIS SINGLEFLIGHT",
    value: "300 -> 15 HERD CALLS",
    sub: "SET NX PX lease coalesces 20x concurrent bursts across replicas",
    accent: "#38BDF8",
  },
  {
    tag: "30MS SSE BATCHING",
    value: "-23% CPU PER REQ",
    sub: "3.89ms to 3.00ms median at 300 req/s; 18ms closed-tab abort",
    accent: "#E5B869",
  },
  {
    tag: "VERIFIED HARDENING",
    value: "553 TESTS · 369K FLOOD",
    sub: "Zero service-role RLS, 45s blue/green drain & Gemini Judge",
    accent: "#38BDF8",
  },
] as const;

const HUD_PHASES = [
  "01 FAN-OUT",
  "02 AGENT ASSEMBLY",
  "03 JACCARD VERDICT",
] as const;

const MOBILE_TABS = ["[ 01 FAN-OUT ]", "[ 02 SWARM ]", "[ 03 CONSENSUS ]"] as const;

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - clamp01(t), 3);
}

function easeInOutCubic(t: number) {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function CursorArrow() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
    >
      <path
        d="M1.2 1.2L12.4 5.9L7.2 7.6L5.5 12.8L1.2 1.2Z"
        fill="#F4F5F7"
        stroke="#060709"
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function LumenParallelRouting({
  className = "",
}: {
  className?: string;
}) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const centralStageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mobileCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  const wireLaneRefs = useRef<Array<HTMLDivElement | null>>([]);
  const wireLaneDimRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const flashLaneRefs = useRef<Array<HTMLDivElement | null>>([]);

  const laneCardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const lanePortRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const rateLabelRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const skel1Refs = useRef<Array<HTMLDivElement | null>>([]);
  const claim1Refs = useRef<Array<HTMLDivElement | null>>([]);
  const skel2Refs = useRef<Array<HTMLDivElement | null>>([]);
  const claim2Refs = useRef<Array<HTMLDivElement | null>>([]);
  const outlierStrikeRef = useRef<HTMLParagraphElement | null>(null);

  const wireVerdictRef = useRef<HTMLDivElement | null>(null);
  const wireVerdictDimRef = useRef<HTMLSpanElement | null>(null);
  const flashVerdictRef = useRef<HTMLDivElement | null>(null);
  const verdictRef = useRef<HTMLDivElement | null>(null);
  const verdictTargetRefs = useRef<Array<HTMLDivElement | null>>([]);
  const jaccardFillRefs = useRef<Array<HTMLDivElement | null>>([]);

  const agentCursorRefs = useRef<Array<HTMLDivElement | null>>([]);
  const judgeCursorRef = useRef<HTMLDivElement | null>(null);

  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const progressProxyRef = useRef<{ p: number }>({ p: 0 });
  const hoveredLaneRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const hasStartedRef = useRef(false);
  const mobileTimersRef = useRef<number[]>([]);

  const [isDesktop, setIsDesktop] = useState(false);
  const [isStandby, setIsStandby] = useState(true);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [matrixPct, setMatrixPct] = useState(0);
  const [hoveredLane, setHoveredLane] = useState<number | null>(null);

  hoveredLaneRef.current = hoveredLane;

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px) and (pointer: fine)", () => {
      setIsDesktop(true);
      return () => setIsDesktop(false);
    });
    return () => mm.revert();
  }, []);

  const replayAssembly = useCallback(() => {
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
    if (!timelineRef.current) return;
    hasStartedRef.current = true;
    setIsStandby(false);
    setPhaseIdx(0);
    setMatrixPct(0);
    timelineRef.current.restart();
  }, []);

  const runMobileSequence = useCallback(() => {
    mobileTimersRef.current.forEach((id) => window.clearTimeout(id));
    mobileTimersRef.current = [];
    setPhaseIdx(0);
    mobileTimersRef.current.push(window.setTimeout(() => setPhaseIdx(1), 850));
    mobileTimersRef.current.push(window.setTimeout(() => setPhaseIdx(2), 1850));
  }, []);

  useEffect(() => {
    return () => {
      mobileTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  // Desktop Autonomous ~6.0s GSAP Timeline + 60fps Unified Canvas
  useEffect(() => {
    if (!isDesktop) return;
    const outer = outerRef.current;
    const stage = centralStageRef.current;
    const canvas = canvasRef.current;
    if (!outer || !stage || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let sw = stage.clientWidth;
    let sh = stage.clientHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      sw = stage.clientWidth;
      sh = stage.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(sw * dpr));
      canvas.height = Math.max(1, Math.floor(sh * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(stage);

    let isVisible = true;
    let prevPhase = -1;
    let prevMatrix = -1;
    let launchScheduled = false;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    progressProxyRef.current.p = reduced ? 1 : 0;
    if (reduced) {
      hasStartedRef.current = true;
      setIsStandby(false);
      setPhaseIdx(2);
      setMatrixPct(87);
    } else {
      hasStartedRef.current = false;
      setIsStandby(true);
    }

    const tl = gsap.timeline({ paused: true });
    if (!reduced) {
      tl.fromTo(
        progressProxyRef.current,
        { p: 0 },
        {
          p: 1,
          duration: 6.0,
          ease: "none",
          onUpdate: () => {
            const raw = progressProxyRef.current.p;
            const phase = raw < 0.3 ? 0 : raw < 0.65 ? 1 : 2;
            if (phase !== prevPhase) {
              prevPhase = phase;
              setPhaseIdx(phase);
            }
            const mPct =
              raw < 0.65
                ? Math.round(clamp01((raw - 0.3) / 0.35) * 58)
                : Math.round(lerp(58, 87, easeOutCubic(clamp01((raw - 0.65) / 0.25))));
            if (mPct !== prevMatrix) {
              prevMatrix = mPct;
              setMatrixPct(mPct);
            }
          },
        }
      );
    }
    timelineRef.current = tl;

    const triggerLaunch = (self: ScrollTrigger) => {
      if (hasStartedRef.current || launchScheduled || reduced) return;
      if (window.scrollY <= 40) return;
      launchScheduled = true;
      self.kill();
      settleTimerRef.current = window.setTimeout(() => {
        settleTimerRef.current = null;
        if (!hasStartedRef.current) {
          hasStartedRef.current = true;
          setIsStandby(false);
          tl.restart();
        }
      }, 60);
    };

    const st = ScrollTrigger.create({
      trigger: stage,
      start: "center 76%",
      end: "bottom top",
      onEnter: triggerLaunch,
      onUpdate: (self) => {
        if (self.isActive) {
          triggerLaunch(self);
        }
      },
    });

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (hasStartedRef.current && !reduced) {
          if (!isVisible || document.hidden) {
            tl.pause();
          } else if (tl.progress() < 1) {
            tl.resume();
          }
        }
      },
      { threshold: 0.02 }
    );
    io.observe(outer);

    const onVisibilityChange = () => {
      if (!hasStartedRef.current || reduced) return;
      if (document.hidden || !isVisible) {
        tl.pause();
      } else if (tl.progress() < 1) {
        tl.resume();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    let time = 0;
    let rafId = 0;

    const render = () => {
      if (!document.hidden && isVisible && sw > 0 && sh > 0) {
        time += 0.016;
        const p = progressProxyRef.current.p;

        if (progressBarRef.current) {
          progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
        }

        const routerX = Math.max(44, sw * 0.045);
        const routerY = sh * 0.5;
        const laneLeft = Math.max(122, sw * 0.115);
        const laneW = Math.min(416, sw * 0.36);
        const laneH = 112;

        const verdictW = Math.min(416, sw * 0.36);
        const verdictH = 372;
        const verdictRight = sw - Math.max(28, sw * 0.032);
        const verdictLeft = verdictRight - verdictW;
        const verdictTop = sh * 0.5 - verdictH * 0.5 - 10;

        ctx.clearRect(0, 0, sw, sh);

        // Engineering CAD Hairline Grid
        ctx.strokeStyle = "rgba(255, 255, 255, 0.03)";
        ctx.lineWidth = 1;
        const step = 44;
        ctx.beginPath();
        for (let gx = (sw % step) * 0.5; gx < sw; gx += step) {
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, sh);
        }
        for (let gy = (sh % step) * 0.5; gy < sh; gy += step) {
          ctx.moveTo(0, gy);
          ctx.lineTo(sw, gy);
        }
        ctx.stroke();

        // Left SSE ROUTER Node + Cyan Pulse Ring
        const pulseR = 11 + ((time * 28) % 24);
        ctx.beginPath();
        ctx.arc(routerX, routerY, pulseR, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(56, 189, 248, ${(0.42 * (1 - (pulseR - 11) / 24)).toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.fillStyle = "rgba(12, 14, 19, 0.95)";
        ctx.strokeStyle = "rgba(56, 189, 248, 0.85)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(routerX, routerY, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = '600 9px "Geist Mono", ui-monospace, monospace';
        ctx.fillStyle = "#38BDF8";
        ctx.fillText("REDIS + SSE", routerX - 31, routerY + 25);

        // Router -> 3 Worker Lanes Cyan SSE Splines + Racing Packets
        const splineReveal = clamp01((p - 0.14) / 0.14);
        if (splineReveal > 0.01) {
          WORKER_LANES.forEach((lane, lIdx) => {
            const ly = sh * lane.yFrac;
            const c1x = lerp(routerX + 12, laneLeft, 0.45);
            const c2x = lerp(routerX + 12, laneLeft, 0.58);
            const isDim = hoveredLaneRef.current !== null && hoveredLaneRef.current !== lane.id;

            ctx.save();
            ctx.globalAlpha = splineReveal * (isDim ? 0.25 : 0.85);
            ctx.beginPath();
            ctx.moveTo(routerX + 12, routerY);
            ctx.bezierCurveTo(c1x, routerY, c2x, ly, laneLeft, ly);
            ctx.strokeStyle = "rgba(56, 189, 248, 0.48)";
            ctx.lineWidth = 1.3;
            ctx.stroke();

            for (let k = 0; k < 2; k++) {
              const ptT = (time * (0.68 + lIdx * 0.09) + k * 0.5) % 1;
              const inv = 1 - ptT;
              const px =
                inv * inv * inv * (routerX + 12) +
                3 * inv * inv * ptT * c1x +
                3 * inv * ptT * ptT * c2x +
                ptT * ptT * ptT * laneLeft;
              const py =
                inv * inv * inv * routerY +
                3 * inv * inv * ptT * routerY +
                3 * inv * ptT * ptT * ly +
                ptT * ptT * ptT * ly;
              ctx.beginPath();
              ctx.arc(px, py, 2.2, 0, Math.PI * 2);
              ctx.fillStyle = k === 0 ? "#38BDF8" : "#F4F5F7";
              ctx.fill();
            }
            ctx.restore();
          });
        }

        // BEAT 1 (0.00..0.30): Wireframe Draw + BEAT 2 (0.30..0.65): Claims + Clean Exit
        for (let i = 0; i < WORKER_LANES.length; i++) {
          const lane = WORKER_LANES[i];
          const laneTop = sh * lane.yFrac - laneH * 0.5;
          const wireEl = wireLaneRefs.current[i];
          const dimEl = wireLaneDimRefs.current[i];
          const flashEl = flashLaneRefs.current[i];
          const cardEl = laneCardRefs.current[i];
          const cursorEl = agentCursorRefs.current[i];
          const skel1 = skel1Refs.current[i];
          const claim1 = claim1Refs.current[i];
          const skel2 = skel2Refs.current[i];
          const claim2 = claim2Refs.current[i];
          const rateEl = rateLabelRefs.current[i];

          const tDart = clamp01((p - i * 0.015) / 0.06);
          const tStretch = easeInOutCubic(clamp01((p - (0.06 + i * 0.02)) / 0.16));
          const tSnap = clamp01((p - (0.22 + i * 0.015)) / 0.07);

          const curW = Math.max(0, laneW * tStretch);
          const curH = Math.max(0, laneH * tStretch);

          if (wireEl) {
            if (p < 0.05 || tSnap >= 0.99) {
              wireEl.style.opacity = "0";
            } else {
              wireEl.style.left = `${laneLeft.toFixed(1)}px`;
              wireEl.style.top = `${laneTop.toFixed(1)}px`;
              wireEl.style.width = `${curW.toFixed(1)}px`;
              wireEl.style.height = `${curH.toFixed(1)}px`;
              wireEl.style.opacity = (tSnap > 0.15 ? 1 - tSnap : 1).toFixed(3);
              if (dimEl) {
                dimEl.textContent = `${Math.round(curW)} × ${Math.round(curH)}px`;
              }
            }
          }

          if (flashEl) {
            const flashPulse =
              tSnap > 0.02 && tSnap < 0.98 ? Math.sin(tSnap * Math.PI) * 0.85 : 0;
            flashEl.style.opacity = flashPulse.toFixed(3);
          }

          if (cardEl) {
            const isDim = hoveredLaneRef.current !== null && hoveredLaneRef.current !== lane.id;
            const snapScale = tSnap > 0.01 ? lerp(0.96, 1, easeOutCubic(tSnap)) : 0.96;
            const recoilY =
              tSnap > 0.5 && tSnap < 1 ? Math.sin(((tSnap - 0.5) / 0.5) * Math.PI) * -3 : 0;
            cardEl.style.left = `${laneLeft.toFixed(1)}px`;
            cardEl.style.top = `${laneTop.toFixed(1)}px`;
            cardEl.style.width = `${laneW.toFixed(1)}px`;
            cardEl.style.height = `${laneH.toFixed(1)}px`;
            cardEl.style.opacity = (tSnap * (isDim ? 0.28 : 1)).toFixed(3);
            cardEl.style.transform = `translate3d(0, ${recoilY.toFixed(1)}px, 0) scale(${snapScale.toFixed(
              3
            )})`;
            cardEl.style.pointerEvents = tSnap > 0.7 ? "auto" : "none";
          }

          const row1Sweep = clamp01((p - (0.31 + i * 0.015)) / 0.11);
          const row2Sweep = clamp01((p - (0.43 + i * 0.015)) / 0.11);

          if (skel1 && claim1) {
            const snap1 = easeOutCubic(clamp01((row1Sweep - 0.55) / 0.45));
            skel1.style.opacity = (1 - snap1).toFixed(3);
            claim1.style.opacity = snap1.toFixed(3);
            claim1.style.transform = `translate3d(${((1 - snap1) * 10).toFixed(1)}px, 0, 0)`;
          }

          if (skel2 && claim2) {
            const snap2 = easeOutCubic(clamp01((row2Sweep - 0.55) / 0.45));
            skel2.style.opacity = (1 - snap2).toFixed(3);
            claim2.style.opacity = snap2.toFixed(3);
            claim2.style.transform = `translate3d(${((1 - snap2) * 10).toFixed(1)}px, 0, 0)`;
          }

          if (rateEl) {
            const rateT = easeOutCubic(clamp01((p - 0.32) / 0.24));
            const val = Math.round(lane.targetRate * rateT);
            rateEl.textContent = val > 0 ? `${val} t/s SSE` : "000 t/s SSE";
          }

          // Autonomous Lane Cursor: Router -> Box Stretch -> Claim Sweep -> Clean Exit
          if (cursorEl) {
            let cx = routerX;
            let cy = routerY;
            let cOpacity = 1;
            let cScale = 1;

            if (p < 0.06 + i * 0.015) {
              const k = easeOutCubic(tDart);
              cx = lerp(routerX, laneLeft, k);
              cy = lerp(routerY, laneTop, k);
              cOpacity = clamp01(tDart * 3);
            } else if (p < 0.25 + i * 0.02) {
              cx = laneLeft + curW;
              cy = laneTop + curH;
            } else if (p < 0.43 + i * 0.015) {
              const k = easeInOutCubic(row1Sweep);
              cx = lerp(laneLeft + 24, laneLeft + laneW - 14, k);
              cy = laneTop + 50;
              if (row1Sweep > 0.78) cScale = 0.88;
            } else if (p < 0.56 + i * 0.015) {
              const k = easeInOutCubic(row2Sweep);
              cx = lerp(laneLeft + 24, laneLeft + laneW - 14, k);
              cy = laneTop + 86;
              if (row2Sweep > 0.78) cScale = 0.88;
            } else {
              // Exit clear past outer right border & fade smoothly to 0
              const exitK = easeOutCubic(clamp01((p - (0.56 + i * 0.015)) / 0.07));
              cx = lerp(laneLeft + laneW - 14, laneLeft + laneW + 24, exitK);
              cy = laneTop + laneH * 0.5;
              cOpacity = 1 - exitK;
              cScale = lerp(1, 0.85, exitK);
            }

            cursorEl.style.opacity = clamp01(cOpacity).toFixed(3);
            cursorEl.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(
              1
            )}px, 0) scale(${cScale.toFixed(3)})`;
          }
        }

        // Amber Outlier Rejection strike in Beat 3
        if (outlierStrikeRef.current) {
          const strikeT = clamp01((p - 0.82) / 0.1);
          outlierStrikeRef.current.style.opacity = lerp(1, 0.28, strikeT).toFixed(3);
        }

        // BEAT 3 (0.65..1.00): Gold Jaccard Verdict Box Stretch -> Lock -> Outer Corner Rest
        const tJudgeEnter = easeOutCubic(clamp01((p - 0.65) / 0.04));
        const tVerdictStretch = easeInOutCubic(clamp01((p - 0.69) / 0.11));
        const tVerdictSnap = clamp01((p - 0.8) / 0.07);
        const curVW = verdictW * tVerdictStretch;
        const curVH = verdictH * tVerdictStretch;

        if (wireVerdictRef.current) {
          if (p < 0.68 || tVerdictSnap >= 0.99) {
            wireVerdictRef.current.style.opacity = "0";
          } else {
            wireVerdictRef.current.style.left = `${verdictLeft.toFixed(1)}px`;
            wireVerdictRef.current.style.top = `${verdictTop.toFixed(1)}px`;
            wireVerdictRef.current.style.width = `${curVW.toFixed(1)}px`;
            wireVerdictRef.current.style.height = `${curVH.toFixed(1)}px`;
            wireVerdictRef.current.style.opacity = (tVerdictSnap > 0.1 ? 1 - tVerdictSnap : 1).toFixed(3);
            if (wireVerdictDimRef.current) {
              wireVerdictDimRef.current.textContent = `${Math.round(curVW)} × ${Math.round(
                curVH
              )}px`;
            }
          }
        }

        if (flashVerdictRef.current) {
          const vFlash =
            tVerdictSnap > 0.02 && tVerdictSnap < 0.98 ? Math.sin(tVerdictSnap * Math.PI) * 0.85 : 0;
          flashVerdictRef.current.style.opacity = vFlash.toFixed(3);
        }

        if (verdictRef.current) {
          const vScale = tVerdictSnap > 0.01 ? lerp(0.96, 1, easeOutCubic(tVerdictSnap)) : 0.96;
          verdictRef.current.style.left = `${verdictLeft.toFixed(1)}px`;
          verdictRef.current.style.top = `${verdictTop.toFixed(1)}px`;
          verdictRef.current.style.width = `${verdictW.toFixed(1)}px`;
          verdictRef.current.style.height = `${verdictH.toFixed(1)}px`;
          verdictRef.current.style.opacity = easeOutCubic(tVerdictSnap).toFixed(3);
          verdictRef.current.style.transform = `scale(${vScale.toFixed(3)})`;
          verdictRef.current.style.pointerEvents = tVerdictSnap > 0.7 ? "auto" : "none";
        }

        JACCARD_PAIRS.forEach((pair, jIdx) => {
          const fillEl = jaccardFillRefs.current[jIdx];
          if (!fillEl) return;
          const jt = easeOutCubic(clamp01((p - (0.82 + jIdx * 0.025)) / 0.06));
          fillEl.style.width = `${(pair.pct * jt).toFixed(1)}%`;
        });

        if (judgeCursorRef.current) {
          let jx = verdictRight + 24;
          let jy = verdictTop - 18;
          let jOp = 0;

          if (p < 0.65) {
            jOp = 0;
          } else if (p < 0.69) {
            jx = lerp(verdictRight + 24, verdictLeft, tJudgeEnter);
            jy = lerp(verdictTop - 18, verdictTop, tJudgeEnter);
            jOp = tJudgeEnter;
          } else if (p < 0.81) {
            jx = verdictLeft + curVW;
            jy = verdictTop + curVH;
            jOp = 1;
          } else {
            // Park cleanly in empty outer margin STRICTLY below verdict bottom border
            const settleT = easeOutCubic(clamp01((p - 0.81) / 0.1));
            jx = lerp(verdictRight, verdictRight - 144, settleT);
            jy = lerp(verdictTop + verdictH, verdictTop + verdictH + 14, settleT);
            jOp = 1;
          }

          judgeCursorRef.current.style.opacity = jOp.toFixed(3);
          judgeCursorRef.current.style.transform = `translate3d(${jx.toFixed(1)}px, ${jy.toFixed(
            1
          )}px, 0)`;
        }

        // Beat 3 Gold Convergence Splines
        const tSpline = easeOutCubic(clamp01((p - 0.77) / 0.12));
        if (tSpline > 0.02) {
          const sr = stage.getBoundingClientRect();
          for (let i = 0; i < WORKER_LANES.length; i++) {
            const portEl = lanePortRefs.current[i];
            const targetEl = verdictTargetRefs.current[i];
            if (!portEl || !targetEl) continue;

            const pr = portEl.getBoundingClientRect();
            const tr = targetEl.getBoundingClientRect();
            if (pr.width === 0 || tr.width === 0) continue;

            const sx = pr.left + pr.width * 0.5 - sr.left;
            const sy = pr.top + pr.height * 0.5 - sr.top;
            const ex = tr.left - sr.left - 4;
            const ey = tr.top + tr.height * 0.5 - sr.top;
            const c1x = lerp(sx, ex, 0.45);
            const c2x = lerp(sx, ex, 0.6);

            const isSelected =
              hoveredLaneRef.current === null || hoveredLaneRef.current === WORKER_LANES[i].id;
            const alpha = tSpline * (isSelected ? 0.92 : 0.2);

            ctx.save();
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.bezierCurveTo(c1x, sy, c2x, ey, ex, ey);
            ctx.strokeStyle = `rgba(229, 184, 105, ${(alpha * 0.24).toFixed(3)})`;
            ctx.lineWidth = hoveredLaneRef.current === WORKER_LANES[i].id ? 6 : 3.5;
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.bezierCurveTo(c1x, sy, c2x, ey, ex, ey);
            ctx.strokeStyle = `rgba(229, 184, 105, ${alpha.toFixed(3)})`;
            ctx.lineWidth = hoveredLaneRef.current === WORKER_LANES[i].id ? 2 : 1.4;
            ctx.setLineDash([6, 4]);
            ctx.lineDashOffset = -time * 26;
            ctx.stroke();

            if (isSelected && tSpline > 0.3) {
              const t = (time * 0.85 + i * 0.31) % 1;
              const inv = 1 - t;
              const px =
                inv * inv * inv * sx +
                3 * inv * inv * t * c1x +
                3 * inv * t * t * c2x +
                t * t * t * ex;
              const py =
                inv * inv * inv * sy +
                3 * inv * inv * t * sy +
                3 * inv * t * t * ey +
                t * t * t * ey;
              ctx.beginPath();
              ctx.arc(px, py, 3, 0, Math.PI * 2);
              ctx.fillStyle = "#F4F5F7";
              ctx.fill();
            }

            ctx.beginPath();
            ctx.arc(sx, sy, 3, 0, Math.PI * 2);
            ctx.fillStyle = "#38BDF8";
            ctx.fill();

            ctx.beginPath();
            ctx.arc(ex, ey, 3, 0, Math.PI * 2);
            ctx.fillStyle = "#E5B869";
            ctx.fill();
            ctx.restore();
          }
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
      st.kill();
      tl.kill();
      timelineRef.current = null;
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [isDesktop]);

  // Mobile (<768px) lightweight 30fps preview canvas
  useEffect(() => {
    if (isDesktop) return;
    const canvas = mobileCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    const width = canvas.clientWidth || 350;
    const height = 150;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let time = 0;
    let lastTick = 0;
    let rafId = 0;
    let isVisible = true;

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(canvas);

    const draw = (now: number) => {
      if (now - lastTick >= 33 && !document.hidden && isVisible) {
        lastTick = now;
        time += 0.032;
        ctx.clearRect(0, 0, width, height);

        const sx = 24;
        const sy = height * 0.5;
        const ex = width - 28;

        [0.24, 0.5, 0.76].forEach((yf, idx) => {
          const ly = height * yf;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(width * 0.3, ly);
          ctx.lineTo(ex, phaseIdx === 2 ? sy : ly);
          ctx.strokeStyle = phaseIdx === 2 ? "rgba(229,184,105,0.65)" : "rgba(56,189,248,0.45)";
          ctx.lineWidth = 1.2;
          ctx.stroke();

          const pt = (time * 0.5 + idx * 0.28) % 1;
          const px = sx + (ex - sx) * pt;
          const py =
            pt < 0.3
              ? lerp(sy, ly, pt / 0.3)
              : phaseIdx === 2
              ? lerp(ly, sy, (pt - 0.3) / 0.7)
              : ly;
          ctx.beginPath();
          ctx.arc(px, py, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = phaseIdx === 2 ? "#E5B869" : "#38BDF8";
          ctx.fill();
        });
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
    };
  }, [isDesktop, phaseIdx]);

  return (
    <div className={className}>
      {isDesktop ? (
        <div className="px-2 sm:px-6">
          <div
            ref={outerRef}
            className="mx-auto flex min-h-[620px] max-w-6xl flex-col justify-between border-x border-white/[0.08] bg-[#060709]"
          >
            {/* Section 02 Header Matching Sections 03 & 04 */}
            <div className="border-b border-white/[0.08] px-4 pt-16 pb-8 sm:px-8 lg:pt-20">
              <div className="font-mono text-xs tracking-[0.14em] text-[#38BDF8]">
                02 // SYSTEM ARCHITECTURE
              </div>
              <h2 className="font-display mt-1.5 text-2xl font-bold !tracking-[-0.04em] text-[#F4F5F7] sm:text-3xl">
                Parallel Multi-LLM Orchestration
              </h2>
            </div>

            {/* Top Autonomous HUD Strip */}
            <div className="relative z-30 border-b border-white/[0.08] bg-[#060709]/95 px-6 py-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.09em] whitespace-nowrap">
                  {HUD_PHASES.map((label, idx) => {
                    const active = phaseIdx === idx;
                    return (
                      <span
                        key={label}
                        className={`border px-2 py-0.5 whitespace-nowrap transition-colors duration-200 ${
                          active
                            ? idx === 2
                              ? "border-[#E5B869]/75 bg-[#E5B869]/15 text-[#E5B869]"
                              : "border-[#38BDF8]/75 bg-[#38BDF8]/15 text-[#38BDF8]"
                            : "border-white/[0.08] bg-[#0C0E13]/70 text-[#8A909E]"
                        }`}
                      >
                        {label}
                      </span>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2.5 font-mono text-[10px] tabular-nums tracking-[0.06em] whitespace-nowrap">
                  <span className="border border-[#38BDF8]/35 bg-[#0C0E13] px-2.5 py-1 text-[#38BDF8]">
                    LANES: 03
                  </span>
                  <span className="border border-[#E5B869]/35 bg-[#0C0E13] px-2.5 py-1 text-[#E5B869]">
                    AGREEMENT: {matrixPct}%
                  </span>
                  <button
                    type="button"
                    onClick={replayAssembly}
                    className="inline-flex items-center gap-1.5 border border-[#E5B869]/60 bg-[#0C0E13] px-2.5 py-1 text-[#E5B869] transition-colors hover:border-[#E5B869] hover:text-[#F4F5F7]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>[ ↻ REPLAY ASSEMBLY ]</span>
                  </button>
                </div>
              </div>

              <div className="absolute right-0 bottom-0 left-0 h-[2px] bg-white/[0.04]">
                <div
                  ref={progressBarRef}
                  className="h-full origin-left bg-gradient-to-r from-[#38BDF8] via-[#38BDF8] to-[#E5B869]"
                  style={{ transform: "scaleX(0)" }}
                />
              </div>
            </div>

            {/* Central Single-Viewport Stage (~510px tall, fits 1280x800 cleanly) */}
            <div ref={centralStageRef} className="relative h-[510px] w-full overflow-hidden">
              <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

              {isStandby && (
                <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                  <div className="border border-white/[0.12] bg-[#0C0E13]/90 px-4 py-2 font-mono text-[11px] tracking-[0.16em] text-[#8A909E] backdrop-blur-sm">
                    <span className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-[#38BDF8] shadow-[0_0_8px_#38BDF8]" />
                    <span>STANDBY // SCROLL TO DISPATCH</span>
                  </div>
                </div>
              )}

              {/* Beat 1 Dashed CAD Wireframes */}
              {WORKER_LANES.map((lane, idx) => (
                <div
                  key={`wire-lane-${lane.id}`}
                  ref={(el) => {
                    wireLaneRefs.current[idx] = el;
                  }}
                  style={{ opacity: 0, border: "1px dashed #38BDF8" }}
                  className="pointer-events-none absolute z-10 overflow-visible"
                >
                  <div
                    ref={(el) => {
                      flashLaneRefs.current[idx] = el;
                    }}
                    className="absolute inset-0 bg-[#38BDF8]/20 opacity-0"
                  />
                  <span className="absolute -top-0.5 -left-0.5 h-1.5 w-1.5 border border-[#060709] bg-[#F4F5F7]" />
                  <span className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 border border-[#060709] bg-[#F4F5F7]" />
                  <span className="absolute -bottom-0.5 -left-0.5 h-1.5 w-1.5 border border-[#060709] bg-[#F4F5F7]" />
                  <span className="absolute -right-0.5 -bottom-0.5 h-1.5 w-1.5 border border-[#060709] bg-[#F4F5F7]" />
                  <span
                    ref={(el) => {
                      wireLaneDimRefs.current[idx] = el;
                    }}
                    className="absolute right-2 bottom-1.5 font-mono text-[9px] tabular-nums text-[#38BDF8]"
                  />
                </div>
              ))}

              {/* Beat 2 Worker Lanes */}
              {WORKER_LANES.map((lane, idx) => {
                const isHovered = hoveredLane === lane.id;
                return (
                  <div
                    key={lane.id}
                    ref={(el) => {
                      laneCardRefs.current[idx] = el;
                    }}
                    onMouseEnter={() => setHoveredLane(lane.id)}
                    onMouseLeave={() => setHoveredLane(null)}
                    style={{ opacity: 0 }}
                    className={`absolute z-20 cursor-pointer border bg-[#0C0E13]/90 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-md transition-colors duration-200 ${
                      isHovered
                        ? "border-[#E5B869] shadow-[0_0_24px_rgba(229,184,105,0.2)]"
                        : "border-white/[0.12] hover:border-[#38BDF8]/70"
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between font-mono text-[10px] tracking-[0.1em]">
                      <span className="text-[#38BDF8]">{lane.tag}</span>
                      <div className="flex items-center gap-2">
                        <span
                          ref={(el) => {
                            rateLabelRefs.current[idx] = el;
                          }}
                          className="tabular-nums text-[#8A909E]"
                        >
                          000 t/s SSE
                        </span>
                        <span
                          ref={(el) => {
                            lanePortRefs.current[idx] = el;
                          }}
                          className="h-2.5 w-2.5 rounded-full border border-[#E5B869] bg-[#060709]"
                        />
                      </div>
                    </div>

                    <div className="relative mb-2 min-h-[24px]">
                      <div
                        ref={(el) => {
                          skel1Refs.current[idx] = el;
                        }}
                        className="absolute inset-0 flex items-center gap-2 border border-dashed border-white/15 bg-[#060709]/60 px-2"
                      >
                        <span className="h-2 w-16 bg-white/15" />
                        <span className="h-2 flex-1 bg-white/10" />
                      </div>
                      <div
                        ref={(el) => {
                          claim1Refs.current[idx] = el;
                        }}
                        style={{ opacity: 0 }}
                        className="flex items-center gap-2"
                      >
                        <span className="shrink-0 border border-[#38BDF8]/50 bg-[#38BDF8]/15 px-1.5 py-0.5 font-mono text-[8.5px] text-[#38BDF8]">
                          {lane.claim1Tag}
                        </span>
                        <p className="truncate font-sans text-xs text-[#F4F5F7]">{lane.claim1}</p>
                      </div>
                    </div>

                    <div className="relative min-h-[24px]">
                      <div
                        ref={(el) => {
                          skel2Refs.current[idx] = el;
                        }}
                        className="absolute inset-0 flex items-center gap-2 border border-dashed border-white/15 bg-[#060709]/60 px-2"
                      >
                        <span className="h-2 w-14 bg-white/15" />
                        <span className="h-2 w-2/3 bg-white/10" />
                      </div>
                      <div
                        ref={(el) => {
                          claim2Refs.current[idx] = el;
                        }}
                        style={{ opacity: 0 }}
                        className={`flex items-center gap-2 ${
                          lane.isOutlier
                            ? "border border-dashed border-amber-400/60 bg-amber-500/10 px-1.5 py-0.5"
                            : ""
                        }`}
                      >
                        <span
                          className={`shrink-0 border px-1.5 py-0.5 font-mono text-[8.5px] ${
                            lane.isOutlier
                              ? "border-amber-400/60 bg-amber-500/15 text-amber-300"
                              : "border-[#38BDF8]/40 bg-[#38BDF8]/10 text-[#38BDF8]"
                          }`}
                        >
                          {lane.claim2Tag}
                        </span>
                        <p
                          ref={lane.isOutlier ? outlierStrikeRef : undefined}
                          className={`truncate font-sans text-[11px] ${
                            lane.isOutlier && phaseIdx === 2
                              ? "text-amber-300 line-through"
                              : "text-[#8A909E]"
                          }`}
                        >
                          {lane.claim2}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Beat 3 Gold Wireframe Blueprint for Consensus Verdict Chassis */}
              <div
                ref={wireVerdictRef}
                style={{ opacity: 0, border: "1px dashed #E5B869" }}
                className="pointer-events-none absolute z-10 overflow-visible"
              >
                <div
                  ref={flashVerdictRef}
                  className="absolute inset-0 bg-[#E5B869]/20 opacity-0"
                />
                <span className="absolute -top-0.5 -left-0.5 h-1.5 w-1.5 border border-[#060709] bg-[#F4F5F7]" />
                <span className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 border border-[#060709] bg-[#F4F5F7]" />
                <span className="absolute -bottom-0.5 -left-0.5 h-1.5 w-1.5 border border-[#060709] bg-[#F4F5F7]" />
                <span className="absolute -right-0.5 -bottom-0.5 h-1.5 w-1.5 border border-[#060709] bg-[#F4F5F7]" />
                <span
                  ref={wireVerdictDimRef}
                  className="absolute right-2.5 bottom-2 font-mono text-[9.5px] tabular-nums text-[#E5B869]"
                />
              </div>

              {/* Beat 3 Solid Consensus Verdict Chassis */}
              <div
                ref={verdictRef}
                style={{ opacity: 0 }}
                className="absolute z-20 flex flex-col justify-between border border-[#E5B869]/65 bg-[#0C0E13]/95 p-4 shadow-[inset_0_1px_0_rgba(229,184,105,0.45)] backdrop-blur-md"
              >
                <div>
                  <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-white/[0.08] pb-2 font-mono text-[10px] tracking-[0.1em]">
                    <span className="text-[#E5B869]">GEMINI JUDGE // JACCARD</span>
                    <div className="flex items-center gap-1.5">
                      <span className="border border-[#E5B869]/40 bg-[#E5B869]/10 px-1.5 py-0.5 text-[8.5px] tracking-[0.08em] text-[#E5B869]">
                        SYNTHESIS + DIVERGENCE
                      </span>
                      <span className="text-[#38BDF8]">OUTLIER STRIPPED</span>
                    </div>
                  </div>

                  <div className="mb-2.5 grid grid-cols-3 gap-2">
                    {JACCARD_PAIRS.map((item, jIdx) => (
                      <div
                        key={item.pair}
                        className="border border-[#E5B869]/35 bg-[#060709] px-2.5 py-2 font-mono"
                      >
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="text-[#8A909E]">{item.pair}</span>
                          <span className="font-semibold tabular-nums text-[#E5B869]">
                            {item.score}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1 w-full bg-white/[0.08]">
                          <div
                            ref={(el) => {
                              jaccardFillRefs.current[jIdx] = el;
                            }}
                            className="h-full bg-[#E5B869]"
                            style={{ width: "0%" }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  {[
                    {
                      laneId: 1,
                      label: "TERM EPOCHS VERIFIED (3/3)",
                      text: "Monotonic Raft term epochs guard commit quorums against stale writes.",
                    },
                    {
                      laneId: 2,
                      label: "READ-INDEX LEASE VERIFIED (2/3)",
                      text: "Quorum heartbeats bound read leases cleanly across partitions.",
                    },
                    {
                      laneId: 3,
                      label: "REPLICA SCALING & OUTLIER STRIPPED",
                      text: "Asynchronous learners scale reads; unverified BFT lock rejected.",
                    },
                  ].map((v, idx) => (
                    <div
                      key={v.laneId}
                      ref={(el) => {
                        verdictTargetRefs.current[idx] = el;
                      }}
                      onMouseEnter={() => setHoveredLane(v.laneId)}
                      onMouseLeave={() => setHoveredLane(null)}
                      className={`cursor-pointer border p-2.5 transition-colors ${
                        hoveredLane === v.laneId
                          ? "border-[#E5B869] bg-[#060709]"
                          : "border-white/[0.08] bg-[#060709]/85 hover:border-[#E5B869]/60"
                      }`}
                    >
                      <div className="font-mono text-[9.5px] tracking-[0.1em] text-[#E5B869]">
                        {v.label}
                      </div>
                      <p className="mt-0.5 font-sans text-xs leading-snug text-[#F4F5F7]">
                        {v.text}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3 Authentic CAD Agent Cursors */}
              {WORKER_LANES.map((lane, idx) => (
                <div
                  key={`cursor-${lane.id}`}
                  ref={(el) => {
                    agentCursorRefs.current[idx] = el;
                  }}
                  style={{ opacity: 0 }}
                  className="pointer-events-none absolute top-0 left-0 z-30 flex items-start gap-1 will-change-transform"
                >
                  <CursorArrow />
                  <span
                    style={{
                      color: lane.cursorColor,
                      borderColor: `${lane.cursorColor}88`,
                      backgroundColor: "rgba(6,7,9,0.92)",
                    }}
                    className="mt-2.5 rounded border px-1.5 py-0.5 font-mono text-[9px] leading-none tracking-[0.06em]"
                  >
                    {lane.cursorTag}
                  </span>
                </div>
              ))}

              {/* 4th Silicon Gold JUDGE // GEMINI Cursor */}
              <div
                ref={judgeCursorRef}
                style={{ opacity: 0 }}
                className="pointer-events-none absolute top-0 left-0 z-30 flex items-start gap-1 will-change-transform"
              >
                <CursorArrow />
                <span className="mt-2.5 rounded border border-[#E5B869]/80 bg-[#060709]/95 px-2 py-0.5 font-mono text-[9.5px] leading-none font-semibold tracking-[0.06em] text-[#E5B869]">
                  JUDGE // GEMINI
                </span>
              </div>
            </div>

            {/* Flush Bottom 3 Proof Plates Rail */}
            <div className="relative z-30 border-t border-white/[0.08] bg-[#060709] px-6 py-3">
              <div className="grid grid-cols-3 gap-3">
                {PROOF_PLATES.map((plate) => (
                  <div
                    key={plate.tag}
                    className="border border-white/[0.08] bg-[#0C0E13] px-4 py-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono text-[9.5px] tracking-[0.14em] text-[#8A909E]">
                        {plate.tag}
                      </p>
                      <p
                        className="font-mono text-[11px] font-semibold whitespace-nowrap tracking-[0.06em]"
                        style={{ color: plate.accent }}
                      >
                        {plate.value}
                      </p>
                    </div>
                    <p className="mt-1 font-sans text-[11.5px] text-[#8A909E]">{plate.sub}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Mobile Safari (<768px) Interactive Sequence Fallback */
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] tracking-[0.18em] text-[#8A909E]">
                SECTION 02 // PARALLEL SSE ROUTING &amp; JACCARD CONSENSUS
              </p>
              <h2 className="mt-1 font-display text-2xl font-semibold tracking-[-0.03em] text-[#F4F5F7]">
                3-Model SSE Swarm to Consensus Lock
              </h2>
            </div>

            <button
              type="button"
              onClick={runMobileSequence}
              className="inline-flex items-center gap-1.5 border border-[#E5B869]/60 bg-[#0C0E13] px-2.5 py-1.5 font-mono text-[10px] text-[#E5B869]"
            >
              <RotateCcw className="h-3 w-3" />
              <span>[ ↻ RUN SEQUENCE ]</span>
            </button>
          </div>

          <div className="mb-3 grid grid-cols-3 gap-1.5">
            {MOBILE_TABS.map((label, idx) => (
              <button
                key={label}
                type="button"
                onClick={() => setPhaseIdx(idx)}
                className={`border px-1.5 py-2 font-mono text-[9.5px] whitespace-nowrap tracking-[0.04em] transition-colors ${
                  phaseIdx === idx
                    ? idx === 2
                      ? "border-[#E5B869] bg-[#E5B869]/15 text-[#E5B869]"
                      : "border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]"
                    : "border-white/[0.1] bg-[#0C0E13] text-[#8A909E]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="overflow-hidden border border-white/[0.08] bg-[#060709]">
            <canvas ref={mobileCanvasRef} className="h-[150px] w-full" />
          </div>

          <div className="mt-3 space-y-2">
            {WORKER_LANES.map((lane) => (
              <div
                key={lane.id}
                className={`border p-3 transition-colors duration-300 ${
                  phaseIdx >= 1
                    ? "border-[#38BDF8]/45 bg-[#0C0E13]"
                    : "border-white/[0.08] bg-[#0C0E13]/80"
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className="text-[#38BDF8]">{lane.tag}</span>
                  <span className="text-[#E5B869]">{lane.targetRate} t/s SSE</span>
                </div>
                <p className="mt-1 font-sans text-xs text-[#F4F5F7]">{lane.claim1}</p>
                {lane.isOutlier && (
                  <p
                    className={`mt-1 font-sans text-[11px] text-amber-300 transition-opacity ${
                      phaseIdx === 2 ? "line-through opacity-40" : ""
                    }`}
                  >
                    OUTLIER: {lane.claim2}
                  </p>
                )}
              </div>
            ))}

            {phaseIdx === 2 && (
              <div className="border border-[#E5B869]/60 bg-[#0C0E13] p-3.5">
                <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-[#E5B869]">
                  <span>GEMINI JUDGE // JACCARD</span>
                  <span>G∩Q 0.89 · Q∩F 0.87 · G∩F 0.84</span>
                </div>
                <p className="font-sans text-xs leading-relaxed text-[#F4F5F7]">
                  Verified unanimous commit quorum epochs &amp; bounded read leases while stripping
                  ungrounded BFT lock drift.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
