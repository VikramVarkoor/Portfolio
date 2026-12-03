"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ArrowDownRight, FileText } from "lucide-react";
import { CANCEL_AUTOSCROLL_EVENT } from "@/lib/scrollStore";

interface HeroProps {
  onOpenCV?: () => void;
}

interface DustParticle {
  ox: number;
  oy: number;
  tStart: number;
  tDur: number;
  r: number;
  g: number;
  b: number;
  sz: number;
  arcAmp: number;
}

const LETTER_CUTS: [string, string][] = [
  ["polygon(0% 0%, 62% 0%, 34% 100%, 0% 100%)", "polygon(60% 0%, 100% 0%, 100% 100%, 32% 100%)"],
  ["polygon(0% 0%, 100% 0%, 100% 44%, 0% 64%)", "polygon(0% 62%, 100% 42%, 100% 100%, 0% 100%)"],
  ["polygon(0% 0%, 46% 0%, 72% 100%, 0% 100%)", "polygon(44% 0%, 100% 0%, 100% 100%, 70% 100%)"],
  ["polygon(0% 0%, 100% 0%, 100% 58%, 0% 36%)", "polygon(0% 34%, 100% 56%, 100% 100%, 0% 100%)"],
  ["polygon(0% 0%, 74% 0%, 28% 100%, 0% 100%)", "polygon(72% 0%, 100% 0%, 100% 100%, 26% 100%)"],
  ["polygon(0% 0%, 100% 0%, 100% 32%, 0% 55%)", "polygon(0% 53%, 100% 30%, 100% 100%, 0% 100%)"],
];

function FracturedWord({ word, offset }: { word: string; offset: number }) {
  return (
    <span className="hero-reveal block" aria-label={word}>
      {word.split("").map((char, idx) => {
        const [clipA, clipB] = LETTER_CUTS[(idx + offset) % LETTER_CUTS.length];
        return (
          <span key={`${word}-${idx}`} className="relative inline-block">
            <span className="invisible select-none" aria-hidden="true">
              {char}
            </span>
            <span
              aria-hidden="true"
              data-weight="light"
              data-split="-1"
              data-kind="letter"
              data-char={char}
              className="hero-shard pointer-events-none absolute inset-0 inline-block will-change-transform"
              style={{ clipPath: clipA }}
            >
              {char}
            </span>
            <span
              aria-hidden="true"
              data-weight="light"
              data-split="1"
              data-kind="letter"
              data-char={char}
              className="hero-shard pointer-events-none absolute inset-0 inline-block will-change-transform"
              style={{ clipPath: clipB }}
            >
              {char}
            </span>
          </span>
        );
      })}
    </span>
  );
}

export default function Hero({ onOpenCV }: HeroProps) {
  const heroRef = useRef<HTMLElement | null>(null);
  const dustCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctaRef = useRef<HTMLAnchorElement | null>(null);
  const suckedRef = useRef(false);
  const playingForwardRef = useRef(false);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const scrollTimerRef = useRef<number | null>(null);
  const particlesRef = useRef<DustParticle[]>([]);
  const fxProxyRef = useRef({ centerPull: 0, charge: 0, burst: 0, time: 0 });

  useEffect(() => {
    const heroEl = heroRef.current;
    const canvas = dustCanvasRef.current;
    if (!heroEl || !canvas) return;

    const isDesktop = window.matchMedia("(min-width: 768px) and (pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const getLiveCore = () => {
      const live = (window as unknown as { __heroCoreScreen?: { x: number; y: number } })
        .__heroCoreScreen;
      if (live && Number.isFinite(live.x) && Number.isFinite(live.y)) {
        return live;
      }
      return { x: window.innerWidth * 0.69, y: window.innerHeight * 0.44 };
    };

    const clearDustCanvas = () => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };

    const renderDustAtTime = (t: number) => {
      const ctx = canvas.getContext("2d");
      const pts = particlesRef.current;
      if (!ctx || !pts.length) return;

      const dpr = 1;
      const W = window.innerWidth;
      const H = window.innerHeight;
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      if (t <= 0.04 || t >= 2.4) return;

      const core = getLiveCore();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";

      // Streamlined single-direction gravitational curve into the live 3D core
      const evalPos = (p: DustParticle, u: number): [number, number] => {
        const easeIn = u * u * (0.35 + 0.65 * u);
        const dx = core.x - p.ox;
        const dy = core.y - p.oy;
        const dist = Math.hypot(dx, dy) + 1e-4;
        // Perpendicular vector pointing gently along one cohesive flow curve
        const px = -dy / dist;
        const py = dx / dist;
        const curve = Math.sin(u * Math.PI) * p.arcAmp * (1 - u * 0.65);
        return [p.ox + dx * easeIn + px * curve, p.oy + dy * easeIn + py * curve];
      };

      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const raw = (t - p.tStart) / p.tDur;
        if (raw <= 0 || raw >= 1) continue;

        const [x, y] = evalPos(p, raw);
        const fadeIn = Math.min(1, raw / 0.12);
        const fadeOut = Math.min(1, (1 - raw) / 0.14);
        const alpha = fadeIn * fadeOut * (0.55 + 0.45 * raw);

        // Sleek comet streak only as particle accelerates toward the core
        const tailLen = 0.015 + raw * raw * 0.055;
        const prevU = Math.max(0, raw - tailLen);
        const [px, py] = evalPos(p, prevU);

        ctx.strokeStyle = `rgba(${p.r},${p.g},${p.b},${(alpha * 0.45).toFixed(3)})`;
        ctx.lineWidth = p.sz * (0.65 + raw * 0.4);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(x, y);
        ctx.stroke();

        ctx.fillStyle = `rgba(${p.r},${p.g},${p.b},${Math.min(1, alpha * 0.95).toFixed(3)})`;
        const d = p.sz * (1.05 - raw * 0.35);
        ctx.fillRect(x - d * 0.5, y - d * 0.5, d, d);
      }
    };

    const emitFx = () => {
      renderDustAtTime(fxProxyRef.current.time);
      window.dispatchEvent(
        new CustomEvent("hero-transition-state", {
          detail: {
            centerPull: fxProxyRef.current.centerPull,
            charge: fxProxyRef.current.charge,
            burst: fxProxyRef.current.burst,
          },
        })
      );
    };

    const hardResetHero = () => {
      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
        scrollTimerRef.current = null;
      }
      if (tlRef.current) {
        tlRef.current.kill();
        tlRef.current = null;
      }
      const shards = Array.from(document.querySelectorAll<HTMLElement>("#hero .hero-shard, [data-hero-ticker]"));
      gsap.set(shards, { clearProps: "transform,opacity,filter" });
      particlesRef.current = [];
      clearDustCanvas();
      fxProxyRef.current = { centerPull: 0, charge: 0, burst: 0, time: 0 };
      emitFx();
      suckedRef.current = false;
      playingForwardRef.current = false;
    };

    const ctx = gsap.context(() => {
      if (reduced) {
        gsap.set(".hero-reveal", { opacity: 1, y: 0, clearProps: "filter" });
        return;
      }

      gsap.fromTo(
        ".hero-reveal",
        { opacity: 0, y: 26, filter: "blur(12px)" },
        {
          opacity: 1,
          y: 0,
          duration: 1.30,
          stagger: 0.09,
          ease: "power3.out",
          clearProps: "filter",
        }
      );
    }, heroEl);

    const buildSuctionTimeline = () => {
      if (tlRef.current) {
        tlRef.current.kill();
        tlRef.current = null;
      }

      const shards = Array.from(document.querySelectorAll<HTMLElement>("#hero .hero-shard, [data-hero-ticker]"));
      if (!shards.length) return null;

      gsap.set(shards, {
        x: 0,
        y: 0,
        rotation: 0,
        scale: 1,
        skewX: 0,
        opacity: 1,
        });
      fxProxyRef.current = { centerPull: 0, charge: 0, burst: 0, time: 0 };

      const core = getLiveCore();
      const maxDist = Math.max(1, window.innerWidth * 0.72);

      const off = document.createElement("canvas");
      const offCtx = off.getContext("2d", { willReadFrequently: true });
      const newParticles: DustParticle[] = [];

      const tl = gsap.timeline({ paused: true, onUpdate: emitFx });

      // Master clock (3.0s)
      tl.to(fxProxyRef.current, { time: 3.0, duration: 3.0, ease: "none" }, 0);

      // Simultaneous: 3D gyro immediately begins gliding to center as it eats the Hero
      tl.to(
        fxProxyRef.current,
        { centerPull: 1, duration: 1.85, ease: "power2.inOut" },
        0.05
      );

      shards.forEach((el, i) => {
        const rect = el.getBoundingClientRect();
        if (rect.width < 1 || rect.height < 1) return;

        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = core.x - cx;
        const dy = core.y - cy;
        const dist = Math.hypot(dx, dy) + 1e-4;
        const pullUx = dx / dist;
        const pullUy = dy / dist;

        const weight = el.dataset.weight || "medium";
        const splitDir = Number(el.dataset.split || 0);
        const kind = el.dataset.kind || "block";

        const seed = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
        const rand = seed - Math.floor(seed);

        // Right-to-left erosion wave (pieces closest to the core crack & vaporize first)
        const weightDelay = weight === "heavy" ? 0.16 : weight === "medium" ? 0.08 : 0;
        const distDelay = (dist / maxDist) * 0.62;
        const startAt = Math.min(0.82, 0.04 + distDelay + weightDelay + rand * 0.05);

        // Seamless fracture-into-dust: pull slightly toward core along fracture line while eroding
        const crackX = pullUx * (12 + rand * 10) + splitDir * 5;
        const crackY = pullUy * (10 + rand * 8) - splitDir * 4;
        const crackRot = splitDir !== 0 ? splitDir * (4 + rand * 6) : (rand - 0.5) * 6;

        tl.to(
          el,
          {
            x: crackX,
            y: crackY,
            rotation: crackRot,
            opacity: 0,
            duration: 0.82,
            ease: "power2.in",
          },
          startAt
        );

        const palette: [number, number, number] =
          el.dataset.tone === "gold"
            ? [255, 196, 90]
            : el.dataset.tone === "cyan"
              ? [110, 225, 255]
              : el.dataset.tone === "muted"
                ? [168, 178, 196]
                : [244, 245, 247];

        if (kind === "letter" && offCtx && el.dataset.char) {
          const style = window.getComputedStyle(el);
          const cw = Math.max(8, Math.ceil(rect.width));
          const ch = Math.max(8, Math.ceil(rect.height));
          off.width = cw;
          off.height = ch;
          offCtx.clearRect(0, 0, cw, ch);
          offCtx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
          offCtx.fillStyle = "#ffffff";
          offCtx.textBaseline = "top";
          offCtx.fillText(el.dataset.char, 0, 0);

          const img = offCtx.getImageData(0, 0, cw, ch).data;
          const step = 6;
          for (let py = 0; py < ch; py += step) {
            for (let px = 0; px < cw; px += step) {
              const alpha = img[(py * cw + px) * 4 + 3];
              if (alpha < 110) continue;
              const isRightHalf = px / cw > 0.5 + (py / ch - 0.5) * 0.35;
              if ((splitDir < 0 && isRightHalf) || (splitDir > 0 && !isRightHalf)) continue;
              if (Math.random() > 0.48) continue;

              const rightBias = 1 - px / cw;
              const isGoldTint = Math.random() < 0.35;
              newParticles.push({
                ox: rect.left + px + crackX * 0.45,
                oy: rect.top + py + crackY * 0.45,
                tStart: startAt + 0.05 + rightBias * 0.14 + Math.random() * 0.08,
                tDur: 0.72 + Math.random() * 0.36,
                r: isGoldTint ? 255 : palette[0],
                g: isGoldTint ? 198 : palette[1],
                b: isGoldTint ? 95 : palette[2],
                sz: 1.0 + Math.random() * 1.1,
                arcAmp: 22 + Math.random() * 44,
              });
            }
          }
        } else {
          const area = rect.width * rect.height;
          const count = Math.max(24, Math.min(55, Math.round(area / 120)));
          for (let k = 0; k < count; k++) {
            const rx = Math.random() * rect.width;
            const ry = Math.random() * rect.height;
            const rightBias = 1 - rx / Math.max(1, rect.width);
            const goldMix = Math.random() < 0.4;
            newParticles.push({
              ox: rect.left + rx + crackX * 0.45,
              oy: rect.top + ry + crackY * 0.45,
              tStart: startAt + 0.05 + rightBias * 0.16 + Math.random() * 0.08,
              tDur: 0.74 + Math.random() * 0.36,
              r: goldMix ? 255 : palette[0],
              g: goldMix ? 196 : palette[1],
              b: goldMix ? 90 : palette[2],
              sz: 0.95 + Math.random() * 1.05,
              arcAmp: 20 + Math.random() * 42,
            });
          }
        }
      });

      particlesRef.current = newParticles;

      // Charge & flare bright at dead center (1.80s -> 2.35s)
      tl.to(
        fxProxyRef.current,
        { charge: 1, duration: 1.05, ease: "power2.in" },
        1.8
      );

      // Burst & disperse into Selected Work Signal Wave (2.30s -> 3.00s)
      tl.to(
        fxProxyRef.current,
        { charge: 0, burst: 1, duration: 1.20, ease: "power3.out" },
        2.3
      );

      tlRef.current = tl;
      return tl;
    };

    const triggerSuction = () => {
      if (playingForwardRef.current || suckedRef.current) return;
      const tl = buildSuctionTimeline();
      if (!tl) return;

      playingForwardRef.current = true;
      suckedRef.current = true;

      tl.eventCallback("onComplete", () => {
        tl.pause(tl.duration());
        playingForwardRef.current = false;
      });

      tl.play(0);

      scrollTimerRef.current = window.setTimeout(() => {
        const workEl = document.getElementById("work");
        if (workEl) {
          workEl.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 2350);
    };

    const onWheel = (e: WheelEvent) => {
      if (!isDesktop || reduced) return;
      if (playingForwardRef.current) {
        e.preventDefault();
        if (fxProxyRef.current.time < 2.25) window.scrollTo(0, 0);
        return;
      }
      if (window.scrollY <= 120 && e.deltaY > 1 && !suckedRef.current) {
        e.preventDefault();
        window.scrollTo(0, 0);
        triggerSuction();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!isDesktop || reduced) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement | null)?.isContentEditable) {
        return;
      }
      const isDownKey = e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey);
      if (!isDownKey) return;

      if (playingForwardRef.current) {
        e.preventDefault();
        return;
      }
      if (window.scrollY < 90 && !suckedRef.current) {
        e.preventDefault();
        triggerSuction();
      }
    };

    const onScroll = () => {
      if (!isDesktop || reduced || playingForwardRef.current) return;

      if (window.scrollY <= 8) {
        hardResetHero();
        return;
      }

      const tl = tlRef.current;
      if (!suckedRef.current || !tl) return;

      const scrubRange = Math.max(1, window.innerHeight * 0.85);
      const p = Math.max(0, Math.min(1, window.scrollY / scrubRange));
      tl.pause().progress(p);
    };

    if (isDesktop && !reduced) {
      window.addEventListener("wheel", onWheel, { passive: false });
      window.addEventListener("keydown", onKeyDown, { passive: false });
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    const cta = ctaRef.current;
    const handleCtaClick = (e: MouseEvent) => {
      if (!isDesktop || reduced || suckedRef.current) return;
      e.preventDefault();
      triggerSuction();
    };

    const handleMove = (e: MouseEvent) => {
      if (!cta || !isDesktop || suckedRef.current) return;
      const rect = cta.getBoundingClientRect();
      const x = (e.clientX - rect.left - rect.width / 2) * 0.18;
      const y = (e.clientY - rect.top - rect.height / 2) * 0.18;
      gsap.to(cta, { x, y, duration: 0.80, ease: "power3.out" });
    };

    const handleLeave = () => {
      if (!cta || suckedRef.current) return;
      gsap.to(cta, { x: 0, y: 0, duration: 0.90, ease: "power3.out" });
    };

    if (cta && isDesktop) {
      cta.addEventListener("click", handleCtaClick);
      cta.addEventListener("mousemove", handleMove);
      cta.addEventListener("mouseleave", handleLeave);
    }

    const onCancelAutoScroll = () => {
      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
        scrollTimerRef.current = null;
      }
      if (playingForwardRef.current) {
        hardResetHero();
      }
    };

    window.addEventListener(CANCEL_AUTOSCROLL_EVENT, onCancelAutoScroll);

    return () => {
      ctx.revert();
      clearDustCanvas();
      if (scrollTimerRef.current !== null) window.clearTimeout(scrollTimerRef.current);
      if (tlRef.current) tlRef.current.kill();
      window.removeEventListener(CANCEL_AUTOSCROLL_EVENT, onCancelAutoScroll);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll);
      if (cta && isDesktop) {
        cta.removeEventListener("click", handleCtaClick);
        cta.removeEventListener("mousemove", handleMove);
        cta.removeEventListener("mouseleave", handleLeave);
      }
    };
  }, []);

  return (
    <section
      id="hero"
      ref={heroRef}
      className="relative z-10 flex min-h-[100svh] w-full items-center overflow-hidden px-6 pt-28 pb-16"
    >
      <canvas
        ref={dustCanvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-20 h-screen w-screen"
      />

      <div className="relative z-10 mx-auto w-full max-w-5xl">
        <div className="max-w-2xl">
          <div
            data-weight="heavy"
            data-tone="gold"
            className="hero-reveal hero-shard mb-6 inline-flex max-w-full items-center gap-2.5 rounded-2xl border border-white/15 bg-[#0C0E13]/75 px-3.5 py-1.5 backdrop-blur-md will-change-transform sm:rounded-full"
          >
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#E5B869] shadow-[0_0_8px_#E5B869]" />
            <span className="font-mono-tech text-[10px] leading-snug tracking-[0.08em] text-[#8A909E] sm:text-[11px] sm:tracking-[0.14em]">
              DUBAI, UAE // MSc AI (HERIOT-WATT) &middot; BSc EE (AUD)
            </span>
          </div>

          <h1 className="font-display text-[clamp(2.75rem,8.5vw,6.4rem)] font-bold leading-[0.93] text-[#F4F5F7]">
            <FracturedWord word="VIKRAM" offset={0} />
            <FracturedWord word="VARKOOR" offset={3} />
          </h1>

          <p className="hero-reveal mt-6 max-w-xl text-base leading-relaxed text-[#8A909E] sm:text-lg">
            <span data-weight="medium" data-tone="muted" className="hero-shard inline-block will-change-transform">
              Engineering systems
            </span>{" "}
            <span data-weight="medium" data-tone="muted" className="hero-shard inline-block will-change-transform">
              that replace slow,
            </span>{" "}
            <span data-weight="medium" data-tone="muted" className="hero-shard inline-block will-change-transform">
              expensive workflows—from
            </span>{" "}
            <span
              data-weight="medium"
              data-tone="white"
              className="hero-shard inline-block text-[#F4F5F7] will-change-transform"
            >
              17-second FPGA
            </span>{" "}
            <span
              data-weight="medium"
              data-tone="white"
              className="hero-shard inline-block text-[#F4F5F7] will-change-transform"
            >
              medical screening
            </span>{" "}
            <span data-weight="medium" data-tone="muted" className="hero-shard inline-block will-change-transform">
              to
            </span>{" "}
            <span
              data-weight="medium"
              data-tone="white"
              className="hero-shard inline-block text-[#F4F5F7] will-change-transform"
            >
              leak-guarded forecasting
            </span>{" "}
            <span data-weight="medium" data-tone="muted" className="hero-shard inline-block will-change-transform">
              and
            </span>{" "}
            <span
              data-weight="medium"
              data-tone="white"
              className="hero-shard inline-block text-[#F4F5F7] will-change-transform"
            >
              grounded AI tooling.
            </span>
          </p>

          <div className="hero-reveal mt-9 flex flex-wrap items-center gap-4">
            <a
              ref={ctaRef}
              href="#work"
              data-weight="heavy"
              data-tone="white"
              className="hero-shard inline-flex items-center gap-2 rounded-full bg-[#F4F5F7] px-6 py-3 text-sm font-semibold text-[#060709] transition-colors hover:bg-[#E5B869] will-change-transform"
            >
              <span>Inspect Systems</span>
              <ArrowDownRight className="h-4 w-4" />
            </a>

            <button
              type="button"
              onClick={onOpenCV}
              data-weight="heavy"
              data-tone="muted"
              className="hero-shard inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0C0E13]/80 px-6 py-3 text-sm font-medium text-[#F4F5F7] backdrop-blur-md transition-colors hover:border-white/30 hover:bg-white/5 will-change-transform"
            >
              <FileText className="h-4 w-4 text-[#8A909E]" />
              <span>Resume / CV</span>
            </button>
          </div>

          <div className="hero-reveal mt-12 flex flex-wrap items-center gap-3">
            <div
              data-weight="heavy"
              data-tone="gold"
              className="hero-shard hero-obsidian-card inline-flex items-center gap-2.5 rounded-full px-4 py-2 will-change-transform"
            >
              <span className="font-mono-tech text-sm font-semibold text-[#E5B869]">17s</span>
              <span className="text-xs text-[#8A909E]">$269 FPGA Inference</span>
            </div>
            <div
              data-weight="heavy"
              data-tone="cyan"
              className="hero-shard hero-obsidian-card inline-flex items-center gap-2.5 rounded-full px-4 py-2 will-change-transform"
            >
              <span className="font-mono-tech text-sm font-semibold text-[#38BDF8]">-44.3%</span>
              <span className="text-xs text-[#8A909E]">EU Grid Forecast MAE</span>
            </div>
            <div
              data-weight="heavy"
              data-tone="gold"
              className="hero-shard hero-obsidian-card inline-flex items-center gap-2.5 rounded-full px-4 py-2 will-change-transform"
            >
              <span className="font-mono-tech text-sm font-semibold text-[#E5B869]">&lt;80MB</span>
              <span className="text-xs text-[#8A909E]">ONNX RAG Engine</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
