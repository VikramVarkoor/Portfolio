import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter } from "next/font/google";
import GlobalShell from "@/components/shell/GlobalShell";
import "./globals.css";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Vikram Varkoor | Silicon Acceleration & Applied AI",
  description:
    "Electrical Engineering graduate and MSc AI student building FPGA hardware accelerators, causal ML pipelines, and multi-agent LLM systems.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${geist.variable} ${inter.variable} ${geistMono.variable} dark`}
    >
      <body className="bg-[#060709] text-[#F4F5F7] selection:bg-[#E5B869]/25 selection:text-[#F4F5F7]">
        <div className="obsidian-noise" aria-hidden="true" />
        <GlobalShell>{children}</GlobalShell>
      </body>
    </html>
  );
}
