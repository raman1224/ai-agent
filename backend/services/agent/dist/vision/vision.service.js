"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyzeImages = void 0;
const sharp_1 = __importDefault(require("sharp"));
const groq_provider_js_1 = require("./groq.provider.js");
const vision_config_js_1 = require("./vision.config.js");
const vision_prompts_js_1 = require("./vision.prompts.js");
const vision_validation_js_1 = require("./vision.validation.js");
const vision_errors_js_1 = require("./vision.errors.js");
sharp_1.default.cache(false);
sharp_1.default.concurrency(1);
const MAX_TOTAL_BASE64_CHARS = 3_600_000;
const FALLBACK_STEPS = [
    { dimension: 1600, quality: 82 },
    { dimension: 1280, quality: 78 },
    { dimension: 1024, quality: 74 },
    { dimension: 768, quality: 70 },
];
const prepareImage = async (file) => {
    const config = (0, vision_config_js_1.getVisionConfig)();
    const mimeType = (0, vision_validation_js_1.detectImageMime)(file.buffer);
    if (!mimeType) {
        throw new vision_errors_js_1.VisionError(400, "Unsupported or corrupted image. Use JPG, PNG or WEBP.", "INVALID_IMAGE");
    }
    try {
        const metadata = await (0, sharp_1.default)(file.buffer, { limitInputPixels: config.maxPixels }).metadata();
        if (!metadata.width || !metadata.height) {
            throw new vision_errors_js_1.VisionError(400, "The image could not be read.", "INVALID_IMAGE");
        }
        const needsResize = Math.max(metadata.width, metadata.height) > config.maxDimension;
        const needsRotate = (metadata.orientation ?? 1) > 1;
        if (!needsResize && !needsRotate) {
            return { mimeType, base64: file.buffer.toString("base64"), source: file.buffer };
        }
        let pipeline = (0, sharp_1.default)(file.buffer, { limitInputPixels: config.maxPixels }).rotate();
        if (needsResize) {
            pipeline = pipeline.resize({
                width: config.maxDimension,
                height: config.maxDimension,
                fit: "inside",
                withoutEnlargement: true,
            });
        }
        const output = mimeType === "image/png"
            ? await pipeline.png().toBuffer()
            : mimeType === "image/webp"
                ? await pipeline.webp({ quality: 90 }).toBuffer()
                : await pipeline.jpeg({ quality: 90 }).toBuffer();
        return { mimeType, base64: output.toString("base64"), source: file.buffer };
    }
    catch (error) {
        if (error instanceof vision_errors_js_1.VisionError)
            throw error;
        throw new vision_errors_js_1.VisionError(400, "The image is corrupted, too large, or unreadable.", "INVALID_IMAGE");
    }
};
const encodeJpeg = async (source, dimension, quality) => {
    const config = (0, vision_config_js_1.getVisionConfig)();
    const output = await (0, sharp_1.default)(source, { limitInputPixels: config.maxPixels })
        .rotate()
        .resize({ width: dimension, height: dimension, fit: "inside", withoutEnlargement: true })
        .flatten({ background: "#ffffff" })
        .jpeg({ quality })
        .toBuffer();
    return { mimeType: "image/jpeg", base64: output.toString("base64") };
};
const totalChars = (images) => images.reduce((sum, image) => sum + image.base64.length, 0);
const fitBudget = async (prepared) => {
    let images = prepared.map(({ mimeType, base64 }) => ({ mimeType, base64 }));
    if (totalChars(images) <= MAX_TOTAL_BASE64_CHARS)
        return images;
    try {
        for (const step of FALLBACK_STEPS) {
            const next = [];
            for (const item of prepared) {
                next.push(await encodeJpeg(item.source, step.dimension, step.quality)); // एकपटकमा एउटा: RAM बचत
            }
            images = next;
            if (totalChars(images) <= MAX_TOTAL_BASE64_CHARS)
                return images;
        }
    }
    catch {
        throw new vision_errors_js_1.VisionError(400, "The image is corrupted, too large, or unreadable.", "INVALID_IMAGE");
    }
    throw new vision_errors_js_1.VisionError(413, "The images are too large. Try fewer or smaller images.", "PAYLOAD_TOO_LARGE");
};
const analyzeImages = async (files, prompt) => {
    const prepared = [];
    for (const file of files) {
        prepared.push(await prepareImage(file));
    }
    const images = await fitBudget(prepared);
    return (0, groq_provider_js_1.getVisionProvider)().analyze({
        images,
        prompt: (0, vision_prompts_js_1.buildUserPrompt)(prompt, images.length),
        systemInstruction: vision_prompts_js_1.VISION_SYSTEM_PROMPT,
    });
};
exports.analyzeImages = analyzeImages;
