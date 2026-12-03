"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import HalionChipStage from "./HalionChipStage";

gsap.registerPlugin(ScrollTrigger);

export default function ProjectBreakdown({ slug }: { slug: string }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (slug === "synapse-pl" || !containerRef.current) return;

    const st = ScrollTrigger.create({
      trigger: containerRef.current,
      start: "top 80%",
      end: "bottom 40%",
      scrub: 4.2,
      onUpdate: (self) => setProgress(self.progress),
    });

    return () => st.kill();
  }, [slug]);

  if (slug === "synapse-pl") {
    return <HalionChipStage />;
  }

  if (slug === "forecast-harness") {
    const dashOffset = Math.max(0, 420 * (1 - progress));
    const laserX = 40 + progress * 340;
    return (
      <div ref={containerRef} className="obsidian-card my-12 overflow-hidden rounded-3xl p-6 sm:p-10">
        <div className="mb-6 flex items-center justify-between font-mono-tech text-xs">
          <span className="tracking-[0.14em] text-[#E5B869]">
            TEMPORAL LEAK-GUARD // SCROLL-SCRUBBED BACKTEST
          </span>
          <span className="text-[#38BDF8]">94 PYTEST CHECKS</span>
        </div>

        <div className="relative rounded-2xl border border-white/10 bg-[#050608] p-6">
          <svg viewBox="0 0 420 150" className="h-44 w-full overflow-visible">
            {/* Holdout region */}
            <rect x="260" y="10" width="140" height="125" fill="rgba(229,184,105,0.08)" />
            <line x1="260" y1="10" x2="260" y2="135" stroke="#E5B869" strokeWidth="1.5" strokeDasharray="4 4" />
            <text x="268" y="24" fill="#E5B869" fontSize="9" fontFamily="monospace">
              28-DAY LOCKED HOLDOUT
            </text>

            {/* Baseline curve */}
            <path
              d="M 20 110 L 80 92 L 140 100 L 200 72 L 260 80 L 320 62 L 390 74"
              fill="none"
              stroke="rgba(255,255,255,0.2)"
              strokeWidth="1.8"
            />

            {/* Animated LightGBM curve drawn by scroll */}
            <path
              d="M 20 112 L 80 86 L 140 94 L 200 58 L 260 66 L 320 40 L 390 48"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeDasharray="420"
              strokeDashoffset={dashOffset}
            />

            {/* Scanning laser line */}
            <line
              x1={laserX}
              y1="8"
              x2={laserX}
              y2="138"
              stroke="#38BDF8"
              strokeWidth="1.5"
              opacity={0.75}
            />
          </svg>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-[#0C0E13] p-4">
              <div className="font-mono-tech text-[10px] text-[#8A909E]">NYC TAXI (30 ZONES)</div>
              <div className="font-mono-tech mt-1 text-2xl font-bold text-[#38BDF8]">
                -{(13.7 * Math.min(1, progress * 1.4)).toFixed(1)}% MAE
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0C0E13] p-4">
              <div className="font-mono-tech text-[10px] text-[#8A909E]">EU POWER GRIDS (10)</div>
              <div className="font-mono-tech mt-1 text-2xl font-bold text-[#E5B869]">
                -{(44.3 * Math.min(1, progress * 1.4)).toFixed(1)}% MAE
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0C0E13] p-4">
              <div className="font-mono-tech text-[10px] text-[#8A909E]">PLANTED LEAK TEST</div>
              <div className="font-mono-tech mt-1 text-2xl font-bold text-[#F4F5F7]">
                {progress > 0.45 ? "BLOCKED" : "SCANNING"}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (slug === "paperchat") {
    const ramMB = Math.round(500 - 420 * Math.min(1, progress * 1.3));
    return (
      <div ref={containerRef} className="obsidian-card my-12 overflow-hidden rounded-3xl p-6 sm:p-10">
        <div className="mb-6 flex items-center justify-between font-mono-tech text-xs">
          <span className="tracking-[0.14em] text-[#38BDF8]">
            MEMORY COMPRESSION PIPELINE // SCROLL TO TRACE
          </span>
          <span className="text-[#E5B869]">PYTORCH &rarr; ONNX FASTEMBED</span>
        </div>

        <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-[#060709] p-5">
            <div className="font-mono-tech text-[10px] text-[#8A909E]">01 // RAM FOOTPRINT</div>
            <div className="font-mono-tech mt-2 text-3xl font-bold text-[#38BDF8]">{ramMB} MB</div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] to-[#E5B869]"
                style={{ width: `${Math.max(16, (ramMB / 500) * 100)}%` }}
              />
            </div>
            <p className="mt-3 text-xs text-[#8A909E]">
              Stripped PyTorch + ChromaDB down to ONNX + NumPy cosine similarity.
            </p>
          </div>

          <div className="rounded-2xl border border-[#38BDF8]/35 bg-[#38BDF8]/[0.06] p-5">
            <div className="font-mono-tech text-[10px] text-[#38BDF8]">02 // BATCHED INDEXING</div>
            <div className="font-mono-tech mt-2 text-3xl font-bold text-[#F4F5F7]">384-Dim</div>
            <p className="mt-3 text-xs text-[#8A909E]">
              8-chunk rolling batches prevent OOM spikes on Render&apos;s free tier.
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5B869]/35 bg-[#E5B869]/[0.06] p-5">
            <div className="font-mono-tech text-[10px] text-[#E5B869]">03 // GROQ SSE STREAM</div>
            <div className="font-mono-tech mt-2 text-3xl font-bold text-[#E5B869]">
              {Math.round(800 * Math.min(1, progress * 1.4))} t/s
            </div>
            <p className="mt-3 text-xs text-[#8A909E]">
              Every claim binds to its source paragraph with zero black-box hallucinations.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (slug === "lumen") {
    const score = Math.round(92 * Math.min(1, progress * 1.4));
    return (
      <div ref={containerRef} className="obsidian-card my-12 overflow-hidden rounded-3xl p-6 sm:p-10">
        <div className="mb-6 flex items-center justify-between font-mono-tech text-xs">
          <span className="tracking-[0.14em] text-[#E5B869]">
            PARALLEL 3-MODEL CONSENSUS // SCROLL TO CONVERGE
          </span>
          <span className="text-[#38BDF8]">PROMISE.ALL SSE</span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          {[
            { name: "Llama 3.3 70B", color: "text-[#38BDF8]" },
            { name: "Qwen 3 32B", color: "text-[#E5B869]" },
            { name: "Kimi K2", color: "text-[#38BDF8]" },
          ].map((m, idx) => (
            <div
              key={m.name}
              className="rounded-2xl border border-white/10 bg-[#060709] p-5 transition-transform duration-[800ms]"
              style={{
                transform: `translateY(${(1 - Math.min(1, progress * 1.3)) * (18 + idx * 8)}px)`,
              }}
            >
              <div className="font-mono-tech text-[10px] text-[#8A909E]">WORKER 0{idx + 1}</div>
              <div className={`font-display mt-2 text-lg font-semibold ${m.color}`}>{m.name}</div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-[#38BDF8]"
                  style={{ width: `${Math.min(100, progress * 140)}%` }}
                />
              </div>
            </div>
          ))}

          <div className="rounded-2xl border border-[#E5B869]/55 bg-[#E5B869]/10 p-5 shadow-[0_0_30px_rgba(229,184,105,0.12)]">
            <div className="font-mono-tech text-[10px] text-[#E5B869]">JUDGE SYNTHESIS</div>
            <div className="font-mono-tech mt-2 text-3xl font-bold text-[#F4F5F7]">{score}%</div>
            <p className="mt-2 text-xs text-[#8A909E]">
              Jaccard agreement score + unified reconciled answer.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
