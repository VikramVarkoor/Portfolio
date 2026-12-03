"use client";

import { useState } from "react";
import AmbientBackground from "@/components/AmbientBackground";
import PersistentParticleStage from "@/components/PersistentParticleStage";
import Navbar from "@/components/Navbar";
import IndexRail from "@/components/IndexRail";
import Hero from "@/components/Hero";
import VelocityMarquee from "@/components/VelocityMarquee";
import SelectedWork from "@/components/SelectedWork";
import MoreBuildsRail from "@/components/MoreBuildsRail";
import ResearchAndContact from "@/components/ResearchAndContact";
import ClassicCVModal from "@/components/ClassicCVModal";

export default function HomePage() {
  const [cvOpen, setCvOpen] = useState(false);

  return (
    <main className="relative min-h-screen bg-[#060709]">
      <AmbientBackground />
      <PersistentParticleStage />
      <Navbar onOpenCV={() => setCvOpen(true)} />
      <IndexRail />
      <Hero onOpenCV={() => setCvOpen(true)} />
      <VelocityMarquee />
      <SelectedWork />
      <MoreBuildsRail />
      <ResearchAndContact onOpenCV={() => setCvOpen(true)} />
      <ClassicCVModal open={cvOpen} onClose={() => setCvOpen(false)} />
    </main>
  );
}
