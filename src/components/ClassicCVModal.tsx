"use client";

import { useEffect } from "react";
import { Download, X } from "lucide-react";

interface ClassicCVModalProps {
  open: boolean;
  onClose: () => void;
}

export default function ClassicCVModal({ open, onClose }: ClassicCVModalProps) {
  useEffect(() => {
    const __cvScrollLock = open;
    document.documentElement.style.overflow = __cvScrollLock ? "hidden" : "";
    document.body.style.overflow = __cvScrollLock ? "hidden" : "";
    return () => { document.documentElement.style.overflow = ""; document.body.style.overflow = ""; };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Classic CV Summary"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="obsidian-card relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-white/10 pb-4">
          <div>
            <p className="font-mono-tech text-[11px] tracking-[0.14em] text-[#E5B869]">
              CURRICULUM VITAE // SNAPSHOT
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold text-[#F4F5F7]">
              Vikram Varkoor
            </h2>
            <p className="mt-0.5 font-mono-tech text-xs text-[#8A909E]">
              MSc AI (Heriot-Watt) &middot; BSc Electrical Engineering (AUD) &middot; Dubai, UAE
            </p>
          </div>

          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-[#8A909E] hover:border-white/25 hover:text-[#F4F5F7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 space-y-5 text-sm text-[#8A909E]">
          <div>
            <h3 className="font-mono-tech text-xs uppercase tracking-wider text-[#F4F5F7]">
              Core Capabilities
            </h3>
            <p className="mt-2 leading-relaxed">
              FPGA hardware acceleration (Zynq-7020, Vitis HLS, Vivado), leak-guarded forecasting &amp;
              data engineering (LightGBM, dbt, DuckDB, PySpark), grounded RAG &amp; multi-agent LLMs
              (FastAPI, Next.js, CrewAI, ONNX), and IoT hardware validation.
            </p>
          </div>

          <div>
            <h3 className="font-mono-tech text-xs uppercase tracking-wider text-[#F4F5F7]">
              Selected Highlights
            </h3>
            <ul className="mt-2 space-y-2 leading-relaxed">
              <li>
                <span className="text-[#F4F5F7]">Synapse.PL / HEAD System:</span>{" "}
                17s end-to-end MRI Alzheimer&apos;s screening on a $269 Zynq-7020 FPGA (1.32s 3D GLCM @ 100 MHz, AUC 0.903).
              </li>
              <li>
                <span className="text-[#F4F5F7]">Forecast Harness &amp; Churn-CLV-DBT:</span>{" "}
                Leak-guarded LightGBM forecasting (-44.3% EU Grid MAE, 94 pytest tests) and 1.06M-row dbt/DuckDB warehouse.
              </li>
              <li>
                <span className="text-[#F4F5F7]">Hardware R&amp;D Intern, Syncrow IoT:</span>{" "}
                422 hours validating 15+ smart home/IoT devices via a standardized 17-step QA protocol.
              </li>
              <li>
                <span className="text-[#F4F5F7]">Scholarships (Heriot-Watt University Dubai):</span>{" "}
                Postgraduate Merit Scholarship &amp; Duffin Family Future Shapers Scholarship.
              </li>
              <li>
                <span className="text-[#F4F5F7]">Publications:</span>{" "}
                IEEE ITEC-AP 2025 &amp; IEEE ICTMOD 2024.
              </li>
            </ul>
          </div>

          <div className="pt-2">
            <a
              href="/Vikram_Varkoor_CV_General.pdf"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#F4F5F7] px-5 py-2.5 font-mono-tech text-xs font-semibold text-[#060709] transition-colors hover:bg-[#E5B869]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Open Full PDF Resume</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
