"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import AgenticHeroBuild from "@/components/motion/AgenticHeroBuild";
import AsciiVolumetricHero from "@/components/motion/AsciiVolumetricHero";
import ViewportClipReveal from "@/components/motion/ViewportClipReveal";
import SynapseExplodedStack from "@/components/motion/SynapseExplodedStack";
import PaperChatAtomizerLab from "@/components/motion/PaperChatAtomizerLab";
import PaperChatMacroRipLab from "@/components/motion/PaperChatMacroRipLab";

export default function MotionLabPage() {
  return (
    <main className="min-h-screen w-full bg-[#060709] text-[#F4F5F7]">
      {/* Compact top navigation bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-6 py-4 sm:px-10">
        <div className="flex items-center gap-3">
          <span className="h-2 w-2 rounded-full bg-[#E5B869] shadow-[0_0_8px_#E5B869]" />
          <span className="font-mono-tech text-xs tracking-[0.14em] text-[#F4F5F7]">
            DEV // OBSIDIAN SILICON MOTION LAB
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="#paperchat-option-a"
            className="rounded-full border border-[#38BDF8]/35 bg-[#0C0E13] px-3 py-1 font-mono-tech text-[11px] text-[#38BDF8] transition-colors hover:border-[#38BDF8]"
          >
            06 Option A
          </a>
          <a
            href="#paperchat-option-b"
            className="rounded-full border border-[#E5B869]/35 bg-[#0C0E13] px-3 py-1 font-mono-tech text-[11px] text-[#E5B869] transition-colors hover:border-[#E5B869]"
          >
            07 Option B
          </a>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0C0E13] px-4 py-1.5 font-mono-tech text-xs text-[#F4F5F7] transition-colors hover:border-white/35"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Portfolio</span>
          </Link>
        </div>
      </div>

      {/* 01 / AGENTIC BUILD */}
      <section className="flex min-h-screen w-full flex-col border-b border-white/10">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-3.5 sm:px-10">
          <span className="font-mono-tech text-xs tracking-[0.14em] text-[#38BDF8]">
            01 / AGENTIC BUILD
          </span>
          <span className="font-mono-tech text-[11px] text-[#8A909E]">
            MULTIPLAYER WIREFRAME SWARM · 7 CURSORS
          </span>
        </div>
        <div className="flex-1">
          <AgenticHeroBuild className="min-h-[calc(100vh-48px)]" />
        </div>
      </section>

      {/* 02 / VOLUMETRIC ASCII */}
      <section className="flex min-h-screen w-full flex-col border-b border-white/10">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-3.5 sm:px-10">
          <span className="font-mono-tech text-xs tracking-[0.14em] text-[#E5B869]">
            02 / VOLUMETRIC ASCII
          </span>
          <span className="font-mono-tech text-[11px] text-[#8A909E]">
            HIGH-CONTRAST 3D SILHOUETTE · EXPLOSIVE DISPERSION
          </span>
        </div>
        <div className="flex-1">
          <AsciiVolumetricHero className="h-[calc(100vh-48px)] min-h-[640px]" />
        </div>
      </section>

      {/* 03 / VIEWPORT CLIP-PATH */}
      <section className="flex min-h-screen w-full flex-col border-b border-white/10">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-3.5 sm:px-10">
          <span className="font-mono-tech text-xs tracking-[0.14em] text-[#38BDF8]">
            03 / VIEWPORT CLIP-PATH
          </span>
          <span className="font-mono-tech text-[11px] text-[#8A909E]">
            SLIT CURTAIN TEAR · SCALE 1.28 → 1.0
          </span>
        </div>
        <div className="flex-1">
          <ViewportClipReveal
            posterSrc="/synapse-demo-poster.jpg"
            eyebrow="01 / SYNAPSE.PL · ARTIX-7 FPGA"
            headline="We build silicon-speed systems"
            subline="17-second medical screening inference at $269 BOM"
            className="h-[calc(100vh-48px)] min-h-[640px]"
          />
        </div>
      </section>

      {/* 04 / SYNAPSE.PL EXPLODED STACK */}
      <section className="flex w-full flex-col border-b border-white/10">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-3.5 sm:px-10">
          <span className="font-mono-tech text-xs tracking-[0.14em] text-[#E5B869]">
            04 / SYNAPSE.PL EXPLODED STACK
          </span>
          <span className="font-mono-tech text-[11px] text-[#8A909E]">
            2.5D ISOMETRIC SCROLL · 4-LAYER ZYNQ-7020 DISMANTLE
          </span>
        </div>
        <SynapseExplodedStack />
      </section>

      {/* 06 / PAPERCHAT OPTION A : OPTICAL PDF ATOMIZER */}
      <section id="paperchat-option-a" className="flex w-full flex-col border-b border-white/10">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-3.5 sm:px-10">
          <span className="font-mono-tech text-xs tracking-[0.14em] text-[#38BDF8]">
            06 / PAPERCHAT OPTION A : OPTICAL PDF ATOMIZER
          </span>
          <span className="font-mono-tech text-[11px] text-[#8A909E]">
            2,200 MICRO-PARTICLES · LASER ATOMIZATION · GOLDEN CONDENSATION
          </span>
        </div>
        <PaperChatAtomizerLab />
      </section>

      {/* 07 / PAPERCHAT OPTION B : MACRO UI RIP & STITCH */}
      <section id="paperchat-option-b" className="flex w-full flex-col">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-3.5 sm:px-10">
          <span className="font-mono-tech text-xs tracking-[0.14em] text-[#E5B869]">
            07 / PAPERCHAT OPTION B : MACRO UI RIP &amp; STITCH
          </span>
          <span className="font-mono-tech text-[11px] text-[#8A909E]">
            2.5D STRIP PEEL · CONTEXT DOCK · ELASTIC CITATION TETHERS
          </span>
        </div>
        <PaperChatMacroRipLab />
      </section>
    </main>
  );
}
