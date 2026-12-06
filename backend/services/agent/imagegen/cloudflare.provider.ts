import { detectImageMime } from "../vision/vision.validation.js";
import { imageGenConfig } from "./imagegen.config.js";
import { ImageGenError } from "./imagegen.errors.js";

type CloudflareResponse = {
  success?: boolean;
  result?: { image?: string };
  errors?: Array<{ code?: number; message?: string }>;
};

const getCredentials = (): { accountId: string; apiToken: string } => {
  const accountId = (process.env.CLOUDFLARE_ACCOUNT_ID ?? "").trim();
  const apiToken = (process.env.CLOUDFLARE_API_TOKEN ?? "").trim();

  if (!/^[a-f0-9]{32}$/i.test(accountId) || !apiToken) {
    console.error("Image generation: CLOUDFLARE_ACCOUNT_ID / CLOUDFLARE_API_TOKEN missing or invalid");
    throw new ImageGenError(500, "Image generation is not configured yet.");
  }

  return { accountId, apiToken };
};

const mapError = (status: number, message: string): ImageGenError => {
  console.error("Cloudflare image error:", status, message.slice(0, 300));

  if (/nsfw|safety|flagged|filter|moderat/i.test(message)) {
    return new ImageGenError(400, "This prompt was blocked by the image safety filter. Try a different description.");
  }
  if (/allocation|neuron|quota|limit/i.test(message) || status === 429) {
    return new ImageGenError(429, "The free image quota is used up for now. Please try again later.");
  }
  if (status === 401 || status === 403) {
    return new ImageGenError(502, "Image generation is not configured correctly.");
  }

  return new ImageGenError(502, "The image service is unavailable. Please try again later.");
};

export const generateImage = async (prompt: string): Promise<{ buffer: Buffer; mimeType: string }> => {
  const { accountId, apiToken } = getCredentials();
  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${imageGenConfig.model}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), imageGenConfig.timeoutMs);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prompt, steps: imageGenConfig.steps }),
      signal: controller.signal,
    });

    const contentType = response.headers.get("content-type") ?? "";
    let buffer: Buffer;

    if (response.ok && contentType.startsWith("image/")) {
      buffer = Buffer.from(await response.arrayBuffer());
    } else {
      const data = (await response.json().catch(() => ({}))) as CloudflareResponse;

      if (!response.ok || data.success === false) {
        throw mapError(response.status, data.errors?.map((e) => e.message ?? "").join(" ") ?? "");
      }

      const base64 = data.result?.image;
      if (!base64) throw new ImageGenError(502, "The image service returned no image. Please try again.");

      buffer = Buffer.from(base64, "base64");
    }

    const mimeType = detectImageMime(buffer);
    if (!mimeType) throw new ImageGenError(502, "The image service returned an invalid image. Please try again.");

    return { buffer, mimeType };
  } catch (error) {
    if (error instanceof ImageGenError) throw error;

    if (error instanceof Error && error.name === "AbortError") {
      throw new ImageGenError(504, "Image creation took too long. Please try again.");
    }

    console.error("Cloudflare image request failed:", error instanceof Error ? error.message.slice(0, 200) : "unknown");
    throw new ImageGenError(502, "The image service is unavailable. Please try again later.");
  } finally {
    clearTimeout(timer);
  }
};