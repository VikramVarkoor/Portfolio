"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { refreshScrollMetrics, subscribeScroll } from "@/lib/scrollStore";

const SECTION_IDS = ["overview", "architecture", "demo", "impact", "specs"] as const;

/**
 * Desktop-only full-viewport SVG signal bus mounted flush along the left
 * gutter, shifting Cyan -> Gold -> Cyan across sections with exact x=12 symmetry.
 */
export default function SiliconBusSpine() {
  const pathname = usePathname();
  const spineRootRef = useRef<HTMLDivElement | null>(null);
  const fillLineRef = useRef<SVGLineElement | null>(null);
  const headCircleRef = useRef<SVGCircleElement | null>(null);
  const nodeRefs = useRef<(SVGCircleElement | null)[]>([]);
  const haloRefs = useRef<(SVGCircleElement | null)[]>([]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => refreshScrollMetrics());
    const timer = window.setTimeout(() => refreshScrollMetrics(), 250);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [pathname]);

  useEffect(() => {
    const onVisibility = () => {
      if (headCircleRef.current) {
        headCircleRef.current.style.opacity = document.hidden ? "0.2" : "1";
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    const unsubscribe = subscribeScroll(({ scrollY, vh, maxScroll, progress }) => {
      const pctStr = `${(progress * 100).toFixed(2)}%`;

      if (spineRootRef.current) {
        const archEl = document.getElementById("architecture");
        const archRect = archEl ? archEl.getBoundingClientRect() : null;
        const isArchPinned =
          archRect !== null &&
          archRect.height > vh * 1.2 &&
          archRect.top <= 40 &&
          archRect.bottom >= vh - 40;
        spineRootRef.current.style.opacity = isArchPinned ? "0" : "1";
      }

      if (fillLineRef.current) {
        fillLineRef.current.setAttribute("y2", pctStr);
      }

      if (headCircleRef.current) {
        headCircleRef.current.setAttribute("cy", pctStr);
        const isGoldZone = progress > 0.16 && progress < 0.84;
        const headHex = isGoldZone ? "#E5B869" : "#38BDF8";
        headCircleRef.current.setAttribute("fill", headHex);
        headCircleRef.current.style.filter = `drop-shadow(0 0 6px ${headHex})`;
      }

      const probe = vh * 0.45;
      SECTION_IDS.forEach((id, idx) => {
        const node = nodeRefs.current[idx];
        const halo = haloRefs.current[idx];
        const el = document.getElementById(id);
        if (!node || !el) return;

        const rect = el.getBoundingClientRect();
        const sectionDocTop = rect.top + scrollY;
        const normalized = Math.min(0.96, Math.max(0.04, sectionDocTop / maxScroll));
        const cyStr = `${(normalized * 100).toFixed(2)}%`;
        const reached = rect.top <= probe;
        const color = idx === 1 || idx === 3 ? "#E5B869" : "#38BDF8";

        node.setAttribute("cy", cyStr);
        node.setAttribute("r", reached ? "4" : "3");
        node.setAttribute("fill", reached ? color : "rgba(255,255,255,0.22)");

        if (halo) {
          halo.setAttribute("cy", cyStr);
          halo.setAttribute("r", reached ? "7" : "3");
          halo.setAttribute("stroke", reached ? color : "transparent");
          halo.setAttribute("stroke-opacity", reached ? "0.35" : "0");
        }
      });
    });

    return () => {
      unsubscribe();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const fallbackTops = ["4%", "24%", "52%", "74%", "92%"];

  return (
    <div
      ref={spineRootRef}
      data-silicon-bus-spine
      aria-hidden="true"
      className="pointer-events-none fixed inset-y-0 left-4 z-30 hidden w-6 transition-opacity duration-200 xl:left-6 lg:block"
    >
      <svg className="h-full w-6 overflow-visible">
        <defs>
          <linearGradient id="silicon-bus-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="32%" stopColor="#E5B869" />
            <stop offset="72%" stopColor="#E5B869" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
        </defs>

        {/* Full-Height Center Track Line (Exact x=12) */}
        <line
          data-bus-track
          x1="12"
          y1="0%"
          x2="12"
          y2="100%"
          stroke="rgba(255,255,255,0.10)"
          strokeWidth="2"
        />

        {/* Illuminated Progress Fill Line (Exact x=12) */}
        <line
          ref={fillLineRef}
          data-bus-fill
          x1="12"
          y1="0%"
          x2="12"
          y2="0%"
          stroke="url(#silicon-bus-grad)"
          strokeWidth="2"
          strokeLinecap="butt"
        />

        {/* Section Node Halos + Circles (Exact cx=12) */}
        {SECTION_IDS.map((id, idx) => (
          <g key={id}>
            <circle
              ref={(el) => {
                haloRefs.current[idx] = el;
              }}
              cx="12"
              cy={fallbackTops[idx]}
              r="3"
              fill="none"
              stroke="transparent"
              strokeWidth="1"
              className="transition-all duration-200"
            />
            <circle
              ref={(el) => {
                nodeRefs.current[idx] = el;
              }}
              data-bus-node={id}
              cx="12"
              cy={fallbackTops[idx]}
              r="3"
              fill="rgba(255,255,255,0.22)"
              className="transition-all duration-200"
            />
          </g>
        ))}

        {/* Glowing Signal Head (Exact cx=12) */}
        <circle
          ref={headCircleRef}
          data-bus-head
          cx="12"
          cy="0%"
          r="4"
          fill="#38BDF8"
          style={{ filter: "drop-shadow(0 0 6px #38BDF8)" }}
        />
      </svg>
    </div>
  );
}
