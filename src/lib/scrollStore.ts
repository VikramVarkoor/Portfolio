import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export type ScrollSnapshot = {
  scrollY: number;
  vh: number;
  docHeight: number;
  maxScroll: number;
  progress: number;
  offsets: Record<string, number>;
};

type Listener = (snap: ScrollSnapshot) => void;

const SECTION_IDS = ["hero", "work", "archive", "research", "contact"];
const listeners = new Set<Listener>();

let initialized = false;
let rafId: number | null = null;
const snapshot: ScrollSnapshot = {
  scrollY: 0,
  vh: 900,
  docHeight: 900,
  maxScroll: 1,
  progress: 0,
  offsets: {},
};

function computeLiveMetrics() {
  if (typeof window === "undefined") return;
  const vh = window.innerHeight || 1;
  const docEl = document.documentElement;
  const body = document.body;
  const docHeight = Math.max(
    docEl ? docEl.scrollHeight : 0,
    body ? body.scrollHeight : 0,
    vh
  );
  const maxScroll = Math.max(1, docHeight - vh);
  const scrollY = window.scrollY;
  const progress = Math.min(1, Math.max(0, scrollY / maxScroll));

  snapshot.vh = vh;
  snapshot.docHeight = docHeight;
  snapshot.maxScroll = maxScroll;
  snapshot.scrollY = scrollY;
  snapshot.progress = progress;

  for (const id of SECTION_IDS) {
    const el = document.getElementById(id);
    if (el) snapshot.offsets[id] = el.offsetTop;
  }
}

export const CANCEL_AUTOSCROLL_EVENT = "obsidian:cancel-autoscroll";

export function cancelActiveAutoScroll() {
  if (typeof window === "undefined") return;
  gsap.killTweensOf(window);
  window.dispatchEvent(new CustomEvent(CANCEL_AUTOSCROLL_EVENT));
}

export function refreshScrollMetrics() {
  if (typeof window === "undefined") return;
  computeLiveMetrics();
  schedule();
}

export const refreshSectionOffsets = refreshScrollMetrics;

function flush() {
  rafId = null;
  computeLiveMetrics();
  listeners.forEach((fn) => fn(snapshot));
}

function schedule() {
  if (rafId !== null) return;
  rafId = window.requestAnimationFrame(flush);
}

function init() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  gsap.registerPlugin(ScrollTrigger);
  computeLiveMetrics();

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", () => {
    refreshScrollMetrics();
  });

  if (typeof ResizeObserver !== "undefined") {
    const ro = new ResizeObserver(() => {
      refreshScrollMetrics();
    });
    if (document.documentElement) ro.observe(document.documentElement);
    if (document.body) ro.observe(document.body);
  }

  ScrollTrigger.addEventListener("refresh", refreshScrollMetrics);

  if (document.fonts?.ready) {
    document.fonts.ready.then(() => {
      refreshScrollMetrics();
    });
  }
}

export function subscribeScroll(fn: Listener): () => void {
  init();
  listeners.add(fn);
  computeLiveMetrics();
  fn(snapshot);
  return () => {
    listeners.delete(fn);
  };
}
