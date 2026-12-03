"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { cancelActiveAutoScroll } from "@/lib/scrollStore";

export type ShellDrawerState = "closed" | "dossiers" | "ai";

interface ShellDrawerContextValue {
  activeDrawer: ShellDrawerState;
  renderedDrawer: ShellDrawerState;
  setRenderedDrawer: (state: ShellDrawerState) => void;
  isDesktopPush: boolean;
  openDossiers: () => void;
  openAI: () => void;
  toggleDossiers: () => void;
  toggleAI: () => void;
  closeAll: () => void;
}

const ShellDrawerContext = createContext<ShellDrawerContextValue | null>(null);

const DESKTOP_PUSH_MEDIA = "(min-width: 768px) and (pointer: fine)";

export function ShellDrawerProvider({ children }: { children: ReactNode }) {
  const [activeDrawer, setActiveDrawer] = useState<ShellDrawerState>("closed");
  const [renderedDrawer, setRenderedDrawer] = useState<ShellDrawerState>("closed");
  const [isDesktopPush, setIsDesktopPush] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_PUSH_MEDIA);
    const sync = () => {
      const matches = mq.matches;
      setIsDesktopPush(matches);
      if (!matches) {
        setActiveDrawer((prev) => (prev !== "closed" ? "closed" : prev));
      }
    };
    sync();

    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", sync);
      return () => mq.removeEventListener("change", sync);
    }
    mq.addListener(sync);
    return () => mq.removeListener(sync);
  }, []);

  const openDossiers = useCallback(() => {
    cancelActiveAutoScroll();
    setActiveDrawer("dossiers");
  }, []);

  const openAI = useCallback(() => {
    cancelActiveAutoScroll();
    setActiveDrawer("ai");
  }, []);

  const toggleDossiers = useCallback(() => {
    setActiveDrawer((prev) => {
      const next = prev === "dossiers" ? "closed" : "dossiers";
      if (next !== "closed") cancelActiveAutoScroll();
      return next;
    });
  }, []);

  const toggleAI = useCallback(() => {
    setActiveDrawer((prev) => {
      const next = prev === "ai" ? "closed" : "ai";
      if (next !== "closed") cancelActiveAutoScroll();
      return next;
    });
  }, []);

  const closeAll = useCallback(() => {
    setActiveDrawer("closed");
  }, []);

  useEffect(() => {
    if (activeDrawer === "closed") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeAll();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeDrawer, closeAll]);

  return (
    <ShellDrawerContext.Provider
      value={{
        activeDrawer,
        renderedDrawer,
        setRenderedDrawer,
        isDesktopPush,
        openDossiers,
        openAI,
        toggleDossiers,
        toggleAI,
        closeAll,
      }}
    >
      {children}
    </ShellDrawerContext.Provider>
  );
}

export function useShellDrawer() {
  const ctx = useContext(ShellDrawerContext);
  if (!ctx) {
    throw new Error("useShellDrawer must be used inside ShellDrawerProvider");
  }
  return ctx;
}
