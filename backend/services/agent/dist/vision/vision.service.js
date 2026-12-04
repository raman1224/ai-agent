"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyzeImages = void 0;
const sharp_1 = __importDefault(require("sharp"));
const gemini_provider_js_1 = require("./gemini.provider.js");
const vision_config_js_1 = require("./vision.config.js");
const vision_prompts_js_1 = require("./vision.prompts.js");
const vision_validation_js_1 = require("./vision.validation.js");
const vision_errors_js_1 = require("./vision.errors.js");
sharp_1.default.cache(false);
sharp_1.default.concurrency(1);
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
            return { mimeType, base64: file.buffer.toString("base64") };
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
        return { mimeType, base64: output.toString("base64") };
    }
    catch (error) {
        if (error instanceof vision_errors_js_1.VisionError)
            throw error;
        throw new vision_errors_js_1.VisionError(400, "The image is corrupted, too large, or unreadable.", "INVALID_IMAGE");
    }
};
const analyzeImages = async (files, prompt) => {
    const images = [];
    for (const file of files) {
        images.push(await prepareImage(file));
    }
    return (0, gemini_provider_js_1.getVisionProvider)().analyze({
        images,
        prompt: (0, vision_prompts_js_1.buildUserPrompt)(prompt, images.length),
        systemInstruction: vision_prompts_js_1.VISION_SYSTEM_PROMPT,
    });
};
exports.analyzeImages = analyzeImages;
