"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface Dot3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  brightness: number;
  kind: "cube" | "plume";
  phase: number;
}

interface TracePath {
  points: { x: number; y: number; z: number }[];
  pulseOffset: number;
  speed: number;
}

export default function ParticleCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scrollRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isDesktop = window.matchMedia("(min-width: 768px) and (pointer: fine)").matches;

    const dots: Dot3D[] = [];
    const S = 0.72;
    const gridN = isDesktop ? 25 : 15;

    // 1. Dense dot-matrix on the 3 TRUE front-facing sides (y=-S, x=-S, z=-S for rotY = +45deg)
    const addFace = (face: "top" | "frontLeft" | "frontRight") => {
      for (let i = 0; i < gridN; i++) {
        for (let j = 0; j < gridN; j++) {
          const u = (i / (gridN - 1)) * 2 - 1;
          const v = (j / (gridN - 1)) * 2 - 1;

          // Recessed hollow center square matching the silicon die mockup
          const inHole = Math.abs(u) < 0.44 && Math.abs(v) < 0.44;
          if (inHole) continue;

          const isOuterRim = Math.abs(u) > 0.88 || Math.abs(v) > 0.88;
          const isInnerRim = Math.abs(u) < 0.52 && Math.abs(v) < 0.52;

          let x = 0, y = 0, z = 0;
          let shade = 1.0;

          if (face === "top") {
            x = u * S;
            y = -S;
            z = v * S;
            shade = 1.0;
          } else if (face === "frontLeft") {
            x = -S;
            y = u * S;
            z = v * S;
            shade = 0.72;
          } else {
            x = u * S;
            y = v * S;
            z = -S;
            shade = 0.88;
          }

          dots.push({
            x,
            y,
            z,
            vx: (Math.random() - 0.5) * 2.4,
            vy: (Math.random() - 0.5) * 2.4,
            vz: (Math.random() - 0.5) * 2.4,
            size: isOuterRim || isInnerRim ? 1.55 : 1.25,
            brightness: (isOuterRim || isInnerRim ? 1.0 : 0.78) * shade,
            kind: "cube",
            phase: Math.random() * Math.PI * 2,
          });
        }
      }
    };

    addFace("top");
    addFace("frontLeft");
    addFace("frontRight");

    // 2. Dense swirling gold particle plume drifting off the top-left edge
    const plumeCount = isDesktop ? 900 : 350;
    for (let i = 0; i < plumeCount; i++) {
      const t = Math.pow(Math.random(), 0.85);
      const ribbon = Math.sin(t * 5.2) * 0.28;
      const spread = 0.08 + t * 0.55;
      const x = -S * 0.85 - t * 1.45 + (Math.random() - 0.5) * spread;
      const y = -S * 0.65 - t * 0.95 + ribbon + (Math.random() - 0.5) * spread * 0.8;
      const z = S * 0.1 + t * 0.85 + (Math.random() - 0.5) * spread;

      dots.push({
        x,
        y,
        z,
        vx: -0.8 - Math.random() * 1.5,
        vy: -0.6 - Math.random() * 1.2,
        vz: (Math.random() - 0.5) * 1.5,
        size: (1 - t * 0.5) * (Math.random() * 1.4 + 0.55),
        brightness: (1 - t * 0.65) * (0.45 + Math.random() * 0.55),
        kind: "plume",
        phase: Math.random() * Math.PI * 2,
      });
    }

    // 3. Radiating 45-degree PCB traces on the base plane (y = S)
    const traces: TracePath[] = [];
    const pins = isDesktop ? 10 : 6;
    for (let side = 0; side < 4; side++) {
      for (let p = 0; p < pins; p++) {
        const offset = ((p / (pins - 1)) * 2 - 1) * (S * 0.84);
        const len1 = 0.25 + (p % 3) * 0.12;
        const len2 = 0.35 + ((p + 2) % 4) * 0.18;
        const jog = (p % 2 === 0 ? 1 : -1) * 0.16;
        const y = S;
        const pts: { x: number; y: number; z: number }[] = [];

        if (side === 0) {
          pts.push({ x: offset, y, z: -S });
          pts.push({ x: offset, y, z: -S - len1 });
          pts.push({ x: offset + jog, y, z: -S - len1 - 0.16 });
          pts.push({ x: offset + jog, y, z: -S - len1 - 0.16 - len2 });
        } else if (side === 1) {
          pts.push({ x: -S, y, z: offset });
          pts.push({ x: -S - len1, y, z: offset });
          pts.push({ x: -S - len1 - 0.16, y, z: offset + jog });
          pts.push({ x: -S - len1 - 0.16 - len2, y, z: offset + jog });
        } else if (side === 2) {
          pts.push({ x: offset, y, z: S });
          pts.push({ x: offset, y, z: S + len1 });
          pts.push({ x: offset + jog, y, z: S + len1 + 0.16 });
          pts.push({ x: offset + jog, y, z: S + len1 + 0.16 + len2 });
        } else {
          pts.push({ x: S, y, z: offset });
          pts.push({ x: S + len1, y, z: offset });
          pts.push({ x: S + len1 + 0.16, y, z: offset + jog });
          pts.push({ x: S + len1 + 0.16 + len2, y, z: offset + jog });
        }

        traces.push({
          points: pts,
          pulseOffset: Math.random(),
          speed: 0.005 + Math.random() * 0.006,
        });
      }
    }

    let width = 0;
    let height = 0;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const onMouseMove = (e: MouseEvent) => {
      if (!isDesktop) return;
      mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("mousemove", onMouseMove, { passive: true });

    const st = ScrollTrigger.create({
      trigger: "#hero",
      start: "top top",
      end: "bottom top",
      scrub: 4.2,
      onUpdate: (self) => {
        gsap.to(scrollRef, { current: self.progress, duration: 2.8, ease: "power1.out", overwrite: "auto" });
      },
    });

    let rafId = 0;
    let isVisible = true;
    const observer = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
    });
    observer.observe(canvas);

    let time = 0;
    const render = () => {
      rafId = requestAnimationFrame(render);
      if (!isVisible) return;

      if (!reducedMotion) time += 0.015;
      mouse.x += (mouse.tx - mouse.x) * 0.06;
      mouse.y += (mouse.ty - mouse.y) * 0.06;

      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, width, height);

      const scrollP = scrollRef.current;
      const cx = isDesktop ? width * 0.71 : width * 0.52;
      const cy = isDesktop ? height * 0.52 : height * 0.62;
      const scale = Math.min(width, height) * (isDesktop ? 0.34 : 0.24);

      const rotY = Math.PI / 4 + mouse.x * 0.18 + scrollP * 0.35;
      const rotX = 0.56 + mouse.y * 0.1 - scrollP * 0.15;

      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      const project = (x: number, y: number, z: number) => {
        const x1 = x * cosY - z * sinY;
        const z1 = z * cosY + x * sinY;
        const y2 = y * cosX - z1 * sinX;
        const z2 = z1 * cosX + y * sinX;
        const fov = 4.4;
        const p = fov / (fov + z2 + 2.4);
        return { sx: cx + x1 * scale * p, sy: cy + y2 * scale * p, p };
      };

      const fade = Math.max(0, 1 - scrollP * 1.15);

      // Soft warm bloom behind the silicon die
      if (fade > 0.02) {
        const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, scale * 1.4);
        glow.addColorStop(0, `rgba(229, 184, 105, ${0.16 * fade})`);
        glow.addColorStop(0.5, `rgba(229, 184, 105, ${0.04 * fade})`);
        glow.addColorStop(1, "rgba(6, 7, 9, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);
      }

      // Draw PCB traces first (underneath the solid cube)
      if (fade > 0.02) {
        ctx.lineWidth = 1;
        for (const trace of traces) {
          const proj = trace.points.map((pt) => project(pt.x, pt.y, pt.z));
          ctx.beginPath();
          proj.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.sx, pt.sy);
            else ctx.lineTo(pt.sx, pt.sy);
          });
          ctx.strokeStyle = `rgba(229, 184, 105, ${0.28 * fade})`;
          ctx.stroke();

          // Terminal pad dot
          const end = proj[proj.length - 1];
          ctx.beginPath();
          ctx.arc(end.sx, end.sy, 1.8, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(245, 206, 134, ${0.65 * fade})`;
          ctx.fill();

          // Traveling signal pulse
          const pulseT = (trace.pulseOffset + time * trace.speed * 16) % 1;
          const segF = pulseT * (proj.length - 1);
          const segI = Math.min(proj.length - 2, Math.floor(segF));
          const local = segF - segI;
          const px = proj[segI].sx + (proj[segI + 1].sx - proj[segI].sx) * local;
          const py = proj[segI].sy + (proj[segI + 1].sy - proj[segI].sy) * local;

          ctx.beginPath();
          ctx.arc(px, py, 2.3, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 232, 175, ${0.95 * fade})`;
          ctx.fill();
        }
      }

      // Solid dark obsidian core for the cube so it occludes background traces
      if (scrollP < 0.25) {
        const coreAlpha = Math.max(0, 1 - scrollP * 4);
        const faces = [
          [
            project(-S, -S, -S),
            project(S, -S, -S),
            project(S, -S, S),
            project(-S, -S, S),
          ],
          [
            project(-S, -S, -S),
            project(-S, -S, S),
            project(-S, S, S),
            project(-S, S, -S),
          ],
          [
            project(-S, -S, -S),
            project(S, -S, -S),
            project(S, S, -S),
            project(-S, S, -S),
          ],
        ];
        ctx.fillStyle = `rgba(8, 10, 14, ${0.94 * coreAlpha})`;
        for (const poly of faces) {
          ctx.beginPath();
          poly.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.sx, pt.sy);
            else ctx.lineTo(pt.sx, pt.sy);
          });
          ctx.closePath();
          ctx.fill();
        }
      }

      // Draw luminous dot-matrix silicon cube + gold plume
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        let x = d.x;
        let y = d.y;
        let z = d.z;

        if (d.kind === "plume") {
          x += Math.sin(time * 1.3 + d.phase) * 0.04;
          y += Math.cos(time * 1.1 + d.phase) * 0.04;
        }

        if (scrollP > 0.001) {
          const burst = scrollP * scrollP * 1.9;
          x += d.vx * burst;
          y += d.vy * burst;
          z += d.vz * burst;
        }

        const { sx, sy, p } = project(x, y, z);
        const alpha = d.brightness * Math.min(1, p * 1.2) * fade;
        const r = Math.max(0.7, d.size * p * 1.15);

        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fillStyle =
          d.kind === "cube"
            ? `rgba(255, 218, 148, ${alpha})`
            : `rgba(229, 184, 105, ${alpha * 0.85})`;
        ctx.fill();
      }
    };

    render();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouseMove);
      observer.disconnect();
      st.kill();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
