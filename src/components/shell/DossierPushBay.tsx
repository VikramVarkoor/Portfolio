"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, X } from "lucide-react";
import { useShellDrawer } from "./ShellDrawerContext";
import { useRouteTransition } from "./RouteTransitionContext";
import { ALL_PROJECTS, ARCHIVE_PROJECTS } from "@/data/projects";
import { SPOTLIGHT_NAV_META, type SpotlightNavMeta } from "@/data/spotlightNavMeta";

export default function DossierPushBay() {
  const { activeDrawer, renderedDrawer, isDesktopPush, closeAll } = useShellDrawer();
  const { navigateWithWipe } = useRouteTransition();
  const pathname = usePathname();

  const activeRouteIdx = SPOTLIGHT_NAV_META.findIndex((entry) => entry.href === pathname);
  const defaultIdx = activeRouteIdx >= 0 ? activeRouteIdx : 0;
  const [previewIdx, setPreviewIdx] = useState<number>(defaultIdx);

  useEffect(() => {
    if (activeDrawer === "dossiers") {
      setPreviewIdx(defaultIdx);
    }
  }, [activeDrawer, defaultIdx]);

  const currentPreview = SPOTLIGHT_NAV_META[previewIdx] ?? SPOTLIGHT_NAV_META[0];

  const handleEntryClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    entry: SpotlightNavMeta
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    if (pathname === entry.href) {
      closeAll();
      return;
    }
    navigateWithWipe(entry.href, entry.wipeLabel, entry.accent);
  };

  const handleArchiveClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (pathname === "/") {
      e.preventDefault();
      closeAll();
      window.setTimeout(() => {
        document.getElementById("archive")?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 460);
      return;
    }
    closeAll();
  };

  if (!isDesktopPush) {
    if (activeDrawer !== "dossiers") return null;

    return (
      <>
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm"
          onClick={closeAll}
          aria-hidden="true"
        />
        <aside
          aria-label="Flagship Dossiers"
          className="fixed inset-x-0 top-0 z-50 border-b border-white/[0.14] bg-[#060709] shadow-[0_24px_48px_rgba(0,0,0,0.85)]"
        >
          <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
            <span className="font-mono text-[11px] tracking-[0.14em] text-[#E5B869]">
              DOSSIER BAY // 04 FLAGSHIP
            </span>
            <button
              type="button"
              onClick={closeAll}
              aria-label="Close Dossiers"
              className="inline-flex h-10 w-10 items-center justify-center border border-white/[0.12] bg-[#0C0E13] text-[#F4F5F7]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="divide-y divide-white/[0.08]">
            {SPOTLIGHT_NAV_META.map((entry) => {
              const isCurrent = pathname === entry.href;
              return (
                <Link
                  key={entry.href}
                  href={entry.href}
                  onClick={(e) => handleEntryClick(e, entry)}
                  className="relative flex min-h-[54px] items-center justify-between gap-3 px-4 py-3 transition-colors active:bg-[#0C0E13]"
                >
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: entry.accentHex }}
                    className={`absolute top-0 bottom-0 left-0 w-[2px] ${
                      isCurrent ? "opacity-100" : "opacity-35"
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        style={{ color: entry.accentHex }}
                        className="font-mono text-[11px] tabular-nums tracking-[0.12em]"
                      >
                        {entry.num} //
                      </span>
                      <span className="font-display text-sm font-semibold tracking-[-0.02em] text-[#F4F5F7]">
                        {entry.label}
                      </span>
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] tabular-nums text-[#8A909E]">
                      {entry.telemetry}
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#8A909E]" />
                </Link>
              );
            })}
          </div>

          <div className="border-t border-white/[0.08] bg-[#0C0E13]/60 px-4 py-2">
            <Link
              href="/#archive"
              onClick={handleArchiveClick}
              className="flex min-h-[44px] items-center justify-between font-mono text-[11px] tracking-[0.12em] text-[#38BDF8]"
            >
              <span>[ VIEW ALL {ARCHIVE_PROJECTS.length} ARCHIVE BUILDS -&gt; ]</span>
              <span className="text-[#8A909E]">{ALL_PROJECTS.length} TOTAL</span>
            </Link>
          </div>
        </aside>
      </>
    );
  }

  const isVisible = renderedDrawer === "dossiers";
  const isInteractive = activeDrawer === "dossiers";

  return (
    <aside
      aria-label="Flagship Dossiers"
      aria-hidden={!isInteractive}
      data-dossier-bay
      className={`fixed inset-x-0 top-0 z-10 h-[340px] border-b border-white/[0.08] bg-[#060709] transition-opacity duration-200 ${
        isVisible ? "visible opacity-100" : "invisible pointer-events-none opacity-0"
      } ${isInteractive ? "pointer-events-auto" : "pointer-events-none"}`}
    >
      {/* Subtle 48px Obsidian Blueprint Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.022) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.022) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      <div className="relative mx-auto flex h-full max-w-6xl border-x border-white/[0.08]">
        {/* Left / Main Zone: 4 Flush Spotlight Rows + Archive Rail */}
        <div className="flex min-w-0 flex-1 flex-col border-r border-white/[0.08]">
          <div className="flex h-8 shrink-0 items-center justify-between border-b border-white/[0.08] bg-[#0C0E13]/50 px-5 font-mono text-[10px] tracking-[0.14em] text-[#8A909E]">
            <span>DOSSIER BAY // 04 FLAGSHIP CASE STUDIES</span>
            <button
              type="button"
              onClick={closeAll}
              className="inline-flex items-center gap-1.5 text-[#8A909E] transition-colors hover:text-[#F4F5F7]"
            >
              <span>[ ESC ]</span>
              <span>CLOSE</span>
            </button>
          </div>

          <div className="grid flex-1 grid-rows-4 divide-y divide-white/[0.08]">
            {SPOTLIGHT_NAV_META.map((entry, idx) => {
              const isCurrent = pathname === entry.href;
              const isHighlighted = previewIdx === idx;
              return (
                <Link
                  key={entry.href}
                  href={entry.href}
                  data-dossier-row={entry.num}
                  onMouseEnter={() => setPreviewIdx(idx)}
                  onFocus={() => setPreviewIdx(idx)}
                  onClick={(e) => handleEntryClick(e, entry)}
                  className={`group relative flex items-center justify-between gap-4 px-5 transition-colors duration-150 ${
                    isHighlighted ? "bg-[#0C0E13]/90" : "bg-[#060709] hover:bg-[#0C0E13]/75"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: entry.accentHex }}
                    className={`absolute top-0 bottom-0 left-0 w-[2px] transition-opacity duration-150 ${
                      isCurrent || isHighlighted ? "opacity-100" : "opacity-0"
                    }`}
                  />

                  <div className="flex min-w-0 items-baseline gap-3">
                    <span
                      style={{ color: entry.accentHex }}
                      className="font-mono text-xs tabular-nums tracking-[0.12em]"
                    >
                      {entry.num} //
                    </span>
                    <span className="font-display text-base font-semibold tracking-[-0.02em] text-[#F4F5F7]">
                      {entry.label}
                    </span>
                    {isCurrent && (
                      <span
                        style={{ color: entry.accentHex, borderColor: `${entry.accentHex}55` }}
                        className="border bg-[#060709] px-1.5 py-0.5 font-mono text-[9px] tracking-[0.14em]"
                      >
                        ACTIVE
                      </span>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-mono text-xs tabular-nums text-[#8A909E] transition-colors group-hover:text-[#F4F5F7]/90">
                      {entry.telemetry}
                    </span>
                    <ArrowRight
                      className={`h-3.5 w-3.5 transition-transform duration-150 ${
                        isHighlighted
                          ? "translate-x-0.5 text-[#F4F5F7]"
                          : "text-[#8A909E]/70"
                      }`}
                    />
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="flex h-10 shrink-0 items-center justify-between border-t border-white/[0.08] bg-[#0C0E13]/45 px-5 font-mono text-[11px] tracking-[0.12em]">
            <Link
              href="/#archive"
              onClick={handleArchiveClick}
              className="text-[#38BDF8] transition-colors hover:text-[#E5B869]"
            >
              [ VIEW ALL {ARCHIVE_PROJECTS.length} ARCHIVE BUILDS -&gt; ]
            </Link>
            <span className="tabular-nums text-[#8A909E]">{ALL_PROJECTS.length} TOTAL SHIPPED</span>
          </div>
        </div>

        {/* Right Zone: Live Morphing 16:10 Obsidian Hardware Preview Chassis */}
        <div
          data-dossier-preview
          className="flex w-[368px] shrink-0 flex-col justify-between bg-[#0C0E13]/45 p-3.5"
        >
          <div className="relative aspect-[16/10] w-full overflow-hidden border border-white/[0.12] bg-[#060709]">
            {/* 4 Corner Crop Marks (+) */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1 left-1.5 z-20 font-mono text-[10px] leading-none text-white/35"
            >
              +
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1 right-1.5 z-20 font-mono text-[10px] leading-none text-white/35"
            >
              +
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1 left-1.5 z-20 font-mono text-[10px] leading-none text-white/35"
            >
              +
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-1.5 bottom-1 z-20 font-mono text-[10px] leading-none text-white/35"
            >
              +
            </span>

            {SPOTLIGHT_NAV_META.map((entry, idx) => {
              const active = idx === previewIdx;
              return (
                <img
                  key={entry.poster}
                  src={entry.poster}
                  alt={`${entry.label} preview poster`}
                  className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform,clip-path] duration-[220ms] ease-out ${
                    active ? "z-10 scale-100 opacity-100" : "z-0 scale-[1.03] opacity-0"
                  }`}
                  style={{
                    clipPath: active ? "inset(0% 0% 0% 0%)" : "inset(0% 0% 10% 0%)",
                  }}
                />
              );
            })}

            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-12 bg-gradient-to-t from-[#060709]/85 to-transparent" />
            <div className="pointer-events-none absolute top-2 right-2.5 z-20 border border-white/[0.14] bg-[#060709]/85 px-2 py-0.5 font-mono text-[10px] tabular-nums tracking-[0.12em] text-[#F4F5F7]">
              PREVIEW // {currentPreview.num}
            </div>
          </div>

          <div className="pt-2.5">
            <div className="flex items-center justify-between gap-2">
              <span
                style={{
                  color: currentPreview.accentHex,
                  borderColor: `${currentPreview.accentHex}44`,
                }}
                className="border bg-[#060709] px-2 py-0.5 font-mono text-[10px] tabular-nums tracking-[0.12em]"
              >
                {currentPreview.pill}
              </span>
              <span className="font-mono text-[10px] tracking-[0.12em] text-[#8A909E]">
                {currentPreview.label}
              </span>
            </div>
            <p className="mt-1.5 line-clamp-2 font-sans text-xs leading-snug text-[#8A909E]">
              {currentPreview.summary}
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
