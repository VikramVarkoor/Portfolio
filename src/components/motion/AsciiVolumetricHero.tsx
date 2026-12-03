"use client";

import { useCallback, useEffect, useRef, useState, type MutableRefObject } from "react";
import gsap from "gsap";
import { Sparkles } from "lucide-react";

export type VolumetricForm = "knot" | "die";

export interface AsciiVolumetricHeroProps {
  className?: string;
  ambient?: boolean;
  hostRef?: MutableRefObject<HTMLElement | null>;
}

const DENSITY_RAMP = [" ", ".", ":", "-", "=", "+", "*", "#", "%", "@"] as const;
const SCATTER_RADIUS = 150;
const SCATTER_RADIUS_SQ = SCATTER_RADIUS * SCATTER_RADIUS;
const MAX_SCATTER_PX = 65;

function normalize3(x: number, y: number, z: number): [number, number, number] {
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
}

function rotate3(
  x: number,
  y: number,
  z: number,
  cx: number,
  sx: number,
  cy: number,
  sy: number
): [number, number, number] {
  const y1 = y * cx - z * sx;
  const z1 = y * sx + z * cx;
  const x2 = x * cy + z1 * sy;
  const z2 = -x * sy + z1 * cy;
  return [x2, y1, z2];
}

function torusKnotPoint(t: number): [number, number, number] {
  // (p=2, q=3) trefoil torus knot
  const cos2 = Math.cos(2 * t);
  const sin2 = Math.sin(2 * t);
  const cos3 = Math.cos(3 * t);
  const sin3 = Math.sin(3 * t);
  const r = 1.0 + 0.42 * cos3;
  return [r * cos2, r * sin2, 0.48 * sin3];
}

/**
 * Full-bleed, high-contrast 3D volumetric ASCII canvas (`#F4F5F7` lit faces,
 * `#E5B869` / `#38BDF8` specular peaks) with explosive spring-physics cursor dispersion.
 */
export default function AsciiVolumetricHero({
  className = "",
  ambient = false,
  hostRef,
}: AsciiVolumetricHeroProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [form, setForm] = useState<VolumetricForm>("knot");
  const [dispersed, setDispersed] = useState(false);
  const [isDesktopUI, setIsDesktopUI] = useState(false);

  const formRef = useRef<VolumetricForm>("knot");
  const dispersedRef = useRef(false);
  const blastTriggerRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    formRef.current = form;
  }, [form]);

  useEffect(() => {
    dispersedRef.current = dispersed;
  }, [dispersed]);

  const handleToggleDisperse = useCallback(() => {
    setDispersed((prev) => {
      const next = !prev;
      dispersedRef.current = next;
      if (next) {
        blastTriggerRef.current?.();
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const [kx, ky, kz] = normalize3(-0.55, -0.65, 0.72);
    const [rxL, ryL, rzL] = normalize3(0.75, 0.25, -0.35);

    const hostEl = ambient
      ? hostRef?.current ?? container.parentElement ?? container
      : container;

    let rafId: number | null = null;
    let isVisible = !ambient;
    let isDocHidden = document.hidden;
    let isDesktop = false;
    let isReduced = false;
    let formationProgress = ambient ? 0 : 1;
    let mobileEntryStart = 0;

    let cellSize = 8;
    let width = 0;
    let height = 0;
    let cols = 0;
    let rows = 0;
    let dpr = 1;
    let monoFont = "700 9px monospace";

    let zBuf = new Float32Array(0);
    let lumBuf = new Float32Array(0);
    let rimBuf = new Float32Array(0);

    // Per-cell dispersion physics buffers (desktop)
    let dispX = new Float32Array(0);
    let dispY = new Float32Array(0);
    let velX = new Float32Array(0);
    let velY = new Float32Array(0);
    let heatBuf = new Float32Array(0);
    let cloudDx = new Float32Array(0);
    let cloudDy = new Float32Array(0);

    // Pre-allocated Golden Dust -> ASCII coalesce buffers (ambient mode)
    let dustXRatio = new Float32Array(0);
    let dustYRatio = new Float32Array(0);
    let dustDelay = new Float32Array(0);
    let dustArc = new Float32Array(0);
    let dustPhase = new Float32Array(0);
    let dustSize = new Float32Array(0);
    let dustTone = new Uint8Array(0);

    const pointer = {
      active: false,
      x: -9999,
      y: -9999,
      prevX: -9999,
      prevY: -9999,
      vx: 0,
      vy: 0,
      tiltX: 0,
      tiltY: 0,
      targetTiltX: 0,
      targetTiltY: 0,
    };

    const resolveMonoFont = () => {
      const varMono = window
        .getComputedStyle(document.documentElement)
        .getPropertyValue("--font-geist-mono")
        .trim();
      const family = varMono || "monospace";
      monoFont = `700 9px ${family}, monospace`;
    };

    const initBuffers = (total: number) => {
      zBuf = new Float32Array(total);
      lumBuf = new Float32Array(total);
      rimBuf = new Float32Array(total);

      dispX = new Float32Array(total);
      dispY = new Float32Array(total);
      velX = new Float32Array(total);
      velY = new Float32Array(total);
      heatBuf = new Float32Array(total);
      cloudDx = new Float32Array(total);
      cloudDy = new Float32Array(total);

      dustXRatio = new Float32Array(total);
      dustYRatio = new Float32Array(total);
      dustDelay = new Float32Array(total);
      dustArc = new Float32Array(total);
      dustPhase = new Float32Array(total);
      dustSize = new Float32Array(total);
      dustTone = new Uint8Array(total);

      for (let i = 0; i < total; i++) {
        const a = ((i * 2654435761) % 360) * (Math.PI / 180);
        const mag = 90 + ((i * 17) % 240);
        cloudDx[i] = Math.cos(a) * mag;
        cloudDy[i] = Math.sin(a) * mag;

        const h1 = ((Math.sin(i * 12.9898 + 1.23) * 43758.5453) % 1 + 1) % 1;
        const h2 = ((Math.sin(i * 78.233 + 4.56) * 43758.5453) % 1 + 1) % 1;
        const h3 = ((Math.sin(i * 39.346 + 7.89) * 43758.5453) % 1 + 1) % 1;
        const h4 = ((Math.sin(i * 93.117 + 2.34) * 43758.5453) % 1 + 1) % 1;

        dustXRatio[i] = 0.42 + h1 * 0.50;
        dustYRatio[i] = -0.06 + h2 * 0.88;
        dustDelay[i] = h3 * 0.34;
        dustArc[i] = (h4 - 0.5) * 180;
        dustPhase[i] = h2 * Math.PI * 2;
        dustSize[i] = 1.35 + h3 * 1.05;
        dustTone[i] = h1 < 0.68 ? 0 : 1;
      }
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      const maxDpr = isDesktop ? 2 : 1.25;
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      cellSize = isDesktop ? 8 : 12;
      cols = Math.max(1, Math.floor(width / cellSize));
      rows = Math.max(1, Math.floor(height / cellSize));

      const total = cols * rows;
      if (zBuf.length !== total) {
        initBuffers(total);
      }
      resolveMonoFont();
    };

    const triggerGlobalBlast = (impulseScale = 1) => {
      if (!isDesktop) return;
      const cx = width * 0.5;
      const cy = height * 0.5;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          if (lumBuf[idx] <= 0.05) continue;
          const gx = c * cellSize;
          const gy = r * cellSize;
          const dx = gx - cx;
          const dy = gy - cy;
          const dist = Math.hypot(dx, dy) || 1;
          const jitter = ((idx * 97) % 100) / 100;
          const power = (16 + jitter * 26) * impulseScale;
          velX[idx] += (dx / dist) * power + (jitter - 0.5) * 14;
          velY[idx] += (dy / dist) * power + (((idx * 31) % 100) / 100 - 0.5) * 14;
          heatBuf[idx] = 1;
        }
      }
    };

    blastTriggerRef.current = () => triggerGlobalBlast(1.4);

    const plotSample = (
      px: number,
      py: number,
      pz: number,
      nx: number,
      ny: number,
      nz: number,
      cosX: number,
      sinX: number,
      cosY: number,
      sinY: number,
      scale: number,
      cx: number,
      cy: number
    ) => {
      const [rx, ry, rz] = rotate3(px, py, pz, cosX, sinX, cosY, sinY);
      const [rnx, rny, rnz] = rotate3(nx, ny, nz, cosX, sinX, cosY, sinY);

      const camDist = 4.6;
      const invZ = 1 / (camDist - rz);
      const sx = cx + rx * scale * invZ;
      const sy = cy + ry * scale * invZ;

      const col = Math.floor(sx / cellSize);
      const row = Math.floor(sy / cellSize);
      if (col < 0 || col >= cols || row < 0 || row >= rows) return;

      const idx = row * cols + col;
      if (invZ > zBuf[idx]) {
        zBuf[idx] = invZ;
        const keyDot = Math.max(0, rnx * kx + rny * ky + rnz * kz);
        const rimDot = Math.max(0, rnx * rxL + rny * ryL + rnz * rzL);
        const fresnel = Math.pow(Math.max(0, 1 - Math.abs(rnz)), 2.0);
        const lum = Math.min(1, 0.16 + keyDot * 0.88 + rimDot * 0.25 + fresnel * 0.24);
        lumBuf[idx] = lum;
        rimBuf[idx] = Math.min(1, fresnel * 0.65 + rimDot * 0.65);
      }
    };

    const renderFrame = (angle: number) => {
      zBuf.fill(-Infinity);
      lumBuf.fill(0);
      rimBuf.fill(0);

      pointer.tiltX += (pointer.targetTiltX - pointer.tiltX) * 0.08;
      pointer.tiltY += (pointer.targetTiltY - pointer.tiltY) * 0.08;

      const baseCx = ambient ? (isDesktop ? width * 0.74 : width * 0.5) : width * 0.5;
      const cx = baseCx + (isDesktop ? pointer.tiltY * 28 : 0);
      const cy = height * 0.5 + (isDesktop ? pointer.tiltX * 18 : 0);
      // Occupy ~60% of canvas height boldly (slightly larger atmospheric sweep in ambient Contact)
      const targetHeight = ambient ? height * 0.78 : height * 0.62;
      const scale = Math.min(width * 0.78, targetHeight * 1.65);

      const cosX = Math.cos(angle * 0.55 + 0.35 + pointer.tiltX);
      const sinX = Math.sin(angle * 0.55 + 0.35 + pointer.tiltX);
      const cosY = Math.cos(angle + pointer.tiltY);
      const sinY = Math.sin(angle + pointer.tiltY);

      if (formRef.current === "knot") {
        const uSteps = isDesktop ? 160 : 84;
        const vSteps = isDesktop ? 26 : 16;
        const tubeR = 0.31;

        for (let i = 0; i < uSteps; i++) {
          const t = (i / uSteps) * Math.PI * 2;
          const eps = 0.01;
          const p0 = torusKnotPoint(t);
          const p1 = torusKnotPoint(t + eps);
          const [tx, ty, tz] = normalize3(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
          // Arbitrary orthogonal frame
          const up: [number, number, number] = Math.abs(tz) < 0.9 ? [0, 0, 1] : [1, 0, 0];
          const [bx, by, bz] = normalize3(
            ty * up[2] - tz * up[1],
            tz * up[0] - tx * up[2],
            tx * up[1] - ty * up[0]
          );
          const [nxF, nyF, nzF] = [
            by * tz - bz * ty,
            bz * tx - bx * tz,
            bx * ty - by * tx,
          ];

          for (let j = 0; j < vSteps; j++) {
            const v = (j / vSteps) * Math.PI * 2;
            const cv = Math.cos(v);
            const sv = Math.sin(v);
            const nx = bx * cv + nxF * sv;
            const ny = by * cv + nyF * sv;
            const nz = bz * cv + nzF * sv;
            plotSample(
              p0[0] + nx * tubeR,
              p0[1] + ny * tubeR,
              p0[2] + nz * tubeR,
              nx,
              ny,
              nz,
              cosX,
              sinX,
              cosY,
              sinY,
              scale,
              cx,
              cy
            );
          }
        }
      } else {
        // Multi-layer Isometric Silicon Die
        const steps = isDesktop ? 48 : 26;
        const half = 1.05;
        for (let i = 0; i < steps; i++) {
          const u = -half + (i / (steps - 1)) * (half * 2);
          for (let j = 0; j < steps; j++) {
            const v = -half + (j / (steps - 1)) * (half * 2);
            const inLayer1 = Math.abs(u) < 0.72 && Math.abs(v) < 0.72;
            const inCore = Math.abs(u) < 0.38 && Math.abs(v) < 0.38;
            const topZ = inCore ? 0.46 : inLayer1 ? 0.3 : 0.16;
            plotSample(u, v, topZ, 0, 0, 1, cosX, sinX, cosY, sinY, scale, cx, cy);
            plotSample(u, v, -0.22, 0, 0, -1, cosX, sinX, cosY, sinY, scale, cx, cy);

            const rimZ = -0.22 + (j / (steps - 1)) * 0.38;
            plotSample(half, u, rimZ, 1, 0, 0, cosX, sinX, cosY, sinY, scale, cx, cy);
            plotSample(-half, u, rimZ, -1, 0, 0, cosX, sinX, cosY, sinY, scale, cx, cy);
            plotSample(u, half, rimZ, 0, 1, 0, cosX, sinX, cosY, sinY, scale, cx, cy);
            plotSample(u, -half, rimZ, 0, -1, 0, cosX, sinX, cosY, sinY, scale, cx, cy);
          }
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (ambient) {
        ctx.clearRect(0, 0, width, height);
      } else {
        ctx.fillStyle = "#060709";
        ctx.fillRect(0, 0, width, height);
      }

      ctx.font = monoFont;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const rampMax = DENSITY_RAMP.length - 1;
      const offsetX = (width - cols * cellSize) * 0.5 + cellSize * 0.5;
      const offsetY = (height - rows * cellSize) * 0.5 + cellSize * 0.5;

      const peakQueue: Array<{ x: number; y: number; glyph: string; color: string }> = [];

      const pointerSpeed = Math.hypot(pointer.vx, pointer.vy);
      const isCloud = dispersedRef.current;
      const formP = ambient ? formationProgress : 1;
      container.dataset.asciiFormation = formP.toFixed(2);
      const isMorphing = ambient && !isReduced && formP < 0.995;

      for (let r = 0; r < rows; r++) {
        const baseY = offsetY + r * cellSize;
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const lum = lumBuf[idx];
          if (lum <= 0.05) {
            if (isDesktop) {
              dispX[idx] *= 0.85;
              dispY[idx] *= 0.85;
              velX[idx] *= 0.85;
              velY[idx] *= 0.85;
              heatBuf[idx] *= 0.9;
            }
            continue;
          }

          const glyph = DENSITY_RAMP[Math.min(rampMax, Math.floor(lum * rampMax))];
          if (glyph === " ") continue;

          let gx = offsetX + c * cellSize;
          let gy = baseY;

          if (isDesktop && (!isMorphing || formP > 0.72)) {
            // Explosive cursor scatter within 150px radius
            if (pointer.active) {
              const dxP = gx + dispX[idx] - pointer.x;
              const dyP = gy + dispY[idx] - pointer.y;
              const distSq = dxP * dxP + dyP * dyP;
              if (distSq < SCATTER_RADIUS_SQ && distSq > 0.001) {
                const dist = Math.sqrt(distSq);
                const falloff = 1 - dist / SCATTER_RADIUS;
                const boost = Math.min(2.6, 1.0 + pointerSpeed * 0.045);
                const impulse = falloff * 14.5 * boost;
                velX[idx] += (dxP / dist) * impulse + pointer.vx * falloff * 0.28;
                velY[idx] += (dyP / dist) * impulse + pointer.vy * falloff * 0.28;
                heatBuf[idx] = Math.min(1, heatBuf[idx] + falloff * 0.9);
              }
            }

            const targetDx = isCloud ? cloudDx[idx] : 0;
            const targetDy = isCloud ? cloudDy[idx] : 0;
            const stiffness = isCloud ? 0.05 : 0.14;
            const damping = isCloud ? 0.88 : 0.78;

            velX[idx] = (velX[idx] + (targetDx - dispX[idx]) * stiffness) * damping;
            velY[idx] = (velY[idx] + (targetDy - dispY[idx]) * stiffness) * damping;
            dispX[idx] += velX[idx];
            dispY[idx] += velY[idx];

            // Clamp normal cursor scatter up to 65px unless cloud mode is toggled
            if (!isCloud) {
              const mag = Math.hypot(dispX[idx], dispY[idx]);
              if (mag > MAX_SCATTER_PX) {
                const s = MAX_SCATTER_PX / mag;
                dispX[idx] *= s;
                dispY[idx] *= s;
              }
            }

            gx += dispX[idx];
            gy += dispY[idx];
            heatBuf[idx] = Math.max(isCloud ? 0.55 : 0, heatBuf[idx] * 0.93);
          }

          if (isMorphing) {
            const delay = dustDelay[idx];
            const startWindow = 0.12 + delay * 0.52;
            const spanWindow = 0.64 - delay * 0.14;
            const rawU = Math.min(1, Math.max(0, (formP - startWindow) / spanWindow));
            const u = rawU * rawU * (3 - 2 * rawU);

            const sx =
              dustXRatio[idx] * width +
              Math.sin(angle * 1.45 + dustPhase[idx]) * (22 * (1 - u));
            const sy =
              dustYRatio[idx] * height +
              Math.cos(angle * 1.15 + dustPhase[idx]) * (14 * (1 - u)) +
              Math.max(0, 0.25 - formP) * -40;
            const curve = Math.sin(u * Math.PI) * dustArc[idx] * (1 - u * 0.55);
            const px = sx + (gx - sx) * u + curve;
            const py = sy + (gy - sy) * u;

            const visAlpha = Math.min(1, formP / 0.12);
            if (visAlpha <= 0.01) continue;

            if (u < 0.42) {
              const isGold = dustTone[idx] === 0;
              const sz = dustSize[idx] * (0.85 + 0.35 * (1 - u));
              const dAlpha = (visAlpha * (0.45 + lum * 0.5) * (0.75 + 0.25 * Math.sin(angle * 2 + dustPhase[idx]))).toFixed(2);
              ctx.fillStyle = isGold
                ? `rgba(229,184,105,${dAlpha})`
                : `rgba(244,245,247,${dAlpha})`;
              ctx.fillRect(px - sz * 0.5, py - sz * 0.5, sz, sz);
              continue;
            }

            const morphT = Math.min(1, (u - 0.42) / 0.58);
            const maxRampIdx = Math.min(
              rampMax,
              Math.max(1, Math.floor((0.25 + morphT * 0.75) * lum * rampMax))
            );
            const mGlyph = DENSITY_RAMP[maxRampIdx];
            if (mGlyph === " ") continue;

            const isCyanPeak = rimBuf[idx] > 0.45 && lum > 0.7;
            if (morphT < 0.75) {
              ctx.fillStyle = isCyanPeak
                ? `rgba(56,189,248,${(0.65 + morphT * 0.3).toFixed(2)})`
                : `rgba(229,184,105,${(0.62 + morphT * 0.35).toFixed(2)})`;
              ctx.fillText(mGlyph, px, py);
              continue;
            }

            gx = px;
            gy = py;
          }

          const heat = isDesktop ? heatBuf[idx] : 0;
          const rim = rimBuf[idx];

          // High-contrast color ramp: pure #F4F5F7 lit faces, Gold/Cyan specular peaks & scatter
          if (heat > 0.28) {
            const isGoldHeat = (c + r) % 3 === 0;
            const color = isGoldHeat
              ? `rgba(229,184,105,${Math.min(1, 0.75 + heat * 0.25).toFixed(2)})`
              : `rgba(56,189,248,${Math.min(1, 0.78 + heat * 0.22).toFixed(2)})`;
            if (heat > 0.65) {
              peakQueue.push({ x: gx, y: gy, glyph, color });
            } else {
              ctx.fillStyle = color;
              ctx.fillText(glyph, gx, gy);
            }
          } else if (lum > 0.84) {
            const peakColor = rim > 0.45 ? "#38BDF8" : "#E5B869";
            peakQueue.push({ x: gx, y: gy, glyph, color: peakColor });
          } else if (lum > 0.54) {
            ctx.fillStyle = ambient ? "rgba(226,232,240,0.88)" : "#F4F5F7";
            ctx.fillText(glyph, gx, gy);
          } else {
            const t = Math.min(1, Math.max(0, (lum - 0.14) / 0.4));
            if (ambient) {
              const cr = Math.round(108 + (186 - 108) * t);
              const cg = Math.round(118 + (198 - 118) * t);
              const cb = Math.round(138 + (218 - 138) * t);
              const alpha = (0.58 + t * 0.28).toFixed(2);
              ctx.fillStyle = `rgba(${cr},${cg},${cb},${alpha})`;
            } else {
              const cr = Math.round(138 + (203 - 138) * t);
              const cg = Math.round(144 + (213 - 144) * t);
              const cb = Math.round(158 + (225 - 158) * t);
              const alpha = (0.75 + t * 0.15).toFixed(2);
              ctx.fillStyle = `rgba(${cr},${cg},${cb},${alpha})`;
            }
            ctx.fillText(glyph, gx, gy);
          }
        }
      }

      // Specular peak pass with subtle 6px glow
      if (peakQueue.length > 0) {
        ctx.save();
        ctx.shadowBlur = 6;
        for (let i = 0; i < peakQueue.length; i++) {
          const p = peakQueue[i];
          ctx.shadowColor = p.color;
          ctx.fillStyle = p.color;
          ctx.fillText(p.glyph, p.x, p.y);
        }
        ctx.restore();
      }

      pointer.vx *= 0.6;
      pointer.vy *= 0.6;
    };

    let angle = 0.5;
    let lastTime = performance.now();
    let lastMobileDraw = 0;

    const updateAmbientHandoffAlpha = (alpha: number) => {
      if (!ambient) return;
      const clamped = Math.min(1, Math.max(0, alpha));
      canvas.style.opacity = clamped.toFixed(3);
      container.dataset.asciiAlpha = clamped.toFixed(2);
    };

    if (ambient) {
      updateAmbientHandoffAlpha(0);
    }

    const tick = (now: number) => {
      rafId = null;
      if (!isVisible || isDocHidden || isReduced) return;

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!isDesktop) {
        if (now - lastMobileDraw < 33) {
          rafId = window.requestAnimationFrame(tick);
          return;
        }
        lastMobileDraw = now;
        angle += dt * 0.45;
        if (ambient) {
          if (mobileEntryStart === 0) mobileEntryStart = now;
          const mobT = Math.min(1, (now - mobileEntryStart) / 1000);
          formationProgress = 1 - Math.pow(1 - mobT, 3);
          updateAmbientHandoffAlpha(Math.min(1, mobT / 0.42));
        }
      } else {
        angle += dt * 0.58;
        if (ambient) {
          const hostRect = hostEl.getBoundingClientRect();
          const vh = Math.max(1, window.innerHeight);
          const contactP = Math.min(
            1,
            Math.max(0, (vh * 0.98 - hostRect.top) / (vh * 0.93))
          );

          // Crossfade cleanly over PersistentParticleStage fade-out window (0.10 -> 0.45)
          const rawCross = Math.min(1, Math.max(0, (contactP - 0.1) / 0.35));
          const handoffAlpha = rawCross * rawCross * (3 - 2 * rawCross);
          updateAmbientHandoffAlpha(handoffAlpha);

          // Decoupled ~1.05s silky settle so dust visibly crystallizes even after fast scroll glides
          const diff = contactP - formationProgress;
          const expStep = Math.abs(diff) * (1 - Math.exp(-dt * (diff >= 0 ? 2.3 : 3.6)));
          const maxStep = dt * (diff >= 0 ? 0.92 : 1.4);
          const step = Math.min(maxStep, expStep);
          formationProgress += diff >= 0 ? step : -step;
        }
      }

      renderFrame(angle);
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (isReduced) {
        formationProgress = 1;
        updateAmbientHandoffAlpha(1);
        container.dataset.asciiActive = "false";
        renderFrame(0.65);
        return;
      }
      if (rafId === null && isVisible && !isDocHidden) {
        if (ambient && !isDesktop) {
          mobileEntryStart = 0;
          formationProgress = 0;
          updateAmbientHandoffAlpha(0);
        }
        container.dataset.asciiActive = "true";
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      container.dataset.asciiActive = "false";
      if (ambient && (!isVisible || isDocHidden)) {
        updateAmbientHandoffAlpha(0);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (ambient && (!isVisible || isDocHidden)) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const nx = e.clientX - rect.left;
      const ny = e.clientY - rect.top;

      if (pointer.active) {
        pointer.vx = nx - pointer.x;
        pointer.vy = ny - pointer.y;
      }
      pointer.prevX = pointer.x;
      pointer.prevY = pointer.y;
      pointer.x = nx;
      pointer.y = ny;
      pointer.active = true;
      pointer.targetTiltX = ((ny / rect.height) - 0.5) * 0.62;
      pointer.targetTiltY = ((nx / rect.width) - 0.5) * 0.82;
      container.dataset.asciiPointerActive = "true";
      container.dataset.asciiTilt = `${pointer.targetTiltX.toFixed(2)},${pointer.targetTiltY.toFixed(2)}`;
    };

    const onPointerLeave = () => {
      pointer.active = false;
      pointer.vx = 0;
      pointer.vy = 0;
      pointer.targetTiltX = 0;
      pointer.targetTiltY = 0;
      container.dataset.asciiPointerActive = "false";
    };

    const onCanvasClick = () => {
      triggerGlobalBlast(1.1);
    };

    const pointerTarget = ambient ? hostEl : container;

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
        setIsDesktopUI(isDesktop && !isReduced);
        resize();

        if (isDesktop && !isReduced) {
          pointerTarget.addEventListener("pointermove", onPointerMove, { passive: true });
          pointerTarget.addEventListener("pointerleave", onPointerLeave, { passive: true });
          if (!ambient) {
            pointerTarget.addEventListener("click", onCanvasClick);
          }
        }

        stopLoop();
        startLoop();

        return () => {
          pointerTarget.removeEventListener("pointermove", onPointerMove);
          pointerTarget.removeEventListener("pointerleave", onPointerLeave);
          if (!ambient) {
            pointerTarget.removeEventListener("click", onCanvasClick);
          }
          stopLoop();
        };
      }
    );

    const ro = new ResizeObserver(() => {
      resize();
      if (isReduced || (!ambient && !isVisible)) renderFrame(0.65);
    });
    ro.observe(container);

    const ioTarget = ambient ? hostEl : container;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? !ambient;
        if (isVisible) startLoop();
        else stopLoop();
      },
      {
        threshold: ambient ? 0.01 : 0.02,
        rootMargin: ambient ? "120px 0px 0px 0px" : "0px",
      }
    );
    io.observe(ioTarget);

    const onVisibility = () => {
      isDocHidden = document.hidden;
      if (isDocHidden) stopLoop();
      else startLoop();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stopLoop();
      mm.revert();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [ambient, hostRef]);

  return (
    <div
      ref={containerRef}
      data-volumetric-ascii={ambient ? "contact" : "lab"}
      data-ascii-active="false"
      data-ascii-alpha={ambient ? "0.00" : "1.00"}
      className={
        ambient
          ? `relative h-full w-full overflow-hidden bg-transparent ${className}`
          : `relative h-[82vh] min-h-[580px] w-full overflow-hidden bg-[#060709] ${className}`
      }
    >
      <canvas ref={canvasRef} className="block h-full w-full" />

      {!ambient && (
        <>
          {/* Top HUD controls */}
          <div className="pointer-events-none absolute top-6 right-6 left-6 z-20 flex flex-wrap items-center justify-between gap-3">
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0C0E13]/85 p-1 backdrop-blur-md">
          {(
            [
              { id: "knot", label: "Torus Knot" },
              { id: "die", label: "Silicon Die" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setForm(item.id);
              }}
              className={`rounded-full px-3.5 py-1.5 font-mono-tech text-[11px] uppercase tracking-[0.08em] transition-colors ${
                form === item.id
                  ? "bg-[#F4F5F7] text-[#060709] font-semibold"
                  : "text-[#8A909E] hover:text-[#F4F5F7]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {isDesktopUI && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleToggleDisperse();
            }}
            className={`pointer-events-auto inline-flex items-center gap-2 rounded-full border px-4 py-2 font-mono-tech text-xs backdrop-blur-md transition-colors ${
              dispersed
                ? "border-[#E5B869] bg-[#E5B869]/20 text-[#E5B869]"
                : "border-white/15 bg-[#0C0E13]/85 text-[#F4F5F7] hover:border-[#38BDF8]/60 hover:text-[#38BDF8]"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{dispersed ? "Reform 3D Form" : "Disperse"}</span>
          </button>
        )}
      </div>

          {/* Bottom telemetry bar */}
          <div className="pointer-events-none absolute right-6 bottom-6 left-6 z-20 flex flex-wrap items-center justify-between gap-3 font-mono-tech text-[11px] tracking-[0.1em] text-[#8A909E]">
            <span>
              GRID // {isDesktopUI ? "8PX DENSE MONO · POINTER SCATTER ACTIVE" : "12PX MOBILE 30FPS"}
            </span>
            <span className="text-[#F4F5F7]">
              PEAKS: <span className="text-[#E5B869]">#E5B869</span> · RIM:{" "}
              <span className="text-[#38BDF8]">#38BDF8</span>
            </span>
          </div>
        </>
      )}
    </div>
  );
}
