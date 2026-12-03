"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import gsap from "gsap";

interface LumenHeroBackdropProps {
  stageRef: RefObject<HTMLDivElement | null>;
  onLaneChange?: (active: boolean) => void;
}

interface StreamPacket {
  lane: number; // 0, 1, 2
  t: number; // 0..1 from lane start -> prism
  speed: number;
  length: number;
}

interface PrismEmitPacket {
  xOffset: number; // 0..1 rightward from prism
  ySpread: number;
  speed: number;
  size: number;
}

const LANE_DEFS = [
  { label: "GPT-OSS 120B", yFrac: 0.3, speed: 0.24 },
  { label: "QWEN 3.8 27B", yFrac: 0.5, speed: 0.2 },
  { label: "GEMINI FLASH LITE", yFrac: 0.7, speed: 0.22 },
] as const;

const PACKETS: StreamPacket[] = Array.from({ length: 42 }, (_, i) => ({
  lane: i % 3,
  t: (i * 0.071) % 1,
  speed: 0.85 + ((i * 19) % 10) * 0.04,
  length: 12 + (i % 4) * 6,
}));

const PRISM_PULSES: PrismEmitPacket[] = Array.from({ length: 18 }, (_, i) => ({
  xOffset: (i * 0.065) % 1,
  ySpread: (((i * 7) % 10) - 4.5) * 2.2,
  speed: 0.32 + (i % 3) * 0.06,
  size: 1.6 + (i % 3) * 0.5,
}));

export default function LumenHeroBackdrop({
  stageRef,
  onLaneChange,
}: LumenHeroBackdropProps) {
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

  // Desktop 60fps 3-Lane Optical Token Lattice -> Silicon Gold Consensus Prism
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

    let hoveredLane: number | null = null;
    let pointerX = width * 0.65;
    let pointerY = height * 0.5;
    let time = 0;
    let rafId = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      pointerX = e.clientX - rect.left;
      pointerY = e.clientY - rect.top;

      // Highlight nearest horizontal stream lane
      let closest = 0;
      let minD = 1e9;
      for (let i = 0; i < LANE_DEFS.length; i++) {
        const d = Math.abs(pointerY - height * LANE_DEFS[i].yFrac);
        if (d < minD) {
          minD = d;
          closest = i;
        }
      }
      hoveredLane = pointerX > width * 0.25 ? closest : null;
      onLaneChange?.(hoveredLane !== null);
    };

    const handlePointerLeave = () => {
      hoveredLane = null;
      onLaneChange?.(false);
    };

    stage.addEventListener("pointermove", handlePointerMove, { passive: true });
    stage.addEventListener("pointerleave", handlePointerLeave);

    const render = () => {
      if (!document.hidden && isVisible && width > 0 && height > 0) {
        const dt = 0.016;
        time += dt;
        ctx.clearRect(0, 0, width, height);

        const railStartX = width * 0.42;
        const convergeStartX = width * 0.72;
        const prismX = width * 0.85;
        const prismY = height * 0.5;

        // Prism volumetric gold aura
        const prismAura = ctx.createRadialGradient(prismX, prismY, 4, prismX, prismY, 150);
        prismAura.addColorStop(0, "rgba(229, 184, 105, 0.22)");
        prismAura.addColorStop(0.5, "rgba(56, 189, 248, 0.06)");
        prismAura.addColorStop(1, "rgba(6, 7, 9, 0)");
        ctx.fillStyle = prismAura;
        ctx.fillRect(0, 0, width, height);

        // Draw 3 horizontal SSE rails converging cleanly into the faceted Prism
        for (let l = 0; l < LANE_DEFS.length; l++) {
          const lane = LANE_DEFS[l];
          const ly = height * lane.yFrac;
          const isActiveLane = hoveredLane === null || hoveredLane === l;
          const isBoosted = hoveredLane === l;

          ctx.save();
          // Straight calibrated track
          ctx.beginPath();
          ctx.moveTo(railStartX, ly);
          ctx.lineTo(convergeStartX, ly);
          ctx.bezierCurveTo(
            convergeStartX + 46,
            ly,
            prismX - 46,
            prismY,
            prismX - 18,
            prismY
          );
          ctx.strokeStyle = isBoosted
            ? "rgba(56, 189, 248, 0.65)"
            : isActiveLane
            ? "rgba(56, 189, 248, 0.26)"
            : "rgba(56, 189, 248, 0.1)";
          ctx.lineWidth = isBoosted ? 1.6 : 1;
          ctx.stroke();

          // Micro ticks along rail
          ctx.fillStyle = isBoosted
            ? "rgba(56, 189, 248, 0.9)"
            : "rgba(138, 144, 158, 0.48)";
          ctx.font = '600 9.5px "Geist Mono", ui-monospace, monospace';
          ctx.fillText(lane.label, railStartX + 12, ly - 8);
          ctx.restore();
        }

        // Update & draw high-speed Signal Cyan optical packets racing into the Prism
        for (let p = 0; p < PACKETS.length; p++) {
          const pkt = PACKETS[p];
          const lane = LANE_DEFS[pkt.lane];
          const isBoosted = hoveredLane === pkt.lane;
          const speedMul = isBoosted ? 1.65 : hoveredLane === null ? 1 : 0.7;

          pkt.t = (pkt.t + dt * lane.speed * pkt.speed * speedMul) % 1;
          const ly = height * lane.yFrac;

          let px = 0;
          let py = ly;
          if (pkt.t < 0.7) {
            const k = pkt.t / 0.7;
            px = railStartX + (convergeStartX - railStartX) * k;
            py = ly;
          } else {
            const k = (pkt.t - 0.7) / 0.3;
            const inv = 1 - k;
            const x0 = convergeStartX;
            const x1 = convergeStartX + 46;
            const x2 = prismX - 46;
            const x3 = prismX - 18;
            px = inv * inv * inv * x0 + 3 * inv * inv * k * x1 + 3 * inv * k * k * x2 + k * k * k * x3;
            py = inv * inv * inv * ly + 3 * inv * inv * k * ly + 3 * inv * k * k * prismY + k * k * k * prismY;
          }

          const alpha = hoveredLane !== null && !isBoosted ? 0.25 : 0.92;
          const grad = ctx.createLinearGradient(px - pkt.length, py, px, py);
          grad.addColorStop(0, "rgba(56, 189, 248, 0)");
          grad.addColorStop(1, `rgba(56, 189, 248, ${alpha.toFixed(2)})`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = isBoosted ? 2.4 : 1.7;
          ctx.beginPath();
          ctx.moveTo(px - pkt.length, py);
          ctx.lineTo(px, py);
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(px, py, isBoosted ? 2.2 : 1.6, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(244, 245, 247, ${alpha.toFixed(2)})`;
          ctx.fill();
        }

        // Draw Faceted Silicon Gold Consensus Prism on the far right
        const r = 24;
        ctx.save();
        ctx.translate(prismX, prismY);
        ctx.rotate(Math.sin(time * 0.45) * 0.06);

        ctx.beginPath();
        ctx.moveTo(0, -r * 1.15);
        ctx.lineTo(r * 0.92, -r * 0.35);
        ctx.lineTo(r * 0.92, r * 0.35);
        ctx.lineTo(0, r * 1.15);
        ctx.lineTo(-r * 0.92, r * 0.35);
        ctx.lineTo(-r * 0.92, -r * 0.35);
        ctx.closePath();
        ctx.fillStyle = "rgba(12, 14, 19, 0.92)";
        ctx.fill();
        ctx.strokeStyle = "rgba(229, 184, 105, 0.85)";
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Inner facet lines
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.15);
        ctx.lineTo(0, r * 1.15);
        ctx.moveTo(-r * 0.92, -r * 0.35);
        ctx.lineTo(r * 0.92, r * 0.35);
        ctx.moveTo(r * 0.92, -r * 0.35);
        ctx.lineTo(-r * 0.92, r * 0.35);
        ctx.strokeStyle = "rgba(229, 184, 105, 0.32)";
        ctx.lineWidth = 0.85;
        ctx.stroke();
        ctx.restore();

        ctx.font = '600 9.5px "Geist Mono", ui-monospace, monospace';
        ctx.fillStyle = "rgba(229, 184, 105, 0.92)";
        ctx.fillText("GEMINI JUDGE", prismX - 35, prismY + 42);

        // Emit verified Silicon Gold consensus pulses rightward out of Prism
        ctx.strokeStyle = "rgba(229, 184, 105, 0.35)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(prismX + 24, prismY);
        ctx.lineTo(width, prismY);
        ctx.stroke();

        for (let i = 0; i < PRISM_PULSES.length; i++) {
          const gp = PRISM_PULSES[i];
          gp.xOffset = (gp.xOffset + dt * gp.speed) % 1;
          const ox = prismX + 24 + gp.xOffset * (width - prismX - 24);
          const oy = prismY + gp.ySpread * gp.xOffset;
          const a = (1 - gp.xOffset) * 0.92;
          ctx.beginPath();
          ctx.arc(ox, oy, gp.size, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(229, 184, 105, ${a.toFixed(2)})`;
          ctx.fill();
        }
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
  }, [isDesktopInteractive, stageRef, onLaneChange]);

  // Mobile (<768px) 30fps ambient 3-lane pulse into gold prism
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
        time += 0.032;
        ctx.clearRect(0, 0, width, height);

        const prismX = width * 0.86;
        const prismY = height * 0.52;

        for (let l = 0; l < 3; l++) {
          const ly = height * LANE_DEFS[l].yFrac;
          ctx.beginPath();
          ctx.moveTo(width * 0.25, ly);
          ctx.lineTo(prismX, prismY);
          ctx.strokeStyle = "rgba(56, 189, 248, 0.2)";
          ctx.lineWidth = 1;
          ctx.stroke();

          const pulseT = (time * 0.4 + l * 0.31) % 1;
          const px = width * 0.25 + (prismX - width * 0.25) * pulseT;
          const py = ly + (prismY - ly) * pulseT;
          ctx.beginPath();
          ctx.arc(px, py, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = "#38BDF8";
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(prismX, prismY, 12, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(229, 184, 105, 0.85)";
        ctx.stroke();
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

      {/* Left-45% contrast mask keeps single-line Lumen headline crisp */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(90deg, #060709 0%, rgba(6,7,9,0.94) 34%, rgba(6,7,9,0.45) 54%, rgba(6,7,9,0.14) 100%)",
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
