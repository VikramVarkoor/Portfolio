"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { refreshScrollMetrics, subscribeScroll } from "@/lib/scrollStore";

const ITEMS = [
  { id: "hero", num: "00", label: "Overview" },
  { id: "work", num: "01", label: "Work" },
  { id: "archive", num: "02", label: "Builds" },
  { id: "research", num: "03", label: "Research" },
  { id: "contact", num: "04", label: "Contact" },
] as const;

export default function IndexRail() {
  const pathname = usePathname();
  const [active, setActive] = useState("hero");

  useEffect(() => {
    const raf = requestAnimationFrame(() => refreshScrollMetrics());
    const timer = window.setTimeout(() => refreshScrollMetrics(), 250);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [pathname]);

  useEffect(() => {
    return subscribeScroll(({ scrollY, vh, docHeight }) => {
      const tops = ITEMS.map((item) => {
        const el = document.getElementById(item.id);
        return el ? el.getBoundingClientRect().top : null;
      });

      const contactTop = tops[ITEMS.length - 1];
      if (
        (contactTop !== null && contactTop <= vh * 0.55) ||
        scrollY + vh >= docHeight - 60
      ) {
        setActive("contact");
        return;
      }

      const probe = vh * 0.38;
      let current: string = ITEMS[0].id;
      ITEMS.forEach((item, idx) => {
        const top = tops[idx];
        if (top !== null && top <= probe) {
          current = item.id;
        }
      });
      setActive(current);
    });
  }, []);

  const jumpTo = (id: string) => {
    refreshScrollMetrics();
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <nav
      aria-label="Section index"
      className="fixed right-4 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-center rounded-full border border-white/10 bg-[rgba(12,14,19,0.9)] px-2 py-4 md:flex"
    >
      <div className="relative flex w-6 flex-col items-center gap-3">
        {/* Centered vertical hairline connector behind dots */}
        <span
          data-home-rail-connector
          aria-hidden="true"
          className="pointer-events-none absolute top-1 bottom-4 left-1/2 w-[2px] -translate-x-1/2 bg-white/[0.08]"
        />

        {ITEMS.map((item) => {
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => jumpTo(item.id)}
              title={item.label}
              aria-label={item.label}
              aria-current={isActive ? "true" : undefined}
              className="group relative z-10 flex w-6 flex-col items-center gap-1"
            >
              <span
                data-home-rail-dot={item.num}
                className={`block h-2 w-2 rounded-full transition-colors duration-200 ${
                  isActive
                    ? "bg-[#E5B869] shadow-[0_0_8px_#E5B869]"
                    : "bg-[#2A2F3A] group-hover:bg-white/70"
                }`}
              />
              <span
                className={`font-mono-tech bg-[#0C0E13] px-0.5 pl-[0.08em] text-[9px] leading-none tracking-[0.06em] transition-colors ${
                  isActive ? "text-[#E5B869]" : "text-[#8A909E] group-hover:text-[#F4F5F7]"
                }`}
              >
                {item.num}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
