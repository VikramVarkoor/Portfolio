"use client";

import { useEffect, useRef } from "react";

export type HeroStatFocus = "fpga" | "forecast" | "rag" | null;

interface HeroGyroCanvasProps {
  activeStat: HeroStatFocus;
}

type RGB = readonly [number, number, number];

interface StaticPt {
  x: number;
  y: number;
  z: number;
  c: RGB;
  s: number;
  a: number;
  f: number;
  t: number;
  part: "grid" | "pool" | "core" | "shell";
}

interface RingPt {
  th: number;
  off: number;
  rad: number;
  cosTx: number;
  sinTx: number;
  cosTz: number;
  sinTz: number;
  spin: number;
  c: RGB;
  s: number;
  a: number;
  t: number;
  isCyan: boolean;
}

interface BeamPt {
  t: number;
  s: number;
  x: number;
  z: number;
}

interface InflowPt {
  arm: number;
  rad: number;
  jit: number;
  h: number;
  sp: number;
  c: RGB;
  s: number;
  px: [number, number, number] | null;
}

const GOLD: RGB = [255, 196, 90];
const CYAN: RGB = [110, 225, 255];
const WHITE: RGB = [255, 248, 235];
const CY = 1.3;

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

export default function HeroGyroCanvas({ activeStat }: HeroGyroCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStatRef = useRef<HeroStatFocus>(activeStat);

  useEffect(() => {
    activeStatRef.current = activeStat;
  }, [activeStat]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const heroEl = canvas.parentElement;
    if (!heroEl) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobileInit = window.innerWidth < 760;
    const density = isMobileInit ? 0.45 : 1;

    // -------------------------------------------------------------------------
    // 1. Static geometry: Gold 4x4 ground grid (radial fade), glow patch, core
    // -------------------------------------------------------------------------
    const stat: StaticPt[] = [];
    const pushStat = (
      x: number,
      y: number,
      z: number,
      c: RGB,
      s: number,
      a: number,
      part: StaticPt["part"],
      fade = 1
    ) => {
      stat.push({ x, y, z, c, s, a, f: fade, t: Math.random() * 6.283, part });
    };

    const S = 1.5;
    const N = 4;
    const step = (2 * S) / N;
    const fall = (x: number, z: number) => {
      const d = Math.hypot(x, z) / (S * 1.25);
      return Math.max(0, 1 - d * d * 0.85);
    };

    for (let i = 0; i <= N; i++) {
      const k = -S + i * step;
      const edge = i === 0 || i === N;
      const n = Math.round((edge ? 230 : 170) * density);
      for (let j = 0; j < n; j++) {
        const u = -S + 2 * S * (j / n);
        pushStat(u, 0, k, GOLD, 1.1, edge ? 0.8 : 0.55, "grid", fall(u, k));
        pushStat(k, 0, u, GOLD, 1.1, edge ? 0.8 : 0.55, "grid", fall(k, u));
      }
    }

    const fillCount = Math.round(1500 * density);
    for (let j = 0; j < fillCount; j++) {
      const x = rand(-S, S);
      const z = rand(-S, S);
      pushStat(x, 0, z, GOLD, 1, 0.4, "grid", fall(x, z));
    }

    const poolCount = Math.round(260 * density);
    for (let j = 0; j < poolCount; j++) {
      const a = rand(0, 6.283);
      const r = Math.abs(rand(-0.5, 0.5)) * Math.random() + rand(0, 0.45) * Math.random();
      pushStat(Math.cos(a) * r, 0, Math.sin(a) * r, GOLD, 1.2, 0.7, "pool", 1);
    }

    const coreCount = Math.round(460 * density);
    for (let i = 0; i < coreCount; i++) {
      const u = rand(-1, 1);
      const th = rand(0, 6.283);
      const q = Math.sqrt(1 - u * u);
      const rr = 0.22 * Math.cbrt(Math.random());
      pushStat(rr * q * Math.cos(th), rr * u, rr * q * Math.sin(th), WHITE, 1.5, 1, "core", 1);
    }

    const shellCount = Math.round(220 * density);
    for (let i = 0; i < shellCount; i++) {
      const u = rand(-1, 1);
      const th = rand(0, 6.283);
      const q = Math.sqrt(1 - u * u);
      const rr = 0.32 * rand(0.92, 1);
      pushStat(rr * q * Math.cos(th), rr * u, rr * q * Math.sin(th), CYAN, 1.1, 0.5, "shell", 1);
    }

    // -------------------------------------------------------------------------
    // 2. Gyro rings (spinning independently on their own tilted axes)
    // -------------------------------------------------------------------------
    const rings: RingPt[] = [];
    const buildRing = (
      rad: number,
      count: number,
      tx: number,
      tz: number,
      spin: number,
      c: RGB,
      a: number,
      ticks: boolean,
      isCyan: boolean
    ) => {
      const cosTx = Math.cos(tx);
      const sinTx = Math.sin(tx);
      const cosTz = Math.cos(tz);
      const sinTz = Math.sin(tz);
      const n = Math.round(count * density);

      for (let i = 0; i < n; i++) {
        rings.push({
          th: rand(0, 6.283),
          off: rand(-0.006, 0.006),
          rad,
          cosTx,
          sinTx,
          cosTz,
          sinTz,
          spin,
          c,
          s: 1.3,
          a,
          t: Math.random() * 6.283,
          isCyan,
        });
      }

      if (ticks) {
        const tickCount = 48;
        const stepsPerTick = isMobileInit ? 4 : 6;
        for (let tIdx = 0; tIdx < tickCount; tIdx++) {
          const th = (tIdx / tickCount) * 6.283;
          const major = tIdx % 4 === 0;
          const len = major ? 0.075 : 0.035;
          for (let k = 0; k < stepsPerTick; k++) {
            rings.push({
              th,
              off: 0.012 + (len * k) / stepsPerTick,
              rad,
              cosTx,
              sinTx,
              cosTz,
              sinTz,
              spin,
              c,
              s: 1.1,
              a: major ? 0.95 : 0.6,
              t: Math.random() * 6.283,
              isCyan: false,
            });
          }
        }
      }
    };

    buildRing(0.95, 1500, 0.5, 0, 0.16, GOLD, 1, true, false);
    buildRing(0.95, 1500, -0.5, 0, -0.13, GOLD, 1, true, false);
    buildRing(1.28, 1100, 0, 0.6, -0.09, CYAN, 0.55, false, true);

    // -------------------------------------------------------------------------
    // 3. Cyan beam (grid centre up to core)
    // -------------------------------------------------------------------------
    const beamCount = Math.round(150 * density);
    const beam: BeamPt[] = [];
    for (let i = 0; i < beamCount; i++) {
      beam.push({
        t: Math.random(),
        s: rand(0.9, 1.6),
        x: rand(-0.012, 0.012),
        z: rand(-0.012, 0.012),
      });
    }

    // -------------------------------------------------------------------------
    // 4. Logarithmic spiral inflow dust (2,600 desktop / scaled mobile)
    // -------------------------------------------------------------------------
    const inflowCount = isMobileInit ? 950 : 2600;
    const inflow: InflowPt[] = [];
    const spawn = (p: InflowPt, first: boolean) => {
      p.arm = Math.floor(Math.random() * 4);
      p.rad = first ? rand(0.3, 7) : rand(5.5, 7.2);
      p.jit = rand(-0.28, 0.28);
      p.h = rand(-2.2, 2.6);
      p.sp = rand(0.45, 1.0);
      p.c = Math.random() < 0.8 ? GOLD : CYAN;
      p.s = rand(0.9, 1.6);
      p.px = null;
    };

    for (let i = 0; i < inflowCount; i++) {
      const p: InflowPt = {
        arm: 0,
        rad: 1,
        jit: 0,
        h: 0,
        sp: 0.7,
        c: GOLD,
        s: 1,
        px: null,
      };
      spawn(p, true);
      inflow.push(p);
    }

    // -------------------------------------------------------------------------
    // 5. Runtime state, sizing, parallax, build-in, and hover eases
    // -------------------------------------------------------------------------
    let W = 0;
    let H = 0;
    let dpr = 1;
    let mx = 0;
    let my = 0;
    let tmx = 0;
    let tmy = 0;
    let T = 3;
    let elapsedBuild = reduced ? 2.0 : 0;
    let beamPhase = 0;

    // Smooth hover boost states for the 3 stat chips
    let fpgaBoost = 0;
    let forecastBoost = 0;
    let ragBoost = 0;

    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const rect = heroEl.getBoundingClientRect();
      W = rect.width;
      H = rect.height;
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
    };

    const onPointerMove = (e: PointerEvent) => {
      if (reduced) return;
      const rect = heroEl.getBoundingClientRect();
      tmx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      tmy = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    };

    const onPointerLeave = () => {
      tmx = 0;
      tmy = 0;
    };

    heroEl.addEventListener("pointermove", onPointerMove, { passive: true });
    heroEl.addEventListener("pointerleave", onPointerLeave);

    const proj = (
      x: number,
      y: number,
      z: number,
      cam: { yaw: number; pitch: number; cx: number; cy: number; s: number }
    ): [number, number, number] => {
      const cy = Math.cos(cam.yaw);
      const sy = Math.sin(cam.yaw);
      const x1 = x * cy - z * sy;
      const z1 = x * sy + z * cy;
      const cp = Math.cos(cam.pitch);
      const sp = Math.sin(cam.pitch);
      const y2 = (y - 0.6) * cp - z1 * sp;
      const z2 = (y - 0.6) * sp + z1 * cp;
      const k = 4.8 / (4.8 + z2 + 1.2);
      return [cam.cx + x1 * k * cam.s, cam.cy - y2 * k * cam.s, k];
    };

    const frame = (dt: number) => {
      T += dt;
      elapsedBuild = Math.min(2.0, elapsedBuild + dt);

      mx += (tmx - mx) * 0.05;
      my += (tmy - my) * 0.05;

      // Ease stat-chip hover controls
      const focus = activeStatRef.current;
      fpgaBoost += ((focus === "fpga" ? 1 : 0) - fpgaBoost) * 0.08;
      forecastBoost += ((focus === "forecast" ? 1 : 0) - forecastBoost) * 0.08;
      ragBoost += ((focus === "rag" ? 1 : 0) - ragBoost) * 0.08;

      // 2-second build-in stages: Grid -> Beam -> Rings/Core -> Dust
      const gridIn = smoothstep(0.0, 0.72, elapsedBuild);
      const beamIn = smoothstep(0.45, 1.08, elapsedBuild);
      const ringIn = smoothstep(0.82, 1.55, elapsedBuild);
      const dustIn = smoothstep(1.18, 2.0, elapsedBuild);

      const narrow = W < 760;
      const cx = W * (narrow ? 0.5 : 0.69);
      const cy = H * (narrow ? 0.7 : 0.52);

      // Keep outer cyan ring (r = 1.28) cleanly clear of the right edge and dot nav
      let s = Math.min(W * (narrow ? 0.27 : 0.2), H * (narrow ? 0.19 : 0.22));
      if (!narrow) {
        const rightClearance = Math.max(120, W - cx - 76);
        s = Math.min(s, rightClearance / 1.32);
      }

      const cam = {
        yaw: 0.35 * Math.sin(T * 0.2) + mx * 0.32 - 0.25,
        pitch: 0.48 + my * 0.09,
        cx,
        cy,
        s,
      };

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";

      const dot = (q: [number, number, number], c: RGB, sz: number, a: number) => {
        if (a < 0.02) return;
        ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${Math.min(1, a).toFixed(3)})`;
        const d = Math.max(1.4, sz * q[2] * 1.4);
        ctx.fillRect(q[0] - d * 0.5, q[1] - d * 0.5, d, d);
      };

      // Headline readability mask so dust stays subtle behind left-side copy
      const headlineFade = (qx: number, qy: number) => {
        if (narrow) return 1;
        const fx = smoothstep(W * 0.42, W * 0.57, qx);
        const fyTop = smoothstep(H * 0.14, H * 0.24, qy);
        const fyBot = 1 - smoothstep(H * 0.78, H * 0.9, qy);
        const behindText = (1 - fx) * fyTop * fyBot;
        return 1 - behindText * 0.82;
      };

      const gridShimmerSpeed = 1.5 + fpgaBoost * 2.8;
      const gridAlphaMult = 1 + fpgaBoost * 0.38;
      const coreTighten = 1 - ragBoost * 0.24;
      const coreBright = 1 + ragBoost * 0.45;

      // 1. Static geometry (grid, landing pool, core, cyan shell)
      for (let i = 0; i < stat.length; i++) {
        const p = stat[i];
        let reveal = 1;
        let x = p.x;
        let y = p.y;
        let z = p.z;
        let aMult = 1;
        let sMult = 1;

        if (p.part === "grid") {
          reveal = gridIn;
          aMult = gridAlphaMult;
        } else if (p.part === "pool") {
          reveal = Math.max(gridIn * 0.5, beamIn);
          aMult = 1 + fpgaBoost * 0.55;
        } else if (p.part === "core") {
          reveal = ringIn;
          x = p.x * coreTighten * (0.4 + 0.6 * ringIn);
          y = CY + p.y * coreTighten * (0.4 + 0.6 * ringIn);
          z = p.z * coreTighten * (0.4 + 0.6 * ringIn);
          aMult = coreBright;
          sMult = 1 + ragBoost * 0.18;
        } else {
          reveal = ringIn;
          x = p.x * coreTighten * (0.5 + 0.5 * ringIn);
          y = CY + p.y * coreTighten * (0.5 + 0.5 * ringIn);
          z = p.z * coreTighten * (0.5 + 0.5 * ringIn);
          aMult = 1 + ragBoost * 0.5;
        }

        if (reveal < 0.01) continue;
        const q = proj(x, y, z, cam);
        const shimmer = 0.8 + 0.2 * Math.sin(T * gridShimmerSpeed + p.t);
        const alpha = p.a * p.f * shimmer * (0.6 + 0.6 * q[2] - 0.1) * reveal * aMult;
        dot(q, p.c, p.s * sMult, alpha);
      }

      // 2. Spinning gyro rings + tick marks
      if (ringIn > 0.01) {
        const ringScale = 0.72 + 0.28 * ringIn;
        const cyanAlphaMult = 1 + forecastBoost * 0.95;
        const cyanSizeMult = 1 + forecastBoost * 0.28;

        for (let i = 0; i < rings.length; i++) {
          const r = rings[i];
          const ang = r.th + T * r.spin;
          const rr = (r.rad + r.off) * ringScale;
          const x0 = rr * Math.cos(ang);
          const z0 = rr * Math.sin(ang);

          const y1 = -z0 * r.sinTx;
          const z1 = z0 * r.cosTx;
          const x2 = x0 * r.cosTz - y1 * r.sinTz;
          const y2 = x0 * r.sinTz + y1 * r.cosTz;

          const q = proj(x2, CY + y2, z1, cam);
          const shimmer = 0.82 + 0.18 * Math.sin(T * 1.5 + r.t);
          const mult = r.isCyan ? cyanAlphaMult : 1;
          const szMult = r.isCyan ? cyanSizeMult : 1;
          dot(q, r.c, r.s * szMult, r.a * shimmer * (0.6 + 0.6 * q[2] - 0.1) * ringIn * mult);
        }
      }

      // 3. Cyan beam with ~1.4s upward pulse (sped up by "17s" chip hover)
      beamPhase = (beamPhase + dt * (1 / 1.4) * (1 + fpgaBoost * 1.35)) % 1;
      if (beamIn > 0.01) {
        for (let i = 0; i < beam.length; i++) {
          const b = beam[i];
          if (b.t > beamIn) continue;
          const y = b.t * CY;
          const q = proj(b.x, y, b.z, cam);
          const pulse = Math.max(0, 1 - Math.abs(beamPhase - b.t) * 7);
          const alpha = (0.35 + (0.65 + fpgaBoost * 0.35) * pulse) * beamIn;
          dot(q, CYAN, b.s * (1 + pulse * 0.25), alpha);
        }
      }

      // 4. Spiral inflow dust with lagging streak lines
      if (dustIn > 0.01) {
        ctx.lineCap = "round";
        for (let i = 0; i < inflow.length; i++) {
          const p = inflow[i];
          if (dt > 0) {
            p.rad -= dt * p.sp * (0.4 + 2.2 / (p.rad + 0.6));
            if (p.rad < 0.14) {
              spawn(p, false);
              continue;
            }
            p.h += (0 - p.h) * dt * 0.4;
          }

          const ang = p.arm * 1.5708 + 2.3 * Math.log(p.rad / 6) + p.jit + T * 0.28;
          const k = Math.min(1, p.rad / 6);
          const x = Math.cos(ang) * p.rad;
          const z = Math.sin(ang) * p.rad;
          const y = CY + p.h * k * 0.8;
          const q = proj(x, y, z, cam);

          const near = 1 - Math.min(1, p.rad / 5);
          const a = (0.12 + 0.88 * near * near) * dustIn * headlineFade(q[0], q[1]);

          // Synthesize a short streak on reduced-motion still frames
          let prev = p.px;
          if (!prev && dt === 0) {
            const pRad = p.rad + 0.16;
            const pAng = p.arm * 1.5708 + 2.3 * Math.log(pRad / 6) + p.jit + T * 0.28;
            const pk = Math.min(1, pRad / 6);
            prev = proj(Math.cos(pAng) * pRad, CY + p.h * pk * 0.8, Math.sin(pAng) * pRad, cam);
          }

          if (prev && a > 0.025) {
            ctx.strokeStyle = `rgba(${p.c[0]},${p.c[1]},${p.c[2]},${Math.min(0.9, a * 0.9).toFixed(3)})`;
            ctx.lineWidth = (0.7 + near * 1.3) * q[2] * 1.2;
            ctx.beginPath();
            ctx.moveTo(prev[0], prev[1]);
            ctx.lineTo(q[0], q[1]);
            ctx.stroke();
          }

          dot(q, p.c, p.s * (1 + near * 0.8), a);
          if (dt > 0) {
            p.px = p.px
              ? [p.px[0] + (q[0] - p.px[0]) * 0.3, p.px[1] + (q[1] - p.px[1]) * 0.3, q[2]]
              : q;
          }
        }
      }

      // 5. Core radial bloom + short crossed star spikes
      if (ringIn > 0.01) {
        const cq = proj(0, CY, 0, cam);
        const r = s * (0.7 + ragBoost * 0.14) * cq[2] * (0.6 + 0.4 * ringIn);
        const g = ctx.createRadialGradient(cq[0], cq[1], 0, cq[0], cq[1], r);
        const bA = Math.min(1, (0.85 + ragBoost * 0.15) * ringIn);
        g.addColorStop(0, `rgba(255,255,255,${bA.toFixed(3)})`);
        g.addColorStop(0.14, `rgba(170,235,255,${(0.42 * ringIn * coreBright).toFixed(3)})`);
        g.addColorStop(0.5, `rgba(110,225,255,${(0.11 * ringIn * coreBright).toFixed(3)})`);
        g.addColorStop(1, "rgba(110,225,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(cq[0] - r, cq[1] - r, 2 * r, 2 * r);

        const L = r * (1.1 + ragBoost * 0.25);
        for (const ang of [0, Math.PI / 2]) {
          const ex = Math.cos(ang) * L;
          const ey = Math.sin(ang) * L;
          const lg = ctx.createLinearGradient(cq[0] - ex, cq[1] - ey, cq[0] + ex, cq[1] + ey);
          lg.addColorStop(0, "rgba(255,255,255,0)");
          lg.addColorStop(0.5, `rgba(255,255,255,${Math.min(0.9, 0.52 * ringIn * coreBright).toFixed(3)})`);
          lg.addColorStop(1, "rgba(255,255,255,0)");
          ctx.strokeStyle = lg;
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.moveTo(cq[0] - ex, cq[1] - ey);
          ctx.lineTo(cq[0] + ex, cq[1] + ey);
          ctx.stroke();
        }
      }

      // 6. Warm gold pool of light where the beam lands on the grid
      const poolAlpha = (0.22 + fpgaBoost * 0.18) * Math.max(gridIn * 0.5, beamIn);
      if (poolAlpha > 0.01) {
        const bq = proj(0, 0, 0, cam);
        const br = s * (1.1 + fpgaBoost * 0.2) * bq[2];
        const pg = ctx.createRadialGradient(bq[0], bq[1], 0, bq[0], bq[1], br);
        pg.addColorStop(0, `rgba(255,180,80,${poolAlpha.toFixed(3)})`);
        pg.addColorStop(1, "rgba(255,180,80,0)");
        ctx.fillStyle = pg;
        ctx.fillRect(bq[0] - br, bq[1] - br, 2 * br, 2 * br);
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (reduced) frame(0);
    });
    resizeObserver.observe(heroEl);
    resize();

    let rafId = 0;
    let isInView = true;
    let isTabVisible = !document.hidden;
    let last = performance.now();

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const startLoop = () => {
      if (reduced || rafId || !isInView || !isTabVisible) return;
      last = performance.now();
      const loop = (now: number) => {
        if (!isInView || !isTabVisible) {
          rafId = 0;
          return;
        }
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        frame(dt);
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    };

    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        isInView = entry.isIntersecting;
        if (isInView) startLoop();
        else stopLoop();
      },
      { threshold: 0.01 }
    );
    intersectionObserver.observe(heroEl);

    const onVisibilityChange = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible) startLoop();
      else stopLoop();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    if (reduced) {
      frame(0);
    } else {
      startLoop();
    }

    return () => {
      stopLoop();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      heroEl.removeEventListener("pointermove", onPointerMove);
      heroEl.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[1] h-full w-full"
    />
  );
}
