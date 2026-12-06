import { getVisionConfig } from "./vision.config.js";
import { VisionError } from "./vision.errors.js";

export type VisionImage = { mimeType: string; base64: string };

export interface VisionProvider {
  analyze(input: {
    images: VisionImage[];
    prompt: string;
    systemInstruction: string;
  }): Promise<string>;
}

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

type GroqResponse = {
  choices?: Array<{ message?: { content?: unknown } }>;
  error?: { message?: string; code?: string; type?: string };
};

const contentToText = (content: unknown): string => {
  if (typeof content === "string") return content;

  if (Array.isArray(content)) {
    return content
      .map((part: unknown) =>
        part && typeof part === "object" && "text" in part && typeof (part as { text: unknown }).text === "string"
          ? (part as { text: string }).text
          : ""
      )
      .join("");
  }

  return "";
};

const cleanAnswer = (text: string): string => text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();

const mapGroqError = (status: number, message: string): VisionError => {
  console.error("Groq vision error:", status, message.slice(0, 300));

  if (status === 401 || status === 403) {
    return new VisionError(502, "The AI service is not configured correctly.", "PROVIDER_AUTH");
  }
  if (status === 404) {
    return new VisionError(502, "The vision model is not available. Please contact the site owner.", "MODEL_NOT_FOUND");
  }
  if (status === 413) {
    return new VisionError(413, "The images are too large for the AI service. Try smaller images.", "PAYLOAD_TOO_LARGE");
  }
  if (status === 429) {
    return new VisionError(429, "The AI service is busy right now. Please try again in a moment.", "PROVIDER_RATE_LIMIT");
  }
  if (status === 400 || status === 422) {
    return new VisionError(502, "The AI could not process this image or request.", "PROVIDER_BAD_REQUEST");
  }

  return new VisionError(502, "The AI service is unavailable. Please try again later.", "PROVIDER_ERROR");
};

class GroqVisionProvider implements VisionProvider {
  async analyze(input: { images: VisionImage[]; prompt: string; systemInstruction: string }): Promise<string> {
    const config = getVisionConfig();

    const body = {
      model: config.model,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: `${input.systemInstruction}\n\n${input.prompt}` },
            ...input.images.map((image) => ({
              type: "image_url",
              image_url: { url: `data:${image.mimeType};base64,${image.base64}` },
            })),
          ],
        },
      ],
      temperature: 0.2,
      max_completion_tokens: 4096,
    };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.timeoutMs);

    try {
      const response = await fetch(GROQ_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      const data = (await response.json().catch(() => ({}))) as GroqResponse;

      if (!response.ok) {
        throw mapGroqError(response.status, data.error?.message ?? "");
      }

      const text = cleanAnswer(contentToText(data.choices?.[0]?.message?.content));

      if (!text) {
        throw new VisionError(
          502,
          "The AI could not produce an answer for this image. Try another image or question.",
          "EMPTY_RESPONSE"
        );
      }

      return text;
    } catch (error) {
      if (error instanceof VisionError) throw error;

      if (error instanceof Error && error.name === "AbortError") {
        throw new VisionError(504, "The AI took too long to respond. Please try again.", "PROVIDER_TIMEOUT");
      }

      console.error("Groq vision request failed:", error instanceof Error ? error.message.slice(0, 200) : "unknown");
      throw new VisionError(502, "The AI service is unavailable. Please try again later.", "PROVIDER_ERROR");
    } finally {
      clearTimeout(timer);
    }
  }
}

let provider: VisionProvider | null = null;

export const getVisionProvider = (): VisionProvider => {
  if (!provider) provider = new GroqVisionProvider();
  return provider;
};