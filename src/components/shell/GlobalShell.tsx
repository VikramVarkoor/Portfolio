"use client";

import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ShellDrawerProvider, useShellDrawer } from "./ShellDrawerContext";
import { RouteTransitionProvider } from "./RouteTransitionContext";
import DossierPushBay from "./DossierPushBay";
import AskAIDrawer from "@/components/AskAIDrawer";

gsap.registerPlugin(ScrollTrigger);

const DOSSIER_PUSH_Y = 340;
const AI_PUSH_X = -420;
const SCROLL_LOCK_KEYS = new Set([
  "ArrowDown",
  "ArrowUp",
  "PageDown",
  "PageUp",
  "Space",
  " ",
  "Home",
  "End",
]);

function GlobalShellStage({ children }: { children: ReactNode }) {
  const {
    activeDrawer,
    renderedDrawer,
    setRenderedDrawer,
    isDesktopPush,
    closeAll,
  } = useShellDrawer();
  const pathname = usePathname();

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const isFrozenRef = useRef(false);
  const savedScrollYRef = useRef(0);
  const prevPathnameRef = useRef(pathname);

  const freezeShell = useCallback(() => {
    if (isFrozenRef.current) return;
    const viewportEl = viewportRef.current;
    const contentEl = contentRef.current;
    if (!viewportEl || !contentEl) return;

    const sy = window.scrollY;
    savedScrollYRef.current = sy;
    const docH = document.documentElement.scrollHeight;
    const scrollbarW = Math.max(0, window.innerWidth - document.documentElement.clientWidth);

    document.body.style.minHeight = `${docH}px`;
    if (scrollbarW > 0) {
      document.body.style.paddingRight = `${scrollbarW}px`;
      viewportEl.style.paddingRight = `${scrollbarW}px`;
    }

    viewportEl.style.position = "fixed";
    viewportEl.style.top = "0px";
    viewportEl.style.left = "0px";
    viewportEl.style.right = "0px";
    viewportEl.style.height = "100vh";
    viewportEl.style.overflow = "hidden";

    contentEl.style.marginTop = `${-sy}px`;
    isFrozenRef.current = true;
  }, []);

  const unfreezeShell = useCallback(
    (restoreScroll: boolean) => {
      const viewportEl = viewportRef.current;
      const contentEl = contentRef.current;

      if (viewportEl) {
        gsap.killTweensOf(viewportEl);
        gsap.set(viewportEl, { clearProps: "transform,willChange" });
        viewportEl.style.transform = "";
        viewportEl.style.willChange = "";
        viewportEl.style.position = "";
        viewportEl.style.top = "";
        viewportEl.style.left = "";
        viewportEl.style.right = "";
        viewportEl.style.height = "";
        viewportEl.style.overflow = "";
        viewportEl.style.paddingRight = "";
      }

      if (contentEl) {
        contentEl.style.marginTop = "";
      }

      document.body.style.minHeight = "";
      document.body.style.paddingRight = "";

      const sy = savedScrollYRef.current;
      isFrozenRef.current = false;
      setRenderedDrawer("closed");

      if (restoreScroll) {
        window.scrollTo(0, sy);
      }
      requestAnimationFrame(() => ScrollTrigger.refresh());
    },
    [setRenderedDrawer]
  );

  useEffect(() => {
    const viewportEl = viewportRef.current;

    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      if (isFrozenRef.current) {
        unfreezeShell(false);
      } else {
        setRenderedDrawer("closed");
      }
      if (activeDrawer !== "closed") {
        closeAll();
      }
      return;
    }

    if (!isDesktopPush) {
      if (isFrozenRef.current) {
        unfreezeShell(false);
      }
      return;
    }

    if (!viewportEl) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (activeDrawer === "dossiers") {
      freezeShell();
      setRenderedDrawer("dossiers");
      gsap.killTweensOf(viewportEl);
      gsap.to(viewportEl, {
        x: 0,
        y: DOSSIER_PUSH_Y,
        duration: reduced ? 0 : 0.55,
        ease: "power4.out",
        force3D: true,
      });
      return;
    }

    if (activeDrawer === "ai") {
      freezeShell();
      setRenderedDrawer("ai");
      gsap.killTweensOf(viewportEl);
      gsap.to(viewportEl, {
        x: AI_PUSH_X,
        y: 0,
        duration: reduced ? 0 : 0.5,
        ease: "power4.out",
        force3D: true,
      });
      return;
    }

    if (isFrozenRef.current) {
      gsap.killTweensOf(viewportEl);
      gsap.to(viewportEl, {
        x: 0,
        y: 0,
        duration: reduced ? 0 : 0.42,
        ease: "power3.out",
        force3D: true,
        onComplete: () => {
          unfreezeShell(true);
        },
      });
    } else {
      setRenderedDrawer("closed");
    }
  }, [
    activeDrawer,
    isDesktopPush,
    pathname,
    freezeShell,
    unfreezeShell,
    setRenderedDrawer,
    closeAll,
  ]);

  useEffect(() => {
    return () => {
      if (isFrozenRef.current) {
        unfreezeShell(false);
      }
    };
  }, [unfreezeShell]);

  const isAnyDrawerOpen =
    activeDrawer !== "closed" || renderedDrawer !== "closed";

  useEffect(() => {
    if (!isAnyDrawerOpen) return;

    const htmlEl = document.documentElement;
    const bodyEl = document.body;
    const prevHtmlOverflow = htmlEl.style.overflow;
    const prevBodyOverflow = bodyEl.style.overflow;
    const prevHtmlOverscroll = htmlEl.style.overscrollBehavior;
    const prevBodyOverscroll = bodyEl.style.overscrollBehavior;

    htmlEl.style.overflow = "hidden";
    bodyEl.style.overflow = "hidden";
    htmlEl.style.overscrollBehavior = "none";
    bodyEl.style.overscrollBehavior = "none";

    const isEditableTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        target.isContentEditable
      );
    };

    const handleCaptureScrollInput = (e: WheelEvent | TouchEvent) => {
      const targetEl = e.target instanceof Element ? e.target : null;
      if (targetEl?.closest('[data-drawer-root="true"]')) {
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
    };

    const handleCaptureKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return;
      if (!SCROLL_LOCK_KEYS.has(e.key)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };

    window.addEventListener("wheel", handleCaptureScrollInput, {
      capture: true,
      passive: false,
    });
    window.addEventListener("touchmove", handleCaptureScrollInput, {
      capture: true,
      passive: false,
    });
    window.addEventListener("keydown", handleCaptureKeyDown, { capture: true });

    return () => {
      window.removeEventListener("wheel", handleCaptureScrollInput, {
        capture: true,
      });
      window.removeEventListener("touchmove", handleCaptureScrollInput, {
        capture: true,
      });
      window.removeEventListener("keydown", handleCaptureKeyDown, {
        capture: true,
      });
      htmlEl.style.overflow = prevHtmlOverflow;
      bodyEl.style.overflow = prevBodyOverflow;
      htmlEl.style.overscrollBehavior = prevHtmlOverscroll;
      bodyEl.style.overscrollBehavior = prevBodyOverscroll;
    };
  }, [isAnyDrawerOpen]);

  const showDesktopScrim = isDesktopPush && activeDrawer !== "closed";
  const showDossierLip = isDesktopPush && renderedDrawer === "dossiers";
  const showAiLip = isDesktopPush && renderedDrawer === "ai";

  return (
    <div className="relative min-h-screen w-full bg-[#060709]">
      <DossierPushBay />
      <AskAIDrawer />

      <div
        ref={viewportRef}
        data-shell-viewport
        className="relative z-20 min-h-screen bg-[#060709]"
      >
        {showDossierLip && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-0 left-0 z-[45] h-[1px] bg-white/[0.18] shadow-[0_-16px_40px_rgba(0,0,0,0.8)]"
          />
        )}

        {showAiLip && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-0 bottom-0 z-[45] w-[1px] bg-white/[0.18] shadow-[16px_0_40px_rgba(0,0,0,0.8)]"
          />
        )}

        {showDesktopScrim && (
          <div
            aria-label="Close recessed bay"
            data-shell-scrim
            onClick={closeAll}
            className="absolute inset-0 z-[60] cursor-pointer bg-[#060709]/55 transition-opacity duration-300"
          />
        )}

        <div ref={contentRef} data-shell-content>
          {children}
        </div>
      </div>
    </div>
  );
}

export default function GlobalShell({ children }: { children: ReactNode }) {
  return (
    <ShellDrawerProvider>
      <RouteTransitionProvider>
        <GlobalShellStage>{children}</GlobalShellStage>
      </RouteTransitionProvider>
    </ShellDrawerProvider>
  );
}
