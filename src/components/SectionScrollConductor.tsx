"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { CANCEL_AUTOSCROLL_EVENT } from "@/lib/scrollStore";

const SECTION_IDS = ["hero", "work", "archive", "research", "contact"];

export default function SectionScrollConductor() {
  const animRef = useRef<gsap.core.Tween | null>(null);
  const busyRef = useRef(false);
  const unlockAtRef = useRef(0);

  useEffect(() => {
    const isDesktop = window.matchMedia("(min-width: 768px) and (pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!isDesktop || reduced) return;

    const getSections = () =>
      SECTION_IDS.map((id) => document.getElementById(id)).filter(
        (el): el is HTMLElement => Boolean(el)
      );

    const glideTo = (targetY: number, duration = 1.2) => {
      busyRef.current = true;
      if (animRef.current) animRef.current.kill();
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const clampedY = Math.max(0, Math.min(maxScroll, targetY));
      const proxy = { y: window.scrollY };

      animRef.current = gsap.to(proxy, {
        y: clampedY,
        duration,
        ease: "power2.inOut",
        onUpdate: () => window.scrollTo({ top: proxy.y, behavior: "instant" }),
        onComplete: () => {
          busyRef.current = false;
          unlockAtRef.current = performance.now() + 260;
          animRef.current = null;
        },
      });
    };

    const step = (dir: 1 | -1, delta: number, e: Event, allowHeroDown = false) => {
      if (
        document.body.style.overflow === "hidden" ||
        document.documentElement.style.overflow === "hidden"
      ) {
        return;
      }

      const now = performance.now();
      if (busyRef.current || now < unlockAtRef.current) {
        e.preventDefault();
        return;
      }

      const sections = getSections();
      if (sections.length < 2) return;

      const vh = window.innerHeight;
      const probe = window.scrollY + vh * 0.35;
      let idx = 0;
      for (let i = 0; i < sections.length; i++) {
        if (sections[i].offsetTop <= probe) idx = i;
      }

      const current = sections[idx];
      if (current.id === "hero" && dir === 1 && !allowHeroDown) return;

      const rect = current.getBoundingClientRect();
      const lookahead = Math.max(40, Math.abs(delta) * 1.4);

      if (dir === 1 && idx < sections.length - 1) {
        if (rect.bottom <= vh + lookahead) {
          e.preventDefault();
          glideTo(sections[idx + 1].offsetTop);
        }
      } else if (dir === -1 && idx > 0) {
        if (rect.top >= -lookahead) {
          e.preventDefault();
          const prev = sections[idx - 1];
          const targetY =
            prev.id === "hero"
              ? 0
              : prev.offsetHeight > vh + 40
              ? prev.offsetTop + prev.offsetHeight - vh
              : prev.offsetTop;
          glideTo(targetY);
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 6) return;
      step(e.deltaY > 0 ? 1 : -1, e.deltaY, e, false);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement | null)?.isContentEditable) {
        return;
      }
      if (e.key === "ArrowDown" || e.key === "PageDown") {
        step(1, 120, e, true);
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        step(-1, 120, e, true);
      }
    };

    const onCancelAutoScroll = () => {
      if (animRef.current) {
        animRef.current.kill();
        animRef.current = null;
      }
      busyRef.current = false;
      unlockAtRef.current = 0;
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown, { passive: false });
    window.addEventListener(CANCEL_AUTOSCROLL_EVENT, onCancelAutoScroll);

    return () => {
      if (animRef.current) animRef.current.kill();
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(CANCEL_AUTOSCROLL_EVENT, onCancelAutoScroll);
    };
  }, []);

  return null;
}
