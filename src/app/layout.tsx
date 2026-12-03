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
  metadataBase: new URL("https://vikramvarkoor.vercel.app"),
  title: "Vikram Varkoor | Silicon Acceleration & Applied AI",
  description:
    "Electrical Engineering graduate and MSc AI student shipping 16 systems across Zynq FPGA hardware accelerators, causal ML pipelines, and multi-agent AI.",
  openGraph: {
    title: "Vikram Varkoor | Silicon Acceleration & Applied AI",
    description:
      "Hardware-to-AI portfolio featuring 16 shipped builds: Zynq-7020 FPGA accelerators, causal incrementality experiments, demand forecasting, and grounded multi-LLM systems.",
    url: "https://vikramvarkoor.vercel.app",
    siteName: "Vikram Varkoor Portfolio",
    type: "website",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Vikram Varkoor | Silicon Acceleration & Applied AI",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Vikram Varkoor | Silicon Acceleration & Applied AI",
    description:
      "Hardware-to-AI portfolio spanning Zynq FPGA acceleration, causal inference across 16.1M users, forecasting, and grounded multi-LLM orchestration.",
    images: ["/opengraph-image"],
  },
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
