"use client";

import { useState } from "react";
import { Menu, Sparkles, X } from "lucide-react";
import { cancelActiveAutoScroll } from "@/lib/scrollStore";
import { useShellDrawer } from "@/components/shell/ShellDrawerContext";

interface NavbarProps {
  onOpenCV?: () => void;
  onOpenAskAI?: () => void;
}

const NAV_LINKS = [
  { label: "Research", href: "#research" },
  { label: "Contact", href: "#contact" },
];

export default function Navbar({ onOpenCV, onOpenAskAI }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { activeDrawer, toggleDossiers, openDossiers, toggleAI, closeAll } =
    useShellDrawer();
  const dossiersOpen = activeDrawer === "dossiers";
  const aiOpen = activeDrawer === "ai";

  return (
    <header className="fixed top-4 left-0 right-0 z-40 px-4 sm:px-6">
      <nav
        aria-label="Primary"
        className="mx-auto flex max-w-5xl items-center justify-between rounded-full border border-white/10 bg-[#0C0E13]/75 px-4 py-2.5 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
      >
        <a
          href="#hero"
          onClick={() => {
            cancelActiveAutoScroll();
            closeAll();
          }}
          className="font-mono-tech text-xs font-semibold tracking-[0.14em] text-[#F4F5F7] transition-colors hover:text-[#E5B869]"
        >
          VIKRAM.V
        </a>

        <div className="hidden items-center gap-7 md:flex">
          <button
            type="button"
            aria-expanded={dossiersOpen}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              cancelActiveAutoScroll();
              toggleDossiers();
            }}
            className={`text-sm transition-colors hover:text-[#F4F5F7] ${
              dossiersOpen ? "text-[#F4F5F7]" : "text-[#8A909E]"
            }`}
          >
            Work
            {dossiersOpen && (
              <span className="ml-1.5 font-mono-tech text-[10px] text-[#E5B869]">
                [ - ]
              </span>
            )}
          </button>
          {NAV_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={() => cancelActiveAutoScroll()}
              className="text-sm text-[#8A909E] transition-colors hover:text-[#F4F5F7]"
            >
              {link.label}
            </a>
          ))}
          <button
            type="button"
            onClick={() => {
              cancelActiveAutoScroll();
              closeAll();
              onOpenCV?.();
            }}
            className="text-sm text-[#8A909E] transition-colors hover:text-[#F4F5F7]"
          >
            Resume
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-expanded={aiOpen}
            onClick={() => {
              cancelActiveAutoScroll();
              toggleAI();
              onOpenAskAI?.();
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E5B869]/30 bg-[#E5B869]/10 px-3.5 py-1.5 font-mono-tech text-xs font-medium text-[#E5B869] transition-all hover:border-[#E5B869]/60 hover:bg-[#E5B869]/20"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Ask AI</span>
          </button>

          <button
            type="button"
            aria-label="Toggle Menu"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-[#F4F5F7] md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div className="mx-auto mt-2 max-w-5xl rounded-2xl border border-white/10 bg-[#0C0E13]/95 p-4 backdrop-blur-xl md:hidden">
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setMobileOpen(false);
                cancelActiveAutoScroll();
                openDossiers();
              }}
              className="rounded-lg px-3 py-2 text-left text-sm text-[#F4F5F7] hover:bg-white/5"
            >
              Work
            </button>
            {NAV_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={() => {
                  cancelActiveAutoScroll();
                  setMobileOpen(false);
                }}
                className="rounded-lg px-3 py-2 text-sm text-[#F4F5F7] hover:bg-white/5"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                cancelActiveAutoScroll();
                setMobileOpen(false);
                closeAll();
                onOpenCV?.();
              }}
              className="rounded-lg px-3 py-2 text-left text-sm text-[#F4F5F7] hover:bg-white/5"
            >
              Resume
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
