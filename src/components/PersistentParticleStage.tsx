"use client";

import dynamic from "next/dynamic";
import SectionScrollConductor from "@/components/SectionScrollConductor";

const GyroConstellationScene = dynamic(
  () => import("@/components/GyroConstellationScene"),
  { ssr: false }
);

export default function PersistentParticleStage() {
  return (
    <>
      <GyroConstellationScene />
      <SectionScrollConductor />
    </>
  );
}
