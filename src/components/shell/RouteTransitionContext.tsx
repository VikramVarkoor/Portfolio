"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { refreshScrollMetrics } from "@/lib/scrollStore";
import { useShellDrawer } from "./ShellDrawerContext";
import CalibrationRouteWipe, { type WipeVisualState } from "./CalibrationRouteWipe";

gsap.registerPlugin(ScrollTrigger);

interface RouteTransitionContextValue {
  navigateWithWipe: (href: string, label: string, accent?: "gold" | "cyan") => void;
  isWiping: boolean;
}

const RouteTransitionContext = createContext<RouteTransitionContextValue | null>(null);

const IDLE_WIPE: WipeVisualState = {
  active: false,
  label: "",
  accent: "gold",
  phase: "idle",
};

export function RouteTransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { closeAll, isDesktopPush } = useShellDrawer();

  const [wipeState, setWipeState] = useState<WipeVisualState>(IDLE_WIPE);

  const curtainRef = useRef<HTMLDivElement | null>(null);
  const beamRef = useRef<HTMLDivElement | null>(null);
  const tagRef = useRef<HTMLDivElement | null>(null);

  const isWipingRef = useRef(false);
  const coverDoneRef = useRef(false);
  const arrivedRef = useRef(false);
  const targetHrefRef = useRef<string | null>(null);
  const failsafeTimerRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const refreshTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (failsafeTimerRef.current !== null) {
      window.clearTimeout(failsafeTimerRef.current);
      failsafeTimerRef.current = null;
    }
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
    if (refreshTimerRef.current !== null) {
      window.clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = null;
    }
  }, []);

  const clearWipeDom = useCallback(() => {
    const els = [curtainRef.current, beamRef.current, tagRef.current].filter(Boolean);
    if (els.length > 0) {
      gsap.killTweensOf(els);
      gsap.set(els, { clearProps: "clipPath,transform,opacity,left,top" });
    }
  }, []);

  const forceResetWipe = useCallback(() => {
    clearTimers();
    clearWipeDom();
    isWipingRef.current = false;
    coverDoneRef.current = false;
    arrivedRef.current = false;
    targetHrefRef.current = null;
    setWipeState(IDLE_WIPE);
    refreshTimerRef.current = window.setTimeout(() => {
      ScrollTrigger.refresh();
      refreshScrollMetrics();
    }, 100);
  }, [clearTimers, clearWipeDom]);

  const beginWipeOut = useCallback(() => {
    if (!isWipingRef.current) return;
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
    }
    window.scrollTo(0, 0);
    settleTimerRef.current = window.setTimeout(() => {
      if (!isWipingRef.current) return;
      setWipeState((prev) => ({ ...prev, phase: "out" }));
    }, 50);
  }, []);

  const navigateWithWipe = useCallback(
    (href: string, label: string, accent: "gold" | "cyan" = "gold") => {
      if (href === pathname) {
        closeAll();
        return;
      }

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced) {
        closeAll();
        router.push(href);
        return;
      }

      if (isWipingRef.current) return;

      clearTimers();
      clearWipeDom();

      isWipingRef.current = true;
      coverDoneRef.current = false;
      arrivedRef.current = false;
      targetHrefRef.current = href;

      failsafeTimerRef.current = window.setTimeout(() => {
        forceResetWipe();
      }, 900);

      setWipeState({
        active: true,
        label,
        accent,
        phase: "in",
      });
    },
    [pathname, closeAll, router, clearTimers, clearWipeDom, forceResetWipe]
  );

  // Drive Wipe In & Wipe Out GSAP timelines cleanly by phase
  useEffect(() => {
    const curtain = curtainRef.current;
    const beam = beamRef.current;
    const tag = tagRef.current;
    if (!curtain || !beam || !tag) return;

    if (wipeState.phase === "in") {
      gsap.killTweensOf([curtain, beam, tag]);

      if (isDesktopPush) {
        gsap.set(curtain, { clipPath: "inset(0% 100% 0% 0%)", opacity: 1 });
        gsap.set(beam, { left: "0%", opacity: 1 });
        gsap.set(tag, { opacity: 0, scale: 0.98 });

        const tl = gsap.timeline({
          onComplete: () => {
            coverDoneRef.current = true;
            closeAll();
            if (targetHrefRef.current) {
              router.push(targetHrefRef.current);
            }
            if (arrivedRef.current) {
              beginWipeOut();
            } else {
              setWipeState((prev) =>
                prev.phase === "in" ? { ...prev, phase: "hold" } : prev
              );
            }
          },
        });

        tl.to(
          curtain,
          { clipPath: "inset(0% 0% 0% 0%)", duration: 0.15, ease: "power3.inOut" },
          0
        )
          .to(beam, { left: "100%", duration: 0.15, ease: "power3.inOut" }, 0)
          .to(tag, { opacity: 1, scale: 1, duration: 0.11, ease: "power2.out" }, 0.03);
      } else {
        gsap.set(curtain, { yPercent: -100, opacity: 1 });
        gsap.set(beam, { top: "0%", opacity: 1 });
        gsap.set(tag, { opacity: 0 });

        const tl = gsap.timeline({
          onComplete: () => {
            coverDoneRef.current = true;
            closeAll();
            if (targetHrefRef.current) {
              router.push(targetHrefRef.current);
            }
            if (arrivedRef.current) {
              beginWipeOut();
            } else {
              setWipeState((prev) =>
                prev.phase === "in" ? { ...prev, phase: "hold" } : prev
              );
            }
          },
        });

        tl.to(curtain, { yPercent: 0, duration: 0.15, ease: "power3.inOut" }, 0)
          .to(beam, { top: "100%", duration: 0.15, ease: "power3.inOut" }, 0)
          .to(tag, { opacity: 1, duration: 0.1, ease: "power2.out" }, 0.04);
      }
      return;
    }

    if (wipeState.phase === "out") {
      gsap.killTweensOf([curtain, beam, tag]);

      if (isDesktopPush) {
        const tl = gsap.timeline({
          onComplete: () => {
            clearTimers();
            clearWipeDom();
            isWipingRef.current = false;
            coverDoneRef.current = false;
            arrivedRef.current = false;
            targetHrefRef.current = null;
            setWipeState(IDLE_WIPE);
            refreshTimerRef.current = window.setTimeout(() => {
              ScrollTrigger.refresh();
              refreshScrollMetrics();
            }, 100);
          },
        });

        tl.to(tag, { opacity: 0, duration: 0.09, ease: "power2.in" }, 0)
          .to(
            curtain,
            { clipPath: "inset(0% 0% 0% 100%)", duration: 0.17, ease: "power3.out" },
            0.02
          )
          .to(beam, { opacity: 0, duration: 0.12, ease: "power2.out" }, 0);
      } else {
        const tl = gsap.timeline({
          onComplete: () => {
            clearTimers();
            clearWipeDom();
            isWipingRef.current = false;
            coverDoneRef.current = false;
            arrivedRef.current = false;
            targetHrefRef.current = null;
            setWipeState(IDLE_WIPE);
            refreshTimerRef.current = window.setTimeout(() => {
              ScrollTrigger.refresh();
              refreshScrollMetrics();
            }, 100);
          },
        });

        tl.to(tag, { opacity: 0, duration: 0.09, ease: "power2.in" }, 0)
          .to(curtain, { yPercent: 100, duration: 0.17, ease: "power3.out" }, 0.02)
          .to(beam, { opacity: 0, duration: 0.12, ease: "power2.out" }, 0);
      }
    }
  }, [
    wipeState.phase,
    isDesktopPush,
    closeAll,
    router,
    beginWipeOut,
    clearTimers,
    clearWipeDom,
  ]);

  // Refresh live scroll metrics after pathname navigation settles
  useEffect(() => {
    const raf = requestAnimationFrame(() => refreshScrollMetrics());
    const timer = window.setTimeout(() => refreshScrollMetrics(), 250);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [pathname]);

  // Detect destination route arrival
  useEffect(() => {
    if (!isWipingRef.current || !targetHrefRef.current) return;
    if (pathname === targetHrefRef.current) {
      arrivedRef.current = true;
      if (coverDoneRef.current && wipeState.phase === "hold") {
        beginWipeOut();
      }
    }
  }, [pathname, wipeState.phase, beginWipeOut]);

  // Clear immediately on browser Back/Forward history navigation & unmount
  useEffect(() => {
    const onPopState = () => {
      if (isWipingRef.current) {
        forceResetWipe();
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
      clearTimers();
    };
  }, [forceResetWipe, clearTimers]);

  return (
    <RouteTransitionContext.Provider
      value={{
        navigateWithWipe,
        isWiping: wipeState.active,
      }}
    >
      {children}
      <CalibrationRouteWipe
        wipeState={wipeState}
        isDesktop={isDesktopPush}
        curtainRef={curtainRef}
        beamRef={beamRef}
        tagRef={tagRef}
      />
    </RouteTransitionContext.Provider>
  );
}

export function useRouteTransition() {
  const ctx = useContext(RouteTransitionContext);
  if (!ctx) {
    throw new Error("useRouteTransition must be used inside RouteTransitionProvider");
  }
  return ctx;
}
