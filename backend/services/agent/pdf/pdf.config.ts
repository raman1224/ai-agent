import { z } from "zod";

const schema = z.object({
  PDF_MAX_UPLOAD_MB: z.coerce.number().positive().default(4),
  PDF_MAX_PAGES: z.coerce.number().int().min(1).default(100),
  PDF_MAX_TEXT_CHARS: z.coerce.number().int().min(1000).default(300000),
  PDF_CONTEXT_CHARS: z.coerce.number().int().min(2000).default(12000),
  PDF_DOC_TTL_HOURS: z.coerce.number().positive().default(6),
  PDF_LINK_TTL_DAYS: z.coerce.number().positive().default(7),
  PDF_RATE_LIMIT_PER_MIN: z.coerce.number().int().min(1).default(6),
  PDF_MAX_CONCURRENT: z.coerce.number().int().min(1).default(2),
});

const parsed = schema.safeParse(process.env);
const env = parsed.success ? parsed.data : schema.parse({});

export const pdfConfig = {
  maxUploadBytes: Math.floor(env.PDF_MAX_UPLOAD_MB * 1024 * 1024),
  maxPages: env.PDF_MAX_PAGES,
  maxTextChars: env.PDF_MAX_TEXT_CHARS,
  contextChars: env.PDF_CONTEXT_CHARS,
  docTtlSeconds: Math.floor(env.PDF_DOC_TTL_HOURS * 3600),
  linkTtlMs: Math.floor(env.PDF_LINK_TTL_DAYS * 24 * 3600 * 1000),
  rateLimitPerMin: env.PDF_RATE_LIMIT_PER_MIN,
  maxConcurrent: env.PDF_MAX_CONCURRENT,
};