import { z } from "zod";

const schema = z.object({
  PPT_MAX_SLIDES: z.coerce.number().int().min(3).max(30).default(20),
  PPT_LINK_TTL_DAYS: z.coerce.number().positive().default(7),
  PPT_RATE_LIMIT_PER_MIN: z.coerce.number().int().min(1).default(5),
});

const parsed = schema.safeParse(process.env);
const env = parsed.success ? parsed.data : schema.parse({});

export const pptConfig = {
  maxSlides: env.PPT_MAX_SLIDES,
  linkTtlMs: Math.floor(env.PPT_LINK_TTL_DAYS * 24 * 3600 * 1000),
  rateLimitPerMin: env.PPT_RATE_LIMIT_PER_MIN,
};