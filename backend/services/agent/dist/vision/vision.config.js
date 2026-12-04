"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getVisionConfig = void 0;
const zod_1 = require("zod");
const vision_errors_js_1 = require("./vision.errors.js");
const envSchema = zod_1.z.object({
    GEMINI_VISION_MODEL: zod_1.z.string().min(1),
    VISION_MAX_FILE_SIZE_MB: zod_1.z.coerce.number().positive().default(4),
    VISION_MAX_FILES: zod_1.z.coerce.number().int().min(1).max(5).default(3),
    VISION_MAX_DIMENSION: zod_1.z.coerce.number().int().min(512).default(3072),
    VISION_TIMEOUT_MS: zod_1.z.coerce.number().int().min(5000).default(60000),
    VISION_RATE_LIMIT_PER_MIN: zod_1.z.coerce.number().int().min(1).default(6),
    VISION_MAX_CONCURRENT: zod_1.z.coerce.number().int().min(1).default(2),
});
let cached = null;
// Lazy: key/model remain agents (chat/coding) crash not happen
const getVisionConfig = () => {
    if (cached)
        return cached;
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    const parsed = envSchema.safeParse(process.env);
    if (!apiKey || !parsed.success) {
        console.error("Vision config invalid:", !apiKey ? "GEMINI_API_KEY missing" : parsed.error?.issues.map((i) => i.path.join(".")).join(", "));
        throw new vision_errors_js_1.VisionError(500, "Vision agent is not configured.", "NOT_CONFIGURED");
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
exports.getVisionConfig = getVisionConfig;
