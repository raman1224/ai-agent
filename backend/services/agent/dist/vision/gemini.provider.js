"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getVisionProvider = void 0;
const genai_1 = require("@google/genai");
const vision_config_js_1 = require("./vision.config.js");
const vision_errors_js_1 = require("./vision.errors.js");
const getProperty = (value, key) => {
    if (typeof value !== "object" || value === null || !(key in value))
        return undefined;
    return value[key];
};
const getNumericProperty = (value, key) => {
    const property = getProperty(value, key);
    return typeof property === "number" && Number.isInteger(property) ? property : undefined;
};
const toVisionError = (error) => {
    if (error instanceof vision_errors_js_1.VisionError)
        return error;
    const status = getNumericProperty(error, "status") ??
        getNumericProperty(error, "statusCode") ??
        getNumericProperty(getProperty(error, "response"), "status") ??
        getNumericProperty(getProperty(error, "cause"), "status");
    const message = error instanceof Error ? error.message : "";
    console.error("Gemini request failed:", status ?? "no HTTP status", error instanceof Error ? error.name : "unknown error");
    if (status === 429) {
        return new vision_errors_js_1.VisionError(429, "The AI service is busy right now. Please try again in a moment.", "PROVIDER_RATE_LIMIT");
    }
    if (status === 401) {
        return new vision_errors_js_1.VisionError(502, "Gemini rejected the API key. Check GEMINI_API_KEY or GOOGLE_API_KEY in the agent service environment.", "PROVIDER_AUTH");
    }
    if (status === 403) {
        return new vision_errors_js_1.VisionError(502, "Gemini denied this request. Check the API key permissions, billing, and access to the configured model.", "PROVIDER_FORBIDDEN");
    }
    if (status === 404) {
        return new vision_errors_js_1.VisionError(502, "Gemini could not find the configured model. Check GEMINI_VISION_MODEL in the agent service environment.", "PROVIDER_MODEL_NOT_FOUND");
    }
    if (status === 408 || /abort|timeout|timed out/i.test(message)) {
        return new vision_errors_js_1.VisionError(504, "The AI took too long to respond. Please try again.", "PROVIDER_TIMEOUT");
    }
    if (status === 400) {
        return new vision_errors_js_1.VisionError(502, "The AI could not process this image or request.", "PROVIDER_BAD_REQUEST");
    }
    if (status !== undefined && status >= 500) {
        return new vision_errors_js_1.VisionError(502, "Gemini is temporarily unavailable. Please try again shortly.", "PROVIDER_UNAVAILABLE");
    }
    return new vision_errors_js_1.VisionError(502, "The AI service is unavailable. Please try again later.", "PROVIDER_ERROR");
};
class GeminiVisionProvider {
    client;
    model;
    constructor(apiKey, model, timeoutMs) {
        this.client = new genai_1.GoogleGenAI({ apiKey, httpOptions: { timeout: timeoutMs } });
        this.model = model;
    }
    async analyze(input) {
        try {
            const response = await this.client.models.generateContent({
                model: this.model,
                contents: [
                    {
                        role: "user",
                        parts: [
                            ...input.images.map((image) => ({
                                inlineData: { mimeType: image.mimeType, data: image.base64 },
                            })),
                            { text: input.prompt },
                        ],
                    },
                ],
                config: {
                    systemInstruction: input.systemInstruction,
                    temperature: 0.2,
                    maxOutputTokens: 4096,
                },
            });
            const text = response.text?.trim();
            if (!text) {
                throw new vision_errors_js_1.VisionError(502, "The AI could not produce an answer for this image. Try another image or question.", "EMPTY_RESPONSE");
            }
            return text;
        }
        catch (error) {
            throw toVisionError(error);
        }
    }
}
let provider = null;
const getVisionProvider = () => {
    if (provider)
        return provider;
    const config = (0, vision_config_js_1.getVisionConfig)();
    provider = new GeminiVisionProvider(config.apiKey, config.model, config.timeoutMs);
    return provider;
};
exports.getVisionProvider = getVisionProvider;
