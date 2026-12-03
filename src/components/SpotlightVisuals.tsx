"use client";

export function SpotlightVisual({ slug }: { slug: string }) {
  switch (slug) {
    case "synapse-pl":
      return (
        <div className="relative flex h-44 w-full flex-col justify-between overflow-hidden rounded-xl border border-white/[0.08] bg-[#060709]/85 p-4">
          <div className="flex items-center justify-between font-mono-tech text-[10px] text-[#8A909E]">
            <span>ZYNQ-7020 // AXI4-STREAM DMA</span>
            <span className="text-[#E5B869]">100 MHz</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            {[
              { label: "MRI ROI", sub: "2x2x2", active: false },
              { label: "3D GLCM", sub: "1.32s HLS", active: true },
              { label: "AXI4-DMA", sub: "252 Feat", active: false },
              { label: "ARM PS", sub: "AUC 0.903", active: false },
            ].map((node, idx) => (
              <div key={node.label} className="flex flex-1 items-center gap-1.5">
                <div
                  className={`w-full rounded-lg border px-2 py-2.5 text-center ${
                    node.active
                      ? "border-[#E5B869]/60 bg-[#E5B869]/15 shadow-[0_0_24px_rgba(229,184,105,0.18)]"
                      : "border-white/10 bg-[#0C0E13]"
                  }`}
                >
                  <div className={`font-mono-tech text-[10px] font-semibold ${node.active ? "text-[#E5B869]" : "text-[#F4F5F7]"}`}>
                    {node.label}
                  </div>
                  <div className="mt-0.5 font-mono-tech text-[9px] text-[#8A909E]">{node.sub}</div>
                </div>
                {idx < 3 && <span className="font-mono-tech text-[10px] text-[#E5B869]/70">&rarr;</span>}
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between font-mono-tech text-[10px] text-[#8A909E]">
            <span>LUT 13% // DSP 22%</span>
            <span className="text-[#38BDF8]">VIDEO DEMO INCLUDED</span>
          </div>
        </div>
      );

    case "forecast-harness":
      return (
        <div className="relative h-44 w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#060709]/85 p-4">
          <div className="flex items-center justify-between font-mono-tech text-[10px] text-[#8A909E]">
            <span>HELD-OUT GUARD // 94 PYTEST</span>
            <span className="text-[#E5B869]">28 DAYS</span>
          </div>
          <svg viewBox="0 0 320 110" className="mt-2 h-28 w-full overflow-visible" aria-hidden="true">
            <rect x="205" y="10" width="110" height="90" fill="rgba(229, 184, 105, 0.08)" />
            <line x1="205" y1="10" x2="205" y2="100" stroke="#E5B869" strokeWidth="1.2" strokeDasharray="3 3" />
            <path
              d="M 8 78 L 45 64 L 82 70 L 120 46 L 160 54 L 205 38 L 245 48 L 285 30 L 312 36"
              fill="none"
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="1.5"
            />
            <path
              d="M 8 80 L 45 66 L 82 68 L 120 48 L 160 52 L 205 40 L 245 45 L 285 33 L 312 38"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        </div>
      );

    case "paperchat":
      return (
        <div className="relative flex h-44 w-full flex-col justify-between overflow-hidden rounded-xl border border-white/[0.08] bg-[#060709]/85 p-4">
          <div className="flex items-center justify-between font-mono-tech text-[10px] text-[#8A909E]">
            <span>ONNX FASTEMBED // 384-DIM</span>
            <span className="text-[#38BDF8]">&lt;80MB RAM</span>
          </div>
          <div className="grid grid-cols-12 gap-2.5">
            <div className="col-span-5 space-y-1.5 rounded-lg border border-[#38BDF8]/30 bg-[#38BDF8]/[0.07] p-2.5">
              <div className="font-mono-tech text-[9px] text-[#38BDF8]">SOURCE SPAN #04</div>
              <div className="h-1.5 w-full rounded bg-white/25" />
              <div className="h-1.5 w-4/5 rounded bg-white/15" />
              <div className="h-1.5 w-3/5 rounded bg-[#38BDF8]/45" />
            </div>
            <div className="col-span-7 flex flex-col justify-center rounded-lg border border-white/10 bg-[#0C0E13] p-2.5">
              <p className="text-[11px] leading-relaxed text-[#F4F5F7]/90">
                Streams at 800 tok/s via Groq{" "}
                <span className="rounded bg-[#38BDF8]/20 px-1 font-mono-tech text-[10px] text-[#38BDF8]">[1]</span>{" "}
                at $0 hosting cost{" "}
                <span className="rounded bg-[#E5B869]/20 px-1 font-mono-tech text-[10px] text-[#E5B869]">[2]</span>
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between font-mono-tech text-[10px] text-[#8A909E]">
            <span>500MB &rarr; 80MB OPTIMIZATION</span>
            <span className="text-[#E5B869]">LIVE + DEMO</span>
          </div>
        </div>
      );

    case "lumen":
    default:
      return (
        <div className="relative flex h-44 w-full flex-col justify-between overflow-hidden rounded-xl border border-white/[0.08] bg-[#060709]/85 p-4">
          <div className="flex items-center justify-between font-mono-tech text-[10px] text-[#8A909E]">
            <span>PARALLEL SSE // PROMISE.ALL</span>
            <span className="text-[#E5B869]">JUDGE AGENT</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { name: "Llama 3.3", score: "9.2", color: "text-[#38BDF8]" },
              { name: "Qwen 3", score: "8.9", color: "text-[#E5B869]" },
              { name: "Kimi K2", score: "9.1", color: "text-[#38BDF8]" },
            ].map((m) => (
              <div key={m.name} className="rounded-lg border border-white/10 bg-[#0C0E13] p-2.5 text-center">
                <div className="font-mono-tech text-[10px] text-[#F4F5F7]">{m.name}</div>
                <div className={`font-mono-tech mt-1 text-sm font-bold ${m.color}`}>{m.score}</div>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between font-mono-tech text-[10px] text-[#8A909E]">
            <span>JACCARD AGREEMENT SYNTHESIS</span>
            <span className="text-[#38BDF8]">LIVE + DEMO</span>
          </div>
        </div>
      );
  }
}
