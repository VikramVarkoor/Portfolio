"use client";

import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import SectionScrollConductor from "@/components/SectionScrollConductor";
import { subscribeScroll } from "@/lib/scrollStore";

const GyroConstellationScene = dynamic(
  () => import("@/components/GyroConstellationScene"),
  { ssr: false }
);

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep01(edge0: number, edge1: number, x: number) {
  const t = clamp01((x - edge0) / (edge1 - edge0 || 1));
  return t * t * (3 - 2 * t);
}

export default function PersistentParticleStage() {
  const stageWrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const syncStage = (vhInput?: number) => {
      const wrap = stageWrapRef.current;
      if (!wrap) return;

      const contactEl = document.getElementById("contact");
      if (!contactEl) {
        wrap.style.opacity = "1";
        wrap.style.visibility = "visible";
        wrap.style.transform = "";
        wrap.dataset.stageOpacity = "1.00";
        return;
      }

      const vh = Math.max(1, vhInput ?? window.innerHeight);
      const rect = contactEl.getBoundingClientRect();
      const contactP = clamp01((vh * 0.98 - rect.top) / (vh * 0.93));

      if (contactP <= 0.001) {
        wrap.style.opacity = "1";
        wrap.style.visibility = "visible";
        wrap.style.transform = "";
        wrap.dataset.stageOpacity = "1.00";
        return;
      }

      if (contactP >= 0.48) {
        wrap.style.opacity = "0";
        wrap.style.visibility = "hidden";
        wrap.dataset.stageOpacity = "0.00";
        return;
      }

      const fade = 1 - smoothstep01(0.05, 0.46, contactP);
      const pull = smoothstep01(0.0, 0.46, contactP);
      const shiftX = Math.round(pull * (window.innerWidth * 0.14));
      const scale = (1 - pull * 0.05).toFixed(4);

      wrap.style.visibility = "visible";
      wrap.style.opacity = fade.toFixed(3);
      wrap.style.transform = `translate3d(${shiftX}px, 0, 0) scale(${scale})`;
      wrap.dataset.stageOpacity = fade.toFixed(2);
    };

    const unsub = subscribeScroll(({ vh }) => syncStage(vh));
    const onResize = () => syncStage(window.innerHeight);
    window.addEventListener("resize", onResize, { passive: true });
    syncStage(window.innerHeight);

    return () => {
      unsub();
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <>
      <div
        ref={stageWrapRef}
        data-persistent-stage
        data-stage-opacity="1.00"
        className="pointer-events-none fixed inset-0 z-[1]"
      >
        <GyroConstellationScene />
      </div>
      <SectionScrollConductor />
    </>
  );
}
