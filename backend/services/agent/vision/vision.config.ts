import { z } from "zod";
import { VisionError } from "./vision.errors.js";

const envSchema = z.object({
  GEMINI_VISION_MODEL: z.string().min(1),
  VISION_MAX_FILE_SIZE_MB: z.coerce.number().positive().default(4),
  VISION_MAX_FILES: z.coerce.number().int().min(1).max(5).default(3),
  VISION_MAX_DIMENSION: z.coerce.number().int().min(512).default(3072),
  VISION_TIMEOUT_MS: z.coerce.number().int().min(5000).default(60000),
  VISION_RATE_LIMIT_PER_MIN: z.coerce.number().int().min(1).default(6),
  VISION_MAX_CONCURRENT: z.coerce.number().int().min(1).default(2),
});

export type VisionConfig = {
  apiKey: string;
  model: string;
  maxFileBytes: number;
  maxFiles: number;
  maxDimension: number;
  maxPixels: number;
  timeoutMs: number;
  rateLimitPerMin: number;
  maxConcurrent: number;
};

let cached: VisionConfig | null = null;

// Lazy: key/model remain agents (chat/coding) crash not happen
export const getVisionConfig = (): VisionConfig => {
  if (cached) return cached;

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  const parsed = envSchema.safeParse(process.env);

  if (!apiKey || !parsed.success) {
    console.error(
      "Vision config invalid:",
      !apiKey ? "GEMINI_API_KEY missing" : parsed.error?.issues.map((i) => i.path.join(".")).join(", ")
    );
    throw new VisionError(500, "Vision agent is not configured.", "NOT_CONFIGURED");
  }

  const env = parsed.data;

  cached = {
    apiKey,
    model: env.GEMINI_VISION_MODEL,
    maxFileBytes: Math.floor(env.VISION_MAX_FILE_SIZE_MB * 1024 * 1024),
    maxFiles: env.VISION_MAX_FILES,
    maxDimension: env.VISION_MAX_DIMENSION,
    maxPixels: 40_000_000,
    timeoutMs: env.VISION_TIMEOUT_MS,
    rateLimitPerMin: env.VISION_RATE_LIMIT_PER_MIN,
    maxConcurrent: env.VISION_MAX_CONCURRENT,
  };

  return cached;
};