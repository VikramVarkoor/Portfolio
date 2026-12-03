"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import gsap from "gsap";

interface PaperChatHeroBackdropProps {
  stageRef: RefObject<HTMLDivElement | null>;
  onProbeChange?: (active: boolean) => void;
}

interface DustParticle {
  x: number;
  y: number;
  z: number;
  seed: number;
  size: number;
  tone: "gold" | "cyan" | "white";
  isAnchor: boolean;
  anchorRankScore: number;
}

const DESKTOP_PARTICLES = 900;
const MOBILE_PARTICLES = 300;

function seededRand(i: number, salt: number) {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

// 900 deterministic particles biased across the right 65% of the Hero header
const DUST_FIELD: DustParticle[] = Array.from({ length: DESKTOP_PARTICLES }, (_, i) => {
  const rx = 0.34 + Math.pow(seededRand(i, 1), 0.82) * 0.64; // 0.34..0.98
  const ry = 0.06 + seededRand(i, 2) * 0.88; // 0.06..0.94
  const rz = 0.4 + seededRand(i, 3) * 1.1; // 0.4..1.5
  const isAnchor = i < 24;
  const rTone = seededRand(i, 4);
  const tone: DustParticle["tone"] =
    isAnchor || rTone < 0.28 ? "gold" : rTone < 0.62 ? "cyan" : "white";

  return {
    x: isAnchor ? 0.46 + seededRand(i, 5) * 0.46 : rx,
    y: isAnchor ? 0.14 + seededRand(i, 6) * 0.72 : ry,
    z: rz,
    seed: seededRand(i, 7) * Math.PI * 2,
    size: isAnchor ? 2.6 : 0.9 + seededRand(i, 8) * 1.85,
    tone,
    isAnchor,
    anchorRankScore: 0.85 + seededRand(i, 9) * 0.12,
  };
});

export default function PaperChatHeroBackdrop({
  stageRef,
  onProbeChange,
}: PaperChatHeroBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mobileCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDesktopInteractive, setIsDesktopInteractive] = useState(false);

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px) and (pointer: fine)", () => {
      setIsDesktopInteractive(true);
      return () => setIsDesktopInteractive(false);
    });
    return () => mm.revert();
  }, []);

  // Desktop 60fps 900-particle optical field + 200px macro optical probe
  useEffect(() => {
    if (!isDesktopInteractive) return;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = stage.clientWidth;
    let height = stage.clientHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = stage.clientWidth;
      height = stage.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(stage);

    let isVisible = true;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 }
    );
    io.observe(stage);

    let pointerActive = false;
    let targetX = width * 0.7;
    let targetY = height * 0.46;
    let probeX = targetX;
    let probeY = targetY;
    let time = 0;
    let rafId = 0;

    // Reusable projected coordinates buffer for 24 semantic anchors
    const anchorsX = new Float32Array(24);
    const anchorsY = new Float32Array(24);

    const handlePointerMove = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      targetX = Math.max(width * 0.24, Math.min(width - 20, e.clientX - rect.left));
      targetY = Math.max(20, Math.min(height - 20, e.clientY - rect.top));
      if (!pointerActive) {
        pointerActive = true;
        onProbeChange?.(true);
      }
    };

    const handlePointerLeave = () => {
      pointerActive = false;
      onProbeChange?.(false);
    };

    stage.addEventListener("pointermove", handlePointerMove, { passive: true });
    stage.addEventListener("pointerleave", handlePointerLeave);

    const PROBE_RADIUS = 200;

    const render = () => {
      if (!document.hidden && isVisible && width > 0 && height > 0) {
        time += 0.014;
        if (!pointerActive) {
          targetX = width * (0.69 + Math.cos(time * 0.5) * 0.07);
          targetY = height * (0.48 + Math.sin(time * 0.68) * 0.1);
        }

        probeX += (targetX - probeX) * 0.12;
        probeY += (targetY - probeY) * 0.12;

        ctx.clearRect(0, 0, width, height);

        // Volumetric probe aura
        const aura = ctx.createRadialGradient(probeX, probeY, 4, probeX, probeY, PROBE_RADIUS);
        aura.addColorStop(0, "rgba(56, 189, 248, 0.16)");
        aura.addColorStop(0.45, "rgba(229, 184, 105, 0.05)");
        aura.addColorStop(1, "rgba(6, 7, 9, 0)");
        ctx.fillStyle = aura;
        ctx.fillRect(0, 0, width, height);

        const parX = (probeX / Math.max(1, width) - 0.65) * 26;
        const parY = (probeY / Math.max(1, height) - 0.5) * 20;

        // Render 900 dust particles + capture anchor positions
        for (let i = 0; i < DESKTOP_PARTICLES; i++) {
          const pt = DUST_FIELD[i];
          const driftX = Math.sin(time * 0.58 + pt.seed) * 9 * pt.z;
          const driftY = Math.cos(time * 0.52 + pt.seed * 1.2) * 8 * pt.z;

          let px = pt.x * width - parX * (pt.z - 0.5) + driftX;
          let py = pt.y * height - parY * (pt.z - 0.5) + driftY;

          const dx = probeX - px;
          const dy = probeY - py;
          const dist = Math.hypot(dx, dy);

          // 200px optical focus attraction into tight glowing clusters
          let focusBoost = 0;
          if (dist < PROBE_RADIUS && dist > 1) {
            focusBoost = 1 - dist / PROBE_RADIUS;
            const pull = focusBoost * (pt.isAnchor ? 24 : 15);
            px += (dx / dist) * pull;
            py += (dy / dist) * pull;
          }

          if (pt.isAnchor) {
            anchorsX[i] = px;
            anchorsY[i] = py;
          }

          const radius = pt.size * (0.65 + pt.z * 0.25 + focusBoost * 0.45);
          if (pt.tone === "gold") {
            const a = Math.min(0.95, 0.24 + focusBoost * 0.65);
            ctx.fillStyle = `rgba(229, 184, 105, ${a.toFixed(3)})`;
          } else if (pt.tone === "cyan") {
            const a = Math.min(0.9, 0.2 + focusBoost * 0.58);
            ctx.fillStyle = `rgba(56, 189, 248, ${a.toFixed(3)})`;
          } else {
            const a = Math.min(0.75, 0.14 + focusBoost * 0.42);
            ctx.fillStyle = `rgba(244, 245, 247, ${a.toFixed(3)})`;
          }

          ctx.beginPath();
          ctx.arc(px, py, radius, 0, Math.PI * 2);
          ctx.fill();
        }

        // Rank top-4 nearest semantic anchors to probe
        const topIndices = [-1, -1, -1, -1];
        const topDists = [1e9, 1e9, 1e9, 1e9];
        for (let a = 0; a < 24; a++) {
          const d = Math.hypot(anchorsX[a] - probeX, anchorsY[a] - probeY);
          for (let k = 0; k < 4; k++) {
            if (d < topDists[k]) {
              for (let s = 3; s > k; s--) {
                topDists[s] = topDists[s - 1];
                topIndices[s] = topIndices[s - 1];
              }
              topDists[k] = d;
              topIndices[k] = a;
              break;
            }
          }
        }

        // Subtle cosine neighborhood mesh between nearby anchors
        ctx.strokeStyle = "rgba(56, 189, 248, 0.11)";
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const a = topIndices[i];
          const b = topIndices[(i + 1) % 4];
          if (a >= 0 && b >= 0) {
            ctx.moveTo(anchorsX[a], anchorsY[a]);
            ctx.lineTo(anchorsX[b], anchorsY[b]);
          }
        }
        ctx.stroke();

        // Draw faint Signal Cyan cosine hairlines + Gold focal rings on top-K anchors
        const fallbackScores = ["0.94", "0.91", "0.88", "0.85"];
        for (let k = 0; k < 4; k++) {
          const idx = topIndices[k];
          if (idx < 0) continue;
          const ax = anchorsX[idx];
          const ay = anchorsY[idx];

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(probeX, probeY);
          ctx.lineTo(ax, ay);
          ctx.strokeStyle = k === 0 ? "rgba(56, 189, 248, 0.72)" : "rgba(56, 189, 248, 0.42)";
          ctx.lineWidth = k === 0 ? 1.3 : 0.9;
          ctx.setLineDash([4, 4]);
          ctx.lineDashOffset = -time * 22;
          ctx.stroke();
          ctx.restore();

          ctx.beginPath();
          ctx.arc(ax, ay, 6.5, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(229, 184, 105, 0.85)";
          ctx.lineWidth = 1.1;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(ax, ay, 2.8, 0, Math.PI * 2);
          ctx.fillStyle = "#E5B869";
          ctx.fill();

          const scoreTxt = pointerActive
            ? Math.max(0.78, Math.min(0.97, 0.98 - topDists[k] / 620)).toFixed(2)
            : fallbackScores[k];
          ctx.font = '600 9.5px "Geist Mono", ui-monospace, monospace';
          ctx.fillStyle = "rgba(229, 184, 105, 0.9)";
          ctx.fillText(`cos:${scoreTxt}`, ax + 10, ay + 3);
        }

        // Optical probe reticle
        ctx.beginPath();
        ctx.arc(probeX, probeY, 13, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(probeX, probeY, 3, 0, Math.PI * 2);
        ctx.fillStyle = "#38BDF8";
        ctx.fill();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      stage.removeEventListener("pointermove", handlePointerMove);
      stage.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, [isDesktopInteractive, stageRef, onProbeChange]);

  // Mobile (<768px) lightweight 300-particle 30fps ambient drift canvas
  useEffect(() => {
    if (isDesktopInteractive) return;
    const stage = stageRef.current;
    const canvas = mobileCanvasRef.current;
    if (!stage || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = stage.clientWidth;
    let height = stage.clientHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.25);

    const resize = () => {
      width = stage.clientWidth;
      height = stage.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(stage);

    let isVisible = true;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 }
    );
    io.observe(stage);

    let time = 0;
    let lastTick = 0;
    let rafId = 0;

    const renderMobile = (now: number) => {
      if (now - lastTick >= 33 && !document.hidden && isVisible && width > 0 && height > 0) {
        lastTick = now;
        time += 0.028;
        ctx.clearRect(0, 0, width, height);

        for (let i = 0; i < MOBILE_PARTICLES; i++) {
          const pt = DUST_FIELD[i * 3];
          const px = pt.x * width + Math.sin(time * 0.55 + pt.seed) * 7 * pt.z;
          const py = pt.y * height + Math.cos(time * 0.48 + pt.seed) * 6 * pt.z;
          ctx.beginPath();
          ctx.arc(px, py, pt.size * 0.85, 0, Math.PI * 2);
          ctx.fillStyle =
            pt.tone === "gold"
              ? "rgba(229, 184, 105, 0.5)"
              : pt.tone === "cyan"
              ? "rgba(56, 189, 248, 0.42)"
              : "rgba(244, 245, 247, 0.22)";
          ctx.fill();
        }
      }
      rafId = requestAnimationFrame(renderMobile);
    };

    rafId = requestAnimationFrame(renderMobile);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
    };
  }, [isDesktopInteractive, stageRef]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {isDesktopInteractive ? (
        <canvas ref={canvasRef} className="h-full w-full" />
      ) : (
        <canvas ref={mobileCanvasRef} className="h-full w-full" />
      )}

      {/* Left-45% contrast mask keeps PaperChat display typography crisp */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(90deg, #060709 0%, rgba(6,7,9,0.95) 36%, rgba(6,7,9,0.5) 56%, rgba(6,7,9,0.16) 100%)",
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(6,7,9,0.35) 0%, rgba(6,7,9,0) 22%, rgba(6,7,9,0) 80%, #060709 100%)",
        }}
      />
    </div>
  );
}
