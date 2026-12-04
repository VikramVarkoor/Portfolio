"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  Award,
  Check,
  ChevronDown,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Mail,
  Sparkles,
} from "lucide-react";
import { useShellDrawer } from "@/components/shell/ShellDrawerContext";

const AsciiVolumetricHero = dynamic(
  () => import("@/components/motion/AsciiVolumetricHero"),
  { ssr: false }
);

interface PaperItem {
  id: string;
  venue: string;
  title: string;
  href: string;
  summary: string;
  takeaways: string[];
}

const PAPERS: PaperItem[] = [
  {
    id: "itec-ap-25",
    venue: "IEEE ITEC-AP 2025",
    title: "Smart EV Charging Frameworks: Grid Integration and Demand-Side Optimization",
    href: "https://ieeexplore.ieee.org/abstract/document/11344871",
    summary:
      "Published at IEEE ITEC-AP 2025. Investigates grid-aware electric vehicle charging control and demand-side optimization to stabilize local feeders under high EV penetration.",
    takeaways: [
      "Models coordinated charging schedules that reduce peak feeder stress and improve load factor.",
      "Directly applicable to utility demand-response and smart-grid energy management workflows.",
    ],
  },
  {
    id: "ictmod-24",
    venue: "IEEE ICTMOD 2024",
    title: "Leveraging Machine Learning for Sustainable Microprocessor Utilization",
    href: "https://ieeexplore.ieee.org/document/10878151/",
    summary:
      "Published at IEEE ICTMOD 2024. Evaluates how machine learning models optimize microprocessor resource allocation and energy efficiency under real compute workloads.",
    takeaways: [
      "Analyzes latency, power, and compute trade-offs for sustainable hardware utilization.",
      "Connects low-level microprocessor telemetry directly to ML-driven scheduling.",
    ],
  },
];

interface ResearchAndContactProps {
  onOpenCV?: () => void;
}

export default function ResearchAndContact({ onOpenCV }: ResearchAndContactProps) {
  const researchRef = useRef<HTMLElement | null>(null);
  const contactRef = useRef<HTMLElement | null>(null);
  const [openPaper, setOpenPaper] = useState<string | null>("itec-ap-25");
  const [copiedEmail, setCopiedEmail] = useState(false);
  const { openAI } = useShellDrawer();

  useEffect(() => {
    const mobileMq = window.matchMedia("(max-width: 767px)");
    const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!mobileMq.matches || reducedMq.matches) return;

    const roots = [researchRef.current, contactRef.current].filter(Boolean) as HTMLElement[];
    const targets = roots.flatMap((r) =>
      Array.from(r.querySelectorAll<HTMLElement>("[data-mobile-reveal]"))
    );
    const pending = new Set<HTMLElement>();
    let io: IntersectionObserver | null = null;

    const revealNode = (el: HTMLElement) => {
      if (!pending.has(el)) return;
      pending.delete(el);
      io?.unobserve(el);
      el.style.transition =
        "opacity 520ms cubic-bezier(0.22, 1, 0.36, 1), transform 520ms cubic-bezier(0.22, 1, 0.36, 1), filter 520ms cubic-bezier(0.22, 1, 0.36, 1)";
      el.style.opacity = "1";
      el.style.transform = "translate3d(0, 0, 0)";
      if (el.dataset.mobileBlur === "true") {
        el.style.filter = "blur(0px)";
      }
      const hairline = el.querySelector<HTMLElement>("[data-mobile-hairline]");
      if (hairline) {
        hairline.style.transition = "transform 620ms cubic-bezier(0.22, 1, 0.36, 1) 90ms";
        hairline.style.transform = "scaleX(1)";
      }
    };

    const checkInView = () => {
      const cutoff = window.innerHeight - 16;
      for (const el of Array.from(pending)) {
        if (el.getBoundingClientRect().top <= cutoff) {
          revealNode(el);
        }
      }
    };

    io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            revealNode(entry.target as HTMLElement);
          }
        }
      },
      { threshold: 0.05, rootMargin: "0px 0px -20px 0px" }
    );

    for (const el of targets) {
      if (el.getBoundingClientRect().top > window.innerHeight * 0.94) {
        el.style.opacity = "0";
        el.style.transform = "translate3d(0, 18px, 0)";
        if (el.dataset.mobileBlur === "true") {
          el.style.filter = "blur(6px)";
        }
        const hairline = el.querySelector<HTMLElement>("[data-mobile-hairline]");
        if (hairline) {
          hairline.style.transformOrigin = "left";
          hairline.style.transform = "scaleX(0)";
        }
        pending.add(el);
        io.observe(el);
      }
    }

    const onScroll = () => {
      if (pending.size > 0) checkInView();
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      io?.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const handleCopyEmail = () => {
    navigator.clipboard?.writeText("vvikram0301@gmail.com");
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 2000);
  };

  return (
    <>
      {/* 03 // EDUCATION & PUBLISHED RESEARCH (ORIGINAL CARDS, 2 IEEE PAPERS) */}
      <section ref={researchRef} id="research" className="relative z-10 mx-auto w-full max-w-5xl px-4 py-20 sm:px-6 sm:py-24">
        <div data-mobile-reveal data-mobile-blur="true" className="mb-10">
          <p className="font-mono-tech text-xs tracking-[0.14em] text-[#38BDF8]">
            03 // CREDENTIALS &amp; IEEE PUBLICATIONS
          </p>
          <h2 className="font-display mt-2 text-3xl font-bold text-[#F4F5F7] sm:text-4xl">
            Education &amp; Research{" "}
            <span className="font-mono-tech align-top text-sm font-normal text-[#8A909E]">
              (0{PAPERS.length} PUBLISHED)
            </span>
          </h2>
        </div>

        {/* Side-by-Side Education Cards with Monochrome Crest Monograms */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Heriot-Watt University Dubai */}
          <div
            data-mobile-reveal
            className="obsidian-card group relative flex flex-col justify-between overflow-hidden rounded-2xl p-5 transition-colors duration-[800ms] hover:border-white/25 sm:p-6"
          >
            <span
              aria-hidden="true"
              data-mobile-hairline
              className="pointer-events-none absolute top-0 right-0 left-0 h-[1px] bg-gradient-to-r from-transparent via-[#E5B869]/80 to-transparent md:hidden"
            />
            <div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="font-mono-tech text-[11px] tracking-[0.12em] text-[#E5B869]">
                    IN PROGRESS // STARTED SEP 2026
                  </span>
                  <h3 className="font-display mt-2 text-xl font-semibold text-[#F4F5F7]">
                    Heriot-Watt University Dubai
                  </h3>
                  <p className="mt-1 font-mono-tech text-xs text-[#F4F5F7]/80">
                    MSc Artificial Intelligence
                  </p>
                </div>

                <div className="flex h-12 w-24 shrink-0 items-center justify-end">
                  <img
                    src="/logos/heriot-watt.png"
                    alt="Heriot-Watt University"
                    className="max-h-10 w-auto object-contain brightness-150 opacity-90"
                  />
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#8A909E]">
                Postgraduate specialization in Machine Learning, Data Mining, Applied AI Systems,
                and Robotic Kinematics &amp; Neural Control (Webots).
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <a
                href="https://www.hw.ac.uk/dubai/study/fees-and-funding/scholarships-and-discounts/the-duffin-family-future-shapers-scholarship"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex max-w-full items-center gap-2 rounded-xl border border-[#E5B869]/35 bg-[#E5B869]/10 px-3 py-1.5 font-mono-tech text-xs leading-snug text-[#E5B869] transition-all hover:border-[#E5B869]/70 hover:bg-[#E5B869]/20 active:scale-[0.98] active:border-[#E5B869] sm:rounded-full"
              >
                <Award className="h-3.5 w-3.5 shrink-0" />
                <span>Duffin Family Future Shapers Scholarship</span>
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>

              <span className="inline-flex max-w-full items-center gap-2 rounded-xl border border-[#E5B869]/35 bg-[#E5B869]/10 px-3 py-1.5 font-mono-tech text-xs leading-snug text-[#E5B869] sm:rounded-full">
                <Award className="h-3.5 w-3.5 shrink-0" />
                <span>Postgraduate Merit Scholarship</span>
              </span>
            </div>
          </div>

          {/* American University in Dubai */}
          <div
            data-mobile-reveal
            className="obsidian-card group relative flex flex-col justify-between overflow-hidden rounded-2xl p-5 transition-colors duration-[800ms] hover:border-white/25 sm:p-6"
          >
            <span
              aria-hidden="true"
              data-mobile-hairline
              className="pointer-events-none absolute top-0 right-0 left-0 h-[1px] bg-gradient-to-r from-transparent via-[#38BDF8]/80 to-transparent md:hidden"
            />
            <div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="font-mono-tech text-[11px] tracking-[0.12em] text-[#38BDF8]">
                    COMPLETED // GRADUATED MAY 2026
                  </span>
                  <h3 className="font-display mt-2 text-xl font-semibold text-[#F4F5F7]">
                    American University in Dubai
                  </h3>
                  <p className="mt-1 font-mono-tech text-xs text-[#F4F5F7]/80">
                    BSc Electrical Engineering
                  </p>
                </div>

                <div className="flex h-12 w-24 shrink-0 items-center justify-end">
                  <img
                    src="/logos/aud.png"
                    alt="American University in Dubai"
                    className="max-h-11 w-auto object-contain opacity-95"
                  />
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#8A909E]">
                Focus in FPGA Hardware Acceleration (Zynq-7020, Vitis HLS, Vivado), Digital Signal
                Processing, Embedded Systems, PCB Design, and Smart Grid Power Engineering.
              </p>
            </div>

            <div className="mt-5 font-mono-tech text-[11px] text-[#8A909E]">
              SENIOR DESIGN: SYNAPSE.PL (17S ZYNQ-7020 ALZHEIMER&apos;S ACCELERATOR)
            </div>
          </div>
        </div>

        {/* Published IEEE Papers Only (Strictly 2 Published) */}
        <div className="mt-10 space-y-3">
          {PAPERS.map((paper, idx) => {
            const isOpen = openPaper === paper.id;
            return (
              <div
                key={paper.id}
                data-ieee-paper={paper.venue}
                data-mobile-reveal
                className="obsidian-card overflow-hidden rounded-2xl transition-colors duration-[700ms] hover:border-white/25"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenPaper(isOpen ? null : paper.id)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left transition-transform active:scale-[0.99] sm:px-6"
                >
                  <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-4">
                    <span className="font-mono-tech shrink-0 text-xs text-[#E5B869]">
                      0{idx + 1} // {paper.venue}
                    </span>
                    <span className="font-display text-base font-semibold text-[#F4F5F7] sm:text-lg">
                      {paper.title}
                    </span>
                  </div>

                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#8A909E] transition-transform duration-[700ms] ${
                      isOpen ? "rotate-180 text-[#E5B869]" : ""
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="border-t border-white/[0.06] px-6 py-5">
                    <p className="text-sm leading-relaxed text-[#8A909E]">{paper.summary}</p>
                    <ul className="mt-3.5 space-y-2">
                      {paper.takeaways.map((point) => (
                        <li
                          key={point}
                          className="flex items-start gap-2.5 text-xs leading-relaxed text-[#F4F5F7]/85"
                        >
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#38BDF8]" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                    <a
                      href={paper.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex items-center gap-1.5 font-mono-tech text-xs text-[#E5B869] hover:underline"
                    >
                      <span>View on IEEE Xplore</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 04 // INTERACTIVE VOLUMETRIC ASCII CONTACT STAGE */}
      <footer
        ref={contactRef}
        id="contact"
        className="relative z-10 w-full overflow-x-clip"
      >
        {/* Full-bleed Pointer-Reactive Volumetric ASCII Stage with soft top/bottom vignette mask */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            maskImage:
              "linear-gradient(to bottom, transparent 0%, black 12%, black 94%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, transparent 0%, black 12%, black 94%, transparent 100%)",
          }}
        >
          <AsciiVolumetricHero ambient hostRef={contactRef} className="h-full w-full" />
          {/* Soft dark radial falloff behind left Contact CTA copy/buttons */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 56% 78% at 24% 52%, rgba(6,7,9,0.74) 0%, rgba(6,7,9,0.34) 55%, rgba(6,7,9,0) 100%)",
            }}
          />
        </div>

        {/* Crisp Overlaid Foreground Contact Block */}
        <div
          data-mobile-reveal
          className="relative z-10 mx-auto w-full max-w-5xl px-4 pt-20 pb-14 sm:px-6"
        >
          <div data-mobile-reveal data-mobile-blur="true" className="max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E5B869]/30 bg-[#0C0E13]/75 px-3 py-1 font-mono-tech text-[11px] tracking-[0.14em] text-[#E5B869] backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-[#E5B869] shadow-[0_0_8px_#E5B869]" />
              <span>04 // DIRECT CHANNEL · DUBAI, UAE</span>
            </div>

            <h2 className="font-display mt-5 text-3xl font-bold !tracking-[-0.04em] text-[#F4F5F7] sm:text-5xl">
              Hardware discipline. Production AI speed.
            </h2>

            <p className="mt-3 font-sans text-[15px] leading-relaxed text-[#8A909E] sm:text-base">
              I build systems that cut latency and cost at the architecture layer: 17-second FPGA medical screening, leakage-proof forecasting, and resilient multi-model backends.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
            {/* Primary Direct Email Copy + mailto */}
            <div className="col-span-2 flex min-h-[44px] w-full items-center justify-between gap-2 rounded-full border border-[#E5B869]/45 bg-[#0C0E13]/80 pr-2 pl-4 backdrop-blur-md transition-all hover:border-[#E5B869] active:scale-[0.98] active:border-[#E5B869] sm:inline-flex sm:w-auto sm:justify-start sm:gap-1.5">
              <button
                type="button"
                data-copy-email
                onClick={handleCopyEmail}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 font-mono-tech text-xs text-[#F4F5F7] transition-colors hover:text-[#E5B869] sm:flex-initial sm:justify-start"
              >
                {copiedEmail ? (
                  <Check className="h-3.5 w-3.5 text-[#E5B869]" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-[#E5B869]" />
                )}
                <span className={copiedEmail ? "text-[#E5B869]" : ""}>
                  {copiedEmail ? "COPIED TO CLIPBOARD [OK]" : "COPY EMAIL"}
                </span>
              </button>
              <a
                href="mailto:vvikram0301@gmail.com"
                aria-label="Email vvikram0301@gmail.com"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#060709]/80 text-[#8A909E] transition-colors hover:border-[#E5B869]/60 hover:text-[#E5B869] sm:h-7 sm:w-7"
              >
                <Mail className="h-3.5 w-3.5" />
              </a>
            </div>

            <a
              href="https://linkedin.com/in/vikram-varkoor"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-[#0C0E13]/80 px-4 py-2.5 font-mono-tech text-xs text-[#F4F5F7] backdrop-blur-md transition-all hover:border-[#E5B869]/60 hover:text-[#E5B869] active:scale-[0.98] active:border-[#E5B869] sm:w-auto"
            >
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                <rect width="4" height="12" x="2" y="9" />
                <circle cx="4" cy="4" r="2" />
              </svg>
              <span>LinkedIn</span>
            </a>

            <a
              href="https://github.com/VikramVarkoor"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-[#0C0E13]/80 px-4 py-2.5 font-mono-tech text-xs text-[#F4F5F7] backdrop-blur-md transition-all hover:border-[#E5B869]/60 hover:text-[#E5B869] active:scale-[0.98] active:border-[#E5B869] sm:w-auto"
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>GitHub</span>
            </a>

            <div className="col-span-2 flex min-h-[44px] w-full items-center justify-between gap-2 rounded-full border border-white/15 bg-[#0C0E13]/80 pr-2 pl-4 backdrop-blur-md transition-all hover:border-[#38BDF8]/60 active:scale-[0.98] active:border-[#38BDF8] sm:inline-flex sm:w-auto sm:justify-start sm:gap-1.5">
              <button
                type="button"
                onClick={onOpenCV}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 font-mono-tech text-xs text-[#F4F5F7] transition-colors hover:text-[#38BDF8] sm:flex-initial sm:justify-start"
              >
                <FileText className="h-3.5 w-3.5 text-[#38BDF8]" />
                <span>Resume / CV</span>
              </button>
              <a
                href="/Vikram_Varkoor_CV_General.pdf"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Download Resume PDF"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#060709]/80 text-[#8A909E] transition-colors hover:border-[#38BDF8]/60 hover:text-[#38BDF8] sm:h-7 sm:w-7"
              >
                <Download className="h-3.5 w-3.5" />
              </a>
            </div>

            <button
              type="button"
              data-contact-ask-ai
              onClick={openAI}
              className="col-span-2 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#E5B869]/40 bg-[#E5B869]/15 px-4 py-2.5 font-mono-tech text-xs font-medium text-[#E5B869] backdrop-blur-md transition-all hover:border-[#E5B869] hover:bg-[#E5B869]/25 active:scale-[0.98] active:border-[#E5B869] sm:w-auto"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>[ ASK AI ]</span>
            </button>
          </div>

          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/[0.08] pt-6 font-mono-tech text-[11px] text-[#8A909E] sm:flex-row">
            <span>VIKRAM VARKOOR // DUBAI, UAE</span>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="inline-flex min-h-[36px] items-center rounded-full border border-white/15 bg-[#0C0E13]/80 px-3.5 py-1 font-mono-tech text-[11px] text-[#F4F5F7] backdrop-blur-md transition-all hover:border-[#E5B869]/60 hover:text-[#E5B869] active:scale-[0.96] active:border-[#E5B869]"
            >
              [ &uarr; TOP ]
            </button>
          </div>
        </div>
      </footer>
    </>
  );
}
