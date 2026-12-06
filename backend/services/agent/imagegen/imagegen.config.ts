
import { z } from "zod";

const schema = z.object({
  IMAGE_GEN_MODEL: z.string().min(3).default("@cf/black-forest-labs/flux-1-schnell"),
  IMAGE_GEN_STEPS: z.coerce.number().int().min(1).max(8).default(4),
  IMAGE_GEN_DAILY_LIMIT: z.coerce.number().int().min(1).default(15),
  IMAGE_RATE_LIMIT_PER_MIN: z.coerce.number().int().min(1).default(3),
  IMAGE_TTL_DAYS: z.coerce.number().positive().default(14),
  IMAGE_GEN_TIMEOUT_MS: z.coerce.number().int().min(5000).default(60000),
});

const parsed = schema.safeParse(process.env);
const env = parsed.success ? parsed.data : schema.parse({});

export const imageGenConfig = {
  model: env.IMAGE_GEN_MODEL,
  steps: env.IMAGE_GEN_STEPS,
  dailyLimit: env.IMAGE_GEN_DAILY_LIMIT,
  rateLimitPerMin: env.IMAGE_RATE_LIMIT_PER_MIN,
  ttlMs: Math.floor(env.IMAGE_TTL_DAYS * 24 * 3600 * 1000),
  timeoutMs: env.IMAGE_GEN_TIMEOUT_MS,
};