"use client";

export type WebGPUStage = "FETCHING WEIGHTS" | "COMPILING SHADERS" | "READY";

export interface WebGPUProgress {
  progress: number;
  stage: WebGPUStage;
  text: string;
}

interface ChatCompletionChunk {
  choices?: Array<{
    delta?: {
      content?: string | null;
    };
  }>;
}

interface WebLLMEngine {
  chat: {
    completions: {
      create: (opts: {
        messages: Array<{ role: "system" | "user" | "assistant"; content: string }>;
        stream: true;
        temperature: number;
        max_tokens: number;
      }) => Promise<AsyncIterable<ChatCompletionChunk>>;
    };
  };
}

interface NavigatorGPU {
  requestAdapter?: () => Promise<{
    features?: {
      has?: (feature: string) => boolean;
    };
  } | null>;
}

const MODEL_F16 = "Qwen2.5-0.5B-Instruct-q4f16_1-MLC";
const MODEL_F32 = "Qwen2.5-0.5B-Instruct-q4f32_1-MLC";

let engineInstance: WebLLMEngine | null = null;
let loadingPromise: Promise<WebLLMEngine> | null = null;

export function isDesktopWebGPUAvailable(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }
  const desktopPointer = window.matchMedia(
    "(min-width: 768px) and (pointer: fine)"
  ).matches;
  return desktopPointer && "gpu" in navigator;
}

export function isWebGPUReady(): boolean {
  return engineInstance !== null;
}

function classifyStage(text: string, pct: number): WebGPUStage {
  if (pct >= 100) return "READY";
  if (/compil|shader|pipeline|gpu|wasm/i.test(text)) {
    return "COMPILING SHADERS";
  }
  return "FETCHING WEIGHTS";
}

export async function loadWebGPUEngine(
  onProgress?: (info: WebGPUProgress) => void
): Promise<WebLLMEngine> {
  if (engineInstance) {
    onProgress?.({ progress: 100, stage: "READY", text: "Model ready on WebGPU" });
    return engineInstance;
  }

  if (loadingPromise) {
    return loadingPromise;
  }

  loadingPromise = (async () => {
    try {
      if (!isDesktopWebGPUAvailable()) {
        throw new Error("Desktop WebGPU unavailable in this browser.");
      }

      const gpu = (navigator as Navigator & { gpu?: NavigatorGPU }).gpu;
      const adapter = await gpu?.requestAdapter?.();
      if (!adapter) {
        throw new Error("No WebGPU GPU adapter found.");
      }

      const supportsF16 = Boolean(adapter.features?.has?.("shader-f16"));
      const modelId = supportsF16 ? MODEL_F16 : MODEL_F32;

      onProgress?.({
        progress: 2,
        stage: "FETCHING WEIGHTS",
        text: `Initializing ${modelId}`,
      });

      const webllm = await import("@mlc-ai/web-llm");

      const engine = (await webllm.CreateMLCEngine(modelId, {
        initProgressCallback: (report: { progress?: number; text?: string }) => {
          const pct = Math.min(
            100,
            Math.max(0, Math.round((report.progress ?? 0) * 100))
          );
          const msg = report.text ?? "";
          onProgress?.({
            progress: pct,
            stage: classifyStage(msg, pct),
            text: msg,
          });
        },
      })) as unknown as WebLLMEngine;

      engineInstance = engine;
      onProgress?.({
        progress: 100,
        stage: "READY",
        text: `${modelId} active on WebGPU`,
      });
      return engine;
    } catch (err) {
      engineInstance = null;
      throw err;
    } finally {
      loadingPromise = null;
    }
  })();

  return loadingPromise;
}

export async function streamWebGPUReply(
  userMessage: string,
  groundedFact: string,
  onToken: (accumulated: string) => void
): Promise<string> {
  if (!engineInstance) {
    throw new Error("WebGPU engine is not loaded.");
  }

  const systemContent = [
    "You are a concise portfolio assistant for Vikram Varkoor.",
    "CORE PROFILE: 16 shipped builds (4 Spotlights: Synapse.PL, Forecast Harness, PaperChat, Lumen; 12 Archive builds including Ad Measurement Study, Deriv, Churn, Smart Meter). Strictly 2 published IEEE papers only: IEEE ITEC-AP 2025 and IEEE ICTMOD 2024. Education: BSc Electrical Engineering (AUD) and MSc AI at Heriot-Watt University Dubai with Postgraduate Merit Scholarship and Duffin Family Future Shapers Scholarship.",
    `VERIFIED CONTEXT FOR THIS QUESTION:\n${groundedFact}`,
    "RULES: Answer strictly from the verified facts above in 2 to 4 plain sentences. Never invent metrics, dates, or papers. Use zero em-dashes.",
  ].join("\n\n");

  const stream = await engineInstance.chat.completions.create({
    messages: [
      { role: "system", content: systemContent },
      { role: "user", content: userMessage.slice(0, 500) },
    ],
    stream: true,
    temperature: 0.2,
    max_tokens: 220,
  });

  let fullText = "";
  for await (const chunk of stream) {
    const delta = chunk.choices?.[0]?.delta?.content ?? "";
    if (delta) {
      fullText += delta.replace(/\u2014/g, "-").replace(/\u2013/g, "-");
      onToken(fullText);
    }
  }

  return fullText.trim() || groundedFact;
}
