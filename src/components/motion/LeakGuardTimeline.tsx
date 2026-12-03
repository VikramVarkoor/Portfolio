"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { RotateCcw } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

export interface LeakGuardTimelineProps {
  className?: string;
}

interface LeakParticle {
  u: number;
  d: number;
  speed: number;
  amp: number;
  phase: number;
  crimson: boolean;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  gold: boolean;
}

const CUTOFF_U = 0.62;
const RIBBON_COUNT = 30;
const LEAK_PARTICLE_COUNT = 120;
const MAX_SPARKS = 320;

const LEAK_TAGS = [
  { label: "GLOBAL SCALER LEAK", left: "22%", top: "28%" },
  { label: "NON-CAUSAL LAG", left: "39%", top: "48%" },
  { label: "INFLATED CV SCORE", left: "16%", top: "64%" },
] as const;

const SHIELD_CHIPS = [
  "TRAIN-ONLY SCALER",
  "STRICT CAUSAL LAGS",
  "ZERO-LEAK HOLDOUT",
] as const;

const PROOF_PLATES = [
  {
    value: "-13.7% NYC TAXI MAE",
    detail: "31.38 vs. 36.37 across 30 zones",
    color: "#38BDF8",
  },
  {
    value: "-44.3% EU GRID MAE",
    detail: "423 MW vs. 759 MW across 10 grids",
    color: "#E5B869",
  },
  {
    value: "94 / 94 PYTEST LOCKS",
    detail: "Planted-leak CI regression enforced",
    color: "#38BDF8",
  },
] as const;

const PHASE_PILLS = [
  { idx: 0 as const, label: "01 BREACH", targetP: 0.2, accent: "#F43F5E" },
  { idx: 1 as const, label: "02 LEAK-GUARD SHIELD", targetP: 0.54, accent: "#E5B869" },
  { idx: 2 as const, label: "03 5-FOLD SWEEP", targetP: 1.0, accent: "#38BDF8" },
] as const;

const MOBILE_STAGES = [
  {
    phase: 0,
    code: "01 // CONTAMINATED STREAM",
    title: "Unsealed Global Scaler & Future Lags",
    body: "Future holdout statistics bleed backward across T_CUTOFF, inflating offline CV scores.",
    dot: "#F43F5E",
  },
  {
    phase: 1,
    code: "02 // LEAK-GUARD SHEAR",
    title: "Hard Silicon Gold Firewall at T_CUTOFF",
    body: "Shatters backward leakage paths and enforces train-only scalers plus strict causal lags.",
    dot: "#E5B869",
  },
  {
    phase: 2,
    code: "03 // 5-FOLD VOLUMETRIC SWEEP",
    title: "-13.7% Taxi & -44.3% EU Grid MAE",
    body: "Five expanding out-of-sample folds lock 94 / 94 pytest causal invariants.",
    dot: "#38BDF8",
  },
] as const;

function projectTerrain(
  u: number,
  d: number,
  elev: number,
  w: number,
  h: number,
  parX: number,
  parY: number
): [number, number, number] {
  const persp = 1 - d * 0.45;
  const x = w * 0.5 + (u - 0.5) * w * 0.9 * persp + parX * (1 - d * 0.45);
  const yBase = h * 0.85 - d * (h * 0.58) + parY * (1 - d * 0.45);
  return [x, yBase - elev * persp, persp];
}

function createParticles(): LeakParticle[] {
  return Array.from({ length: LEAK_PARTICLE_COUNT }, (_, i) => ({
    u: 0.66 + ((i * 37) % 100) / 280,
    d: 0.05 + (((i * 53) % 100) / 100) * 0.9,
    speed: 0.22 + (((i * 29) % 100) / 100) * 0.24,
    amp: 0.6 + (((i * 17) % 100) / 100) * 0.6,
    phase: ((i * 71) % 628) / 100,
    crimson: i % 3 !== 0,
  }));
}

/**
 * Autonomous Single-Viewport 2.5D Causal Shear & Particle Collision Simulation:
 * Starts in calm Standby Telemetry until centered in viewport, then runs a 5.8s
 * choreography from leakage breach -> hydraulic gold barrier -> 5-fold sweep.
 */
export default function LeakGuardTimeline({ className = "" }: LeakGuardTimelineProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageBoxRef = useRef<HTMLDivElement | null>(null);
  const desktopCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mobileCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const breachCounterRef = useRef<HTMLSpanElement | null>(null);
  const leakTagRefs = useRef<(HTMLDivElement | null)[]>([]);
  const shieldChipRefs = useRef<(HTMLDivElement | null)[]>([]);
  const proofPlateRefs = useRef<(HTMLDivElement | null)[]>([]);

  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const phaseTweenRef = useRef<gsap.core.Tween | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const progressProxyRef = useRef<{ p: number }>({ p: 0 });
  const isStandbyRef = useRef(true);
  const hasStartedRef = useRef(false);
  const mobileTimersRef = useRef<number[]>([]);

  const [isStandby, setIsStandby] = useState(true);
  const [activePhase, setActivePhase] = useState<0 | 1 | 2>(0);
  const [hasCompleted, setHasCompleted] = useState(false);
  const [mobileStage, setMobileStage] = useState<0 | 1 | 2>(1);
  const mobileStageRef = useRef<0 | 1 | 2>(1);

  useEffect(() => {
    mobileStageRef.current = mobileStage;
  }, [mobileStage]);

  const syncDomFromProgress = useCallback((p: number, standby: boolean) => {
    if (progressFillRef.current) {
      progressFillRef.current.style.transform = `scaleX(${(standby ? 0 : p).toFixed(4)})`;
    }

    if (breachCounterRef.current) {
      if (standby) {
        breachCounterRef.current.textContent = "BREACHES: --";
        breachCounterRef.current.style.color = "#8A909E";
        breachCounterRef.current.style.borderColor = "rgba(255,255,255,0.12)";
      } else if (p < 0.31) {
        breachCounterRef.current.textContent = "BREACHES: 42/s";
        breachCounterRef.current.style.color = "#F43F5E";
        breachCounterRef.current.style.borderColor = "rgba(244,63,94,0.45)";
      } else {
        breachCounterRef.current.textContent = "BREACHES: 0 [SEALED]";
        breachCounterRef.current.style.color = "#E5B869";
        breachCounterRef.current.style.borderColor = "rgba(229,184,105,0.45)";
      }
    }

    // Phase 1 floating contamination tags
    const leakVis = standby ? 0 : p < 0.31 ? 1 : Math.max(0, 1 - (p - 0.31) / 0.07);
    leakTagRefs.current.forEach((el) => {
      if (el) el.style.opacity = leakVis.toFixed(2);
    });

    // Phase 2 shield lock chips
    SHIELD_CHIPS.forEach((_, idx) => {
      const el = shieldChipRefs.current[idx];
      if (!el) return;
      const threshold = 0.4 + idx * 0.06;
      const show = !standby && p >= threshold ? 1 : 0;
      el.style.opacity = String(show);
      el.style.transform = show ? "translateX(0px)" : "translateX(12px)";
    });

    // Phase 3 proof plates lock in smoothly across 0.70..0.88
    PROOF_PLATES.forEach((_, idx) => {
      const el = proofPlateRefs.current[idx];
      if (!el) return;
      const threshold = 0.72 + idx * 0.06;
      const show = !standby && p >= threshold ? 1 : 0;
      el.style.opacity = show ? "1" : "0.28";
      el.style.transform = show ? "translateY(0px)" : "translateY(4px)";
    });

    const phase: 0 | 1 | 2 = p < 0.31 ? 0 : p < 0.66 ? 1 : 2;
    setActivePhase(phase);
  }, []);

  const replayAudit = useCallback(() => {
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
    if (phaseTweenRef.current) {
      phaseTweenRef.current.kill();
      phaseTweenRef.current = null;
    }
    if (!timelineRef.current) return;
    isStandbyRef.current = false;
    hasStartedRef.current = true;
    setIsStandby(false);
    setHasCompleted(false);
    setActivePhase(0);
    syncDomFromProgress(0, false);
    timelineRef.current.restart();
  }, [syncDomFromProgress]);

  const jumpToPhase = useCallback(
    (phaseIndex: 0 | 1 | 2) => {
      if (!hasCompleted && isStandbyRef.current) return;
      const targetP = PHASE_PILLS[phaseIndex].targetP;
      if (timelineRef.current) timelineRef.current.pause();
      if (phaseTweenRef.current) phaseTweenRef.current.kill();
      isStandbyRef.current = false;
      setIsStandby(false);
      phaseTweenRef.current = gsap.to(progressProxyRef.current, {
        p: targetP,
        duration: 0.45,
        ease: "power2.out",
        onUpdate: () => {
          syncDomFromProgress(progressProxyRef.current.p, false);
        },
      });
    },
    [hasCompleted, syncDomFromProgress]
  );

  const replayMobileAudit = useCallback(() => {
    mobileTimersRef.current.forEach((id) => window.clearTimeout(id));
    mobileTimersRef.current = [];
    setMobileStage(0);
    mobileTimersRef.current.push(window.setTimeout(() => setMobileStage(1), 900));
    mobileTimersRef.current.push(window.setTimeout(() => setMobileStage(2), 1850));
  }, []);

  useEffect(() => {
    return () => {
      mobileTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  // Desktop Autonomous 5.8s 60fps 2.5D Canvas + ScrollTrigger Choreography
  useEffect(() => {
    const container = containerRef.current;
    const stageBox = stageBoxRef.current;
    const canvas = desktopCanvasRef.current;
    if (!container || !stageBox || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId: number | null = null;
    let isVisible = true;
    let isDocHidden = document.hidden;
    let isDesktop = false;
    let isReduced = false;

    let width = 1;
    let height = 1;
    let dpr = 1;

    const parallax = { targetX: 0, targetY: 0, x: 0, y: 0 };
    const particles = createParticles();
    const sparks: Spark[] = [];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };

    const spawnSparks = (sx: number, sy: number, persp: number) => {
      const count = 7;
      for (let i = 0; i < count; i++) {
        if (sparks.length >= MAX_SPARKS) sparks.shift();
        const angle = -Math.PI * 0.45 + Math.random() * Math.PI * 0.9;
        const spd = (55 + Math.random() * 145) * persp;
        sparks.push({
          x: sx,
          y: sy,
          vx: Math.abs(Math.cos(angle)) * spd * (Math.random() > 0.35 ? 1 : -0.35),
          vy: Math.sin(angle) * spd - 30 * persp,
          life: 0,
          maxLife: 0.28 + Math.random() * 0.28,
          gold: i % 2 === 0,
        });
      }
    };

    const drawFrame = (dt: number, timeSec: number) => {
      const standby = isStandbyRef.current;
      const p = isReduced ? 1 : standby ? 0 : progressProxyRef.current.p;

      parallax.x += (parallax.targetX - parallax.x) * 0.08;
      parallax.y += (parallax.targetY - parallax.y) * 0.08;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#060709";
      ctx.fillRect(0, 0, width, height);

      const shieldDrop = standby ? 0 : Math.max(0, Math.min(1, (p - 0.31) / 0.1));
      const shockProgress = standby ? 0 : Math.max(0, Math.min(1, (p - 0.34) / 0.18));
      const leakGlitchStrength = standby ? 0 : 1 - shieldDrop;

      // 1. Subtle perspective axis gridlines
      ctx.strokeStyle = "rgba(255,255,255,0.04)";
      ctx.lineWidth = 1;
      for (const tu of [0.05, 0.24, 0.43, CUTOFF_U, 0.81, 0.96]) {
        const [x0, y0] = projectTerrain(tu, 0, 0, width, height, parallax.x, parallax.y);
        const [x1, y1] = projectTerrain(tu, 1, 0, width, height, parallax.x, parallax.y);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }

      ctx.font = "600 10px var(--font-geist-mono), monospace";
      const [lx0, ly0] = projectTerrain(0.05, 0, -18, width, height, parallax.x, parallax.y);
      const [lxC, lyC] = projectTerrain(CUTOFF_U, 0, -18, width, height, parallax.x, parallax.y);
      const [lx1, ly1] = projectTerrain(0.95, 0, -18, width, height, parallax.x, parallax.y);
      ctx.fillStyle = "#8A909E";
      ctx.fillText("T-60d // TRAIN", lx0, ly0);
      ctx.fillStyle = standby ? "#38BDF8" : shieldDrop > 0.2 ? "#E5B869" : "#F43F5E";
      ctx.fillText("T_CUTOFF", lxC - 24, lyC);
      ctx.fillStyle = "#8A909E";
      ctx.fillText("T+28d // HOLDOUT", lx1 - 88, ly1);

      // 2. 30 Perspective Time-Series Ribbons (gentle cyan flow during Standby)
      const uSteps = 54;
      for (let r = RIBBON_COUNT - 1; r >= 0; r--) {
        const d = r / (RIBBON_COUNT - 1);
        const depthFade = 0.1 + (1 - d) * 0.72;

        ctx.beginPath();
        let hasLeakHotspot = false;
        for (let s = 0; s <= uSteps; s++) {
          const u = 0.04 + (s / uSteps) * 0.92;
          const wave =
            Math.sin(u * 13 + d * 4.5 - timeSec * 1.4) * 18 +
            Math.cos(u * 23 - d * 6 + timeSec * 0.9) * 9;
          const interference =
            u < CUTOFF_U && leakGlitchStrength > 0.05
              ? Math.sin(u * 55 + timeSec * 16 + r * 3) * 12 * leakGlitchStrength
              : 0;
          if (Math.abs(interference) > 7) hasLeakHotspot = true;

          const elev = 22 + wave + interference;
          const [px, py] = projectTerrain(u, d, elev, width, height, parallax.x, parallax.y);
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }

        if (!standby && leakGlitchStrength > 0.45 && hasLeakHotspot && r % 3 === 0) {
          ctx.strokeStyle = `rgba(244,63,94,${(depthFade * 0.68).toFixed(2)})`;
          ctx.lineWidth = 1.4;
        } else {
          ctx.strokeStyle = `rgba(56,189,248,${(depthFade * (standby ? 0.52 : 0.45 + shieldDrop * 0.35)).toFixed(2)})`;
          ctx.lineWidth = d < 0.2 ? 1.6 : 1.05;
        }
        ctx.stroke();
      }

      if (standby) return;

      // 3. Expanding Gold Shockwave Ring on barrier slam
      if (shockProgress > 0 && shockProgress < 1) {
        const [sx, sy] = projectTerrain(CUTOFF_U, 0.48, 8, width, height, parallax.x, parallax.y);
        const rx = shockProgress * width * 0.44;
        const ry = shockProgress * height * 0.14;
        ctx.save();
        ctx.strokeStyle = `rgba(229,184,105,${(1 - shockProgress).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Phase 3: Five 2.5D Volumetric Cyan Scan-Planes (FOLD 01..05)
      if (p >= 0.66) {
        const foldZones = [0.22, 0.32, 0.42, 0.52, 0.61];
        foldZones.forEach((fu, idx) => {
          const foldStart = 0.66 + idx * 0.055;
          const localAlpha = Math.max(0, Math.min(1, (p - foldStart) / 0.08));
          if (localAlpha <= 0) return;

          const [fx0, fy0] = projectTerrain(fu, 0.04, 0, width, height, parallax.x, parallax.y);
          const [fx1, fy1] = projectTerrain(fu, 0.94, 0, width, height, parallax.x, parallax.y);
          const coneH = 112;

          const coneGrad = ctx.createLinearGradient(0, fy1 - coneH, 0, fy0);
          coneGrad.addColorStop(0, `rgba(56,189,248,${(0.22 * localAlpha).toFixed(2)})`);
          coneGrad.addColorStop(1, `rgba(56,189,248,${(0.03 * localAlpha).toFixed(2)})`);

          ctx.save();
          ctx.fillStyle = coneGrad;
          ctx.beginPath();
          ctx.moveTo(fx0, fy0);
          ctx.lineTo(fx1, fy1);
          ctx.lineTo(fx1, fy1 - coneH * 0.65);
          ctx.lineTo(fx0, fy0 - coneH);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = `rgba(56,189,248,${(0.65 * localAlpha).toFixed(2)})`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(fx0, fy0);
          ctx.lineTo(fx0, fy0 - coneH);
          ctx.lineTo(fx1, fy1 - coneH * 0.65);
          ctx.lineTo(fx1, fy1);
          ctx.stroke();

          ctx.font = "600 9px var(--font-geist-mono), monospace";
          ctx.fillStyle = `rgba(56,189,248,${localAlpha.toFixed(2)})`;
          ctx.fillText(`FOLD 0${idx + 1}`, fx0 - 16, fy0 - coneH - 6);
          ctx.restore();
        });
      }

      // 5. Silicon Gold 3D Laser Curtain at T_CUTOFF
      if (shieldDrop > 0.01) {
        const [bx0, by0] = projectTerrain(CUTOFF_U, 0.02, 0, width, height, parallax.x, parallax.y);
        const [bx1, by1] = projectTerrain(CUTOFF_U, 0.96, 0, width, height, parallax.x, parallax.y);
        const shieldH = 136 * shieldDrop;

        const wallGrad = ctx.createLinearGradient(bx0, by0 - shieldH, bx0, by0);
        wallGrad.addColorStop(0, `rgba(229,184,105,${(0.28 * shieldDrop).toFixed(2)})`);
        wallGrad.addColorStop(0.5, `rgba(229,184,105,${(0.14 * shieldDrop).toFixed(2)})`);
        wallGrad.addColorStop(1, `rgba(229,184,105,${(0.05 * shieldDrop).toFixed(2)})`);

        ctx.save();
        ctx.fillStyle = wallGrad;
        ctx.beginPath();
        ctx.moveTo(bx0, by0);
        ctx.lineTo(bx1, by1);
        ctx.lineTo(bx1, by1 - shieldH * 0.68);
        ctx.lineTo(bx0, by0 - shieldH);
        ctx.closePath();
        ctx.fill();

        ctx.shadowBlur = 12;
        ctx.shadowColor = "rgba(229,184,105,0.8)";
        ctx.strokeStyle = "#E5B869";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx0, by0);
        ctx.lineTo(bx0, by0 - shieldH);
        ctx.lineTo(bx1, by1 - shieldH * 0.68);
        ctx.lineTo(bx1, by1);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }

      // 6. Leakage Particle Swarm + Real Collision Physics against Shield
      const shieldActive = shieldDrop > 0.35;
      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        if (!isReduced) {
          pt.u -= pt.speed * dt;
        }

        if (shieldActive && pt.u <= CUTOFF_U + 0.008) {
          const elev = 28 + Math.sin(pt.u * 13 + pt.d * 4.5 - timeSec * 1.4) * 18;
          const [ix, iy, persp] = projectTerrain(
            CUTOFF_U,
            pt.d,
            elev,
            width,
            height,
            parallax.x,
            parallax.y
          );
          if (!isReduced) spawnSparks(ix, iy, persp);
          pt.u = 0.72 + Math.random() * 0.28;
          pt.d = 0.06 + Math.random() * 0.88;
        } else if (pt.u < 0.04) {
          pt.u = 0.78 + Math.random() * 0.22;
        }

        const elev = 28 + Math.sin(pt.u * 13 + pt.d * 4.5 - timeSec * 1.4) * 18;
        const [px, py, persp] = projectTerrain(
          pt.u,
          pt.d,
          elev,
          width,
          height,
          parallax.x,
          parallax.y
        );
        const [tx, ty] = projectTerrain(
          Math.min(0.98, pt.u + 0.032),
          pt.d,
          elev,
          width,
          height,
          parallax.x,
          parallax.y
        );

        const col = pt.crimson ? "244,63,94" : "251,146,60";
        const alpha = (0.35 + (1 - pt.d) * 0.55) * (shieldActive ? 0.75 : 1);
        ctx.strokeStyle = `rgba(${col},${alpha.toFixed(2)})`;
        ctx.lineWidth = 1.6 * persp;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(px, py);
        ctx.stroke();

        ctx.fillStyle = `rgba(${col},${Math.min(1, alpha + 0.15).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(px, py, 1.8 * persp, 0, Math.PI * 2);
        ctx.fill();
      }

      // 7. Update & Render Collision Sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        sp.vy += 190 * dt;
        sp.vx *= 0.96;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;

        const lifeAlpha = 1 - sp.life / sp.maxLife;
        ctx.fillStyle = sp.gold
          ? `rgba(229,184,105,${lifeAlpha.toFixed(2)})`
          : `rgba(244,63,94,${lifeAlpha.toFixed(2)})`;
        ctx.fillRect(sp.x - 1, sp.y - 1, 2.2, 2.2);
      }
    };

    let lastTime = performance.now();
    const tick = (now: number) => {
      rafId = null;
      if (!isVisible || isDocHidden || !isDesktop || isReduced) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      drawFrame(dt, now / 1000);
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!isDesktop || !isVisible || isDocHidden) return;
      if (isReduced) {
        drawFrame(0, 0);
        return;
      }
      if (rafId === null) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = stageBox.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
      const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
      parallax.targetX = nx * 12;
      parallax.targetY = ny * 12;
    };

    const onPointerLeave = () => {
      parallax.targetX = 0;
      parallax.targetY = 0;
    };

    const mm = gsap.matchMedia();
    mm.add(
      {
        desktop: "(min-width: 768px) and (pointer: fine)",
        mobile: "(max-width: 767px), (pointer: coarse)",
        reduced: "(prefers-reduced-motion: reduce)",
      },
      (context) => {
        const cond = context.conditions ?? {};
        isDesktop = Boolean(cond.desktop);
        isReduced = Boolean(cond.reduced);
        resize();

        if (!isDesktop) {
          stopLoop();
          return;
        }

        if (isReduced) {
          isStandbyRef.current = false;
          hasStartedRef.current = true;
          progressProxyRef.current.p = 1;
          setIsStandby(false);
          setHasCompleted(true);
          syncDomFromProgress(1, false);
          drawFrame(0, 0);
          return;
        }

        // Autonomous 5.8s GSAP timeline paused until centered in viewport
        isStandbyRef.current = true;
        hasStartedRef.current = false;
        progressProxyRef.current.p = 0;
        setIsStandby(true);
        setHasCompleted(false);
        syncDomFromProgress(0, true);

        const tl = gsap.timeline({
          paused: true,
          onComplete: () => {
            setHasCompleted(true);
          },
        });
        tl.fromTo(
          progressProxyRef.current,
          { p: 0 },
          {
            p: 1,
            duration: 5.8,
            ease: "none",
            immediateRender: false,
            onUpdate: () => {
              syncDomFromProgress(progressProxyRef.current.p, false);
            },
          }
        );
        timelineRef.current = tl;

        let launchScheduled = false;
        const triggerLaunch = (self: ScrollTrigger) => {
          if (hasStartedRef.current || launchScheduled) return;
          if (window.scrollY <= 40) return;
          launchScheduled = true;
          self.kill();
          settleTimerRef.current = window.setTimeout(() => {
            settleTimerRef.current = null;
            if (!hasStartedRef.current) {
              hasStartedRef.current = true;
              isStandbyRef.current = false;
              setIsStandby(false);
              tl.restart();
            }
          }, 60);
        };

        const st = ScrollTrigger.create({
          trigger: stageBox,
          start: "center 76%",
          end: "bottom top",
          onEnter: triggerLaunch,
          onUpdate: (self) => {
            if (self.isActive) triggerLaunch(self);
          },
        });

        stageBox.addEventListener("pointermove", onPointerMove, { passive: true });
        stageBox.addEventListener("pointerleave", onPointerLeave, { passive: true });
        startLoop();

        return () => {
          if (settleTimerRef.current !== null) {
            window.clearTimeout(settleTimerRef.current);
            settleTimerRef.current = null;
          }
          if (phaseTweenRef.current) {
            phaseTweenRef.current.kill();
            phaseTweenRef.current = null;
          }
          st.kill();
          tl.kill();
          timelineRef.current = null;
          stageBox.removeEventListener("pointermove", onPointerMove);
          stageBox.removeEventListener("pointerleave", onPointerLeave);
          stopLoop();
        };
      }
    );

    const ro = new ResizeObserver(() => {
      if (isDesktop) resize();
    });
    ro.observe(canvas);

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (isVisible) {
          startLoop();
          if (hasStartedRef.current && timelineRef.current && timelineRef.current.progress() < 1 && !document.hidden) {
            timelineRef.current.resume();
          }
        } else {
          stopLoop();
          if (timelineRef.current && timelineRef.current.isActive()) {
            timelineRef.current.pause();
          }
        }
      },
      { threshold: 0.02 }
    );
    io.observe(container);

    const onVisibility = () => {
      isDocHidden = document.hidden;
      if (isDocHidden) {
        stopLoop();
        if (timelineRef.current && timelineRef.current.isActive()) {
          timelineRef.current.pause();
        }
      } else {
        startLoop();
        if (hasStartedRef.current && timelineRef.current && timelineRef.current.progress() < 1 && isVisible) {
          timelineRef.current.resume();
        }
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stopLoop();
      mm.revert();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [syncDomFromProgress]);

  // Mobile 30fps lightweight canvas preview
  useEffect(() => {
    const container = containerRef.current;
    const mCanvas = mobileCanvasRef.current;
    if (!container || !mCanvas) return;

    const ctx = mCanvas.getContext("2d");
    if (!ctx) return;

    let rafId: number | null = null;
    let isVisible = true;
    let isDocHidden = document.hidden;
    let isMobile = false;
    let isReduced = false;
    let lastDraw = 0;

    const resizeMobile = () => {
      const rect = mCanvas.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      mCanvas.width = Math.round(w * dpr);
      mCanvas.height = Math.round(h * dpr);
    };

    const drawMobile = (timeSec: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      const w = mCanvas.width / dpr;
      const h = mCanvas.height / dpr;
      const stage = mobileStageRef.current;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#060709";
      ctx.fillRect(0, 0, w, h);

      for (let r = 9; r >= 0; r--) {
        const d = r / 9;
        ctx.beginPath();
        for (let s = 0; s <= 32; s++) {
          const u = 0.05 + (s / 32) * 0.9;
          const elev = 16 + Math.sin(u * 12 + d * 4 - timeSec * 1.3) * 12;
          const [px, py] = projectTerrain(u, d, elev, w, h, 0, 0);
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle =
          stage === 0 && r % 3 === 0
            ? "rgba(244,63,94,0.6)"
            : `rgba(56,189,248,${(0.2 + (1 - d) * 0.55).toFixed(2)})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      if (stage >= 1) {
        const [bx0, by0] = projectTerrain(CUTOFF_U, 0.05, 0, w, h, 0, 0);
        const [bx1, by1] = projectTerrain(CUTOFF_U, 0.95, 0, w, h, 0, 0);
        ctx.strokeStyle = "#E5B869";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx0, by0);
        ctx.lineTo(bx0, by0 - 68);
        ctx.lineTo(bx1, by1 - 45);
        ctx.lineTo(bx1, by1);
        ctx.stroke();
      }
    };

    const tickMobile = (now: number) => {
      rafId = null;
      if (!isVisible || isDocHidden || !isMobile || isReduced) return;
      if (now - lastDraw >= 33) {
        lastDraw = now;
        drawMobile(now / 1000);
      }
      rafId = window.requestAnimationFrame(tickMobile);
    };

    const startMobile = () => {
      if (!isMobile || !isVisible || isDocHidden) return;
      if (isReduced) {
        drawMobile(0);
        return;
      }
      if (rafId === null) rafId = window.requestAnimationFrame(tickMobile);
    };

    const stopMobile = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const mm = gsap.matchMedia();
    mm.add(
      {
        mobile: "(max-width: 767px), (pointer: coarse)",
        reduced: "(prefers-reduced-motion: reduce)",
      },
      (context) => {
        const cond = context.conditions ?? {};
        isMobile = Boolean(cond.mobile);
        isReduced = Boolean(cond.reduced);
        if (!isMobile) {
          stopMobile();
          return;
        }
        resizeMobile();
        startMobile();
        return () => stopMobile();
      }
    );

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (isVisible) startMobile();
        else stopMobile();
      },
      { threshold: 0.02 }
    );
    io.observe(container);

    const onVisibility = () => {
      isDocHidden = document.hidden;
      if (isDocHidden) stopMobile();
      else startMobile();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stopMobile();
      mm.revert();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div ref={containerRef} className={`relative w-full bg-[#060709] ${className}`}>
      {/* Desktop Single-Viewport Autonomous 5.8s Chassis */}
      <div className="hidden md:block">
        <div className="px-2 sm:px-6">
          <div className="mx-auto flex min-h-[600px] max-w-6xl flex-col justify-between border-x border-white/[0.08] bg-[#060709]">
            {/* Section 02 Header Matching Lumen/03/04 */}
            <div className="border-b border-white/[0.08] px-4 pt-16 pb-8 sm:px-8 lg:pt-20">
              <div className="font-mono text-xs tracking-[0.14em] text-[#38BDF8]">
                02 // TEMPORAL ARCHITECTURE
              </div>
              <h2 className="font-display mt-1.5 text-2xl font-bold !tracking-[-0.04em] text-[#F4F5F7] sm:text-3xl">
                2.5D Causal Shear &amp; Leak-Guard Shield
              </h2>
            </div>

            {/* Top HUD Bar */}
            <div className="relative z-20 border-b border-white/[0.08] bg-[#060709]/95 px-6 py-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.09em] whitespace-nowrap">
                  {PHASE_PILLS.map((pill) => {
                    const active = !isStandby && activePhase === pill.idx;
                    return (
                      <button
                        key={pill.label}
                        type="button"
                        onClick={() => jumpToPhase(pill.idx)}
                        style={{
                          borderColor: active ? pill.accent : "rgba(255,255,255,0.08)",
                          color: active ? pill.accent : "#8A909E",
                        }}
                        className="border bg-[#0C0E13]/85 px-2.5 py-1 whitespace-nowrap transition-colors hover:text-[#F4F5F7]"
                      >
                        {pill.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2.5 font-mono text-[10px] tabular-nums tracking-[0.06em] whitespace-nowrap">
                  <span
                    ref={breachCounterRef}
                    className="border border-white/[0.12] bg-[#0C0E13] px-2.5 py-1 text-[#8A909E]"
                  >
                    BREACHES: --
                  </span>
                  <button
                    type="button"
                    onClick={replayAudit}
                    className="inline-flex items-center gap-1.5 border border-[#E5B869]/60 bg-[#0C0E13] px-2.5 py-1 text-[#E5B869] transition-colors hover:border-[#E5B869] hover:text-[#F4F5F7]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>[ ↻ REPLAY AUDIT ]</span>
                  </button>
                </div>
              </div>

              <div className="absolute right-0 bottom-0 left-0 h-[2px] bg-white/[0.04]">
                <div
                  ref={progressFillRef}
                  className="h-full origin-left bg-gradient-to-r from-[#F43F5E] via-[#E5B869] to-[#38BDF8]"
                  style={{ transform: "scaleX(0)" }}
                />
              </div>
            </div>

            {/* Center 2.5D Volumetric Canvas + Phase Overlay Tags */}
            <div ref={stageBoxRef} className="relative h-[460px] w-full overflow-hidden bg-[#060709]">
              <canvas ref={desktopCanvasRef} className="block h-full w-full" />

              {isStandby && (
                <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                  <div className="border border-white/[0.12] bg-[#0C0E13]/90 px-4 py-2 font-mono text-[11px] tracking-[0.16em] text-[#8A909E] backdrop-blur-sm">
                    <span className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-[#38BDF8] shadow-[0_0_8px_#38BDF8]" />
                    <span>STANDBY // SCROLL TO RUN AUDIT</span>
                  </div>
                </div>
              )}

              {/* Phase 1 Contamination HUD Tags */}
              {LEAK_TAGS.map((tag, idx) => (
                <div
                  key={tag.label}
                  ref={(el) => {
                    leakTagRefs.current[idx] = el;
                  }}
                  style={{ left: tag.left, top: tag.top, opacity: 0 }}
                  className="pointer-events-none absolute z-10 rounded-[2px] border border-[#F43F5E]/60 bg-[#060709]/85 px-2.5 py-1 font-mono text-[10px] tracking-[0.1em] text-[#F4F5F7] backdrop-blur-sm transition-opacity duration-200"
                >
                  <span className="text-[#F43F5E]">{tag.label}</span>
                </div>
              ))}

              {/* Phase 2 Glass Shield Lock Chips */}
              <div className="pointer-events-none absolute top-[18%] left-[63.5%] z-10 flex flex-col gap-2">
                {SHIELD_CHIPS.map((chip, idx) => (
                  <div
                    key={chip}
                    ref={(el) => {
                      shieldChipRefs.current[idx] = el;
                    }}
                    style={{ opacity: 0, transform: "translateX(12px)" }}
                    className="rounded-[2px] border border-[#E5B869]/65 bg-[rgba(12,14,19,0.92)] px-3 py-1.5 font-mono text-[10px] font-semibold tracking-[0.1em] text-[#E5B869] backdrop-blur-md transition-all duration-200"
                  >
                    {chip}
                  </div>
                ))}
              </div>
            </div>

            {/* Flush Bottom Proof Rail */}
            <div className="relative z-20 grid grid-cols-3 gap-px border-t border-white/[0.08] bg-white/[0.08]">
              {PROOF_PLATES.map((plate, idx) => (
                <div
                  key={plate.value}
                  ref={(el) => {
                    proofPlateRefs.current[idx] = el;
                  }}
                  style={{ opacity: 0.28, transform: "translateY(4px)" }}
                  className="bg-[rgba(12,14,19,0.94)] px-5 py-3.5 transition-all duration-300"
                >
                  <div
                    style={{ color: plate.color }}
                    className="font-mono text-sm font-bold tabular-nums tracking-[0.06em]"
                  >
                    {plate.value}
                  </div>
                  <div className="mt-0.5 font-sans text-xs text-[#8A909E]">{plate.detail}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Safari Fallback (< 768px) */}
      <div className="mx-auto max-w-md px-4 py-12 md:hidden">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="font-mono text-[11px] tracking-[0.14em] text-[#38BDF8]">
              02 // 2.5D CAUSAL SHEAR
            </div>
            <h3 className="font-display mt-1 text-2xl font-bold text-[#F4F5F7]">
              Leak-Guard Particle Shield
            </h3>
          </div>
          <button
            type="button"
            onClick={replayMobileAudit}
            className="inline-flex items-center gap-1.5 border border-[#E5B869]/60 bg-[#0C0E13] px-2.5 py-1.5 font-mono text-[10px] text-[#E5B869]"
          >
            <RotateCcw className="h-3 w-3" />
            <span>[ ↻ REPLAY AUDIT ]</span>
          </button>
        </div>

        <div className="mb-4 overflow-hidden border border-white/[0.08] bg-[#060709]">
          <canvas ref={mobileCanvasRef} className="block h-44 w-full" />
        </div>

        <div className="space-y-3">
          {MOBILE_STAGES.map((st) => {
            const active = mobileStage === st.phase;
            return (
              <button
                key={st.code}
                type="button"
                onClick={() => setMobileStage(st.phase)}
                style={{
                  borderColor: active ? st.dot : "rgba(255,255,255,0.08)",
                }}
                className="w-full border bg-[rgba(12,14,19,0.92)] p-4 text-left transition-colors"
              >
                <div
                  style={{ color: st.dot }}
                  className="font-mono text-[10px] tracking-[0.12em]"
                >
                  {st.code}
                </div>
                <h4 className="font-display mt-1 text-base font-semibold text-[#F4F5F7]">
                  {st.title}
                </h4>
                <p className="mt-1 font-sans text-xs leading-relaxed text-[#8A909E]">
                  {st.body}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
