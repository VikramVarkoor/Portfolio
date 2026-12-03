"use client";

import { useEffect, useRef } from "react";

interface OrbitParticle {
  ring: number;
  angle: number;
  speed: number;
  radiusOffset: number;
  size: number;
  alpha: number;
  isCyan: boolean;
}

interface PulseWave {
  x: number;
  y: number;
  r: number;
  alpha: number;
  cyan: boolean;
}

export default function ContactOrbitalHalo() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;
    let isVisible = false;
    let isHidden = document.hidden;
    let width = 0;
    let height = 0;
    let time = 0;

    let targetBoost = 0;
    let currentBoost = 0;
    let targetCyan = 0;
    let currentCyan = 0;

    const mouse = { x: -9999, y: -9999, active: false };
    const pulses: PulseWave[] = [];
    const particles: OrbitParticle[] = [];
    const COUNT = 240;

    const RINGS = [
      { rxScale: 0.44, ryScale: 0.42, tiltX: 0.48, tiltY: 0.16, dir: 1 },
      { rxScale: 0.38, ryScale: 0.46, tiltX: -0.58, tiltY: 0.28, dir: -1 },
      { rxScale: 0.49, ryScale: 0.34, tiltX: 0.20, tiltY: -0.44, dir: 1 },
    ];

    const initParticles = () => {
      particles.length = 0;
      for (let i = 0; i < COUNT; i++) {
        const ring = i % RINGS.length;
        particles.push({
          ring,
          angle: Math.random() * Math.PI * 2,
          speed: (0.0025 + Math.random() * 0.003) * RINGS[ring].dir,
          radiusOffset: (Math.random() - 0.5) * 44,
          size: 1.2 + Math.random() * 2.2,
          alpha: 0.45 + Math.random() * 0.5,
          isCyan: ring === 1 || i % 3 === 0,
        });
      }
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      width = window.innerWidth;
      height = Math.max(parent.clientHeight, window.innerHeight);
      canvas.width = width;
      canvas.height = height;
      if (particles.length === 0) initParticles();
    };

    resize();
    window.addEventListener("resize", resize);

    const footerEl = document.getElementById("contact");

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const inside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;
      if (inside) {
        mouse.x = e.clientX - rect.left;
        mouse.y = e.clientY - rect.top;
        mouse.active = true;
      } else {
        mouse.active = false;
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (e.clientY >= rect.top && e.clientY <= rect.bottom) {
        pulses.push({
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          r: 18,
          alpha: 0.85,
          cyan: currentCyan > 0.5,
        });
      }
    };

    const onPointerOver = (e: Event) => {
      const target = (e.target as HTMLElement | null)?.closest("a, button");
      if (!target) return;
      targetBoost = 1;
      const text = (target.textContent || "").toLowerCase();
      const isCyanBtn = text.includes("github") || text.includes("cv");
      targetCyan = isCyanBtn ? 1 : 0;
      pulses.push({
        x: width * 0.5,
        y: height * 0.5,
        r: 60,
        alpha: 0.75,
        cyan: isCyanBtn,
      });
    };

    const onPointerOut = (e: Event) => {
      const target = (e.target as HTMLElement | null)?.closest("a, button");
      if (!target) return;
      targetBoost = 0;
      targetCyan = 0;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    footerEl?.addEventListener("pointerover", onPointerOver);
    footerEl?.addEventListener("pointerout", onPointerOut);

    const project3D = (
      x: number,
      y: number,
      z: number,
      rotX: number,
      rotY: number,
      cx: number,
      cy: number
    ) => {
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);
      const y1 = y * cosX - z * sinX;
      const z1 = y * sinX + z * cosX;

      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const x2 = x * cosY + z1 * sinY;
      const z2 = -x * sinY + z1 * cosY;

      const fov = 820;
      const scale = fov / (fov + z2 + 220);
      return {
        sx: cx + x2 * scale,
        sy: cy + y1 * scale,
        scale,
      };
    };

    const startLoop = () => {
      if (!rafId && isVisible && !isHidden) rafId = requestAnimationFrame(draw);
    };
    const stopLoop = () => {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    };
    const io = new IntersectionObserver((entries) => {
      isVisible = Boolean(entries[0]?.isIntersecting);
      if (isVisible && !isHidden) startLoop();
      else stopLoop();
    }, { threshold: 0.01 });
    io.observe(canvas);
    const onVis = () => {
      isHidden = document.hidden;
      if (isVisible && !isHidden) startLoop();
      else stopLoop();
    };
    document.addEventListener("visibilitychange", onVis);

    const draw = () => {
      if (!isVisible || isHidden) { rafId = 0; return; }
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";

      time += reduced ? 0.001 : 0.006;
      currentBoost += (targetBoost - currentBoost) * 0.07;
      currentCyan += (targetCyan - currentCyan) * 0.07;

      const cx = width * 0.5;
      const cy = height * 0.5;
      const baseRx = Math.min(width * 0.48, 660);
      const baseRy = Math.min(height * 0.42, 340);
      const speedMult = reduced ? 0.15 : 1 + currentBoost * 2.5;

      // 1. 3D tilted orbital wireframes
      RINGS.forEach((ring, idx) => {
        const rx = baseRx * (0.85 + ring.rxScale * 0.55) * (1 - currentBoost * 0.03);
        const ry = baseRy * (0.85 + ring.ryScale * 0.55);
        const rotX = ring.tiltX + Math.sin(time * (0.7 + idx * 0.2)) * 0.14;
        const rotY = ring.tiltY + Math.cos(time * (0.6 + idx * 0.15)) * 0.2;

        ctx.beginPath();
        const steps = 84;
        for (let i = 0; i <= steps; i++) {
          const a = (i / steps) * Math.PI * 2;
          const pt = project3D(Math.cos(a) * rx, Math.sin(a) * ry, 0, rotX, rotY, cx, cy);
          if (i === 0) ctx.moveTo(pt.sx, pt.sy);
          else ctx.lineTo(pt.sx, pt.sy);
        }
        const ringCyan = idx === 1 || currentCyan > 0.5;
        ctx.strokeStyle = ringCyan
          ? `rgba(56, 189, 248, ${0.22 + currentBoost * 0.22})`
          : `rgba(229, 184, 105, ${0.22 + currentBoost * 0.22})`;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      });

      // 2. Expanding hover/click shockwaves
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        p.r += 11;
        p.alpha *= 0.94;
        if (p.alpha < 0.015) {
          pulses.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.r * 1.3, p.r * 0.72, 0, 0, Math.PI * 2);
        ctx.strokeStyle = p.cyan
          ? `rgba(56, 189, 248, ${p.alpha})`
          : `rgba(229, 184, 105, ${p.alpha})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // 3. 3D orbital particles + cursor gravity well
      const nearCursor: { x: number; y: number; cyan: boolean; dist: number }[] = [];

      for (const d of particles) {
        const ring = RINGS[d.ring];
        d.angle += d.speed * speedMult;

        const rx = baseRx * (0.85 + ring.rxScale * 0.55) + d.radiusOffset;
        const ry = baseRy * (0.85 + ring.ryScale * 0.55) + d.radiusOffset * 0.5;
        const rotX = ring.tiltX + Math.sin(time * (0.7 + d.ring * 0.2)) * 0.14;
        const rotY = ring.tiltY + Math.cos(time * (0.6 + d.ring * 0.15)) * 0.2;

        const pt = project3D(Math.cos(d.angle) * rx, Math.sin(d.angle) * ry, 0, rotX, rotY, cx, cy);
        let px = pt.sx;
        let py = pt.sy;

        if (mouse.active) {
          const dx = mouse.x - px;
          const dy = mouse.y - py;
          const dist = Math.hypot(dx, dy);
          if (dist < 220 && dist > 1) {
            const pull = (1 - dist / 220) * 46;
            px += (dx / dist) * pull;
            py += (dy / dist) * pull;
            if (nearCursor.length < 22) {
              nearCursor.push({ x: px, y: py, cyan: d.isCyan, dist });
            }
          }
        }

        const useCyan = d.isCyan ? currentCyan > 0.2 || currentBoost < 0.25 : currentCyan > 0.65;
        const depthAlpha = Math.min(1, d.alpha * pt.scale * (1 + currentBoost * 0.35));

        ctx.beginPath();
        ctx.arc(px, py, Math.max(0.8, d.size * pt.scale), 0, Math.PI * 2);
        ctx.fillStyle = useCyan
          ? `rgba(56, 189, 248, ${depthAlpha})`
          : `rgba(229, 184, 105, ${depthAlpha})`;
        ctx.fill();
      }

      // 4. Cursor glow & energy tethers
      if (mouse.active) {
        const grad = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 70);
        grad.addColorStop(0, currentCyan > 0.5 ? "rgba(56, 189, 248, 0.25)" : "rgba(229, 184, 105, 0.25)");
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(mouse.x, mouse.y, 70, 0, Math.PI * 2);
        ctx.fill();

        for (const n of nearCursor) {
          const lineAlpha = (1 - n.dist / 220) * 0.55;
          ctx.beginPath();
          ctx.moveTo(mouse.x, mouse.y);
          ctx.lineTo(n.x, n.y);
          ctx.strokeStyle = n.cyan
            ? `rgba(56, 189, 248, ${lineAlpha})`
            : `rgba(229, 184, 105, ${lineAlpha})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    startLoop();

    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      footerEl?.removeEventListener("pointerover", onPointerOver);
      footerEl?.removeEventListener("pointerout", onPointerOut);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-1/2 z-0 h-full w-screen -translate-x-1/2"
    />
  );
}
