"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyzeImagesController = void 0;
const axios_1 = __importDefault(require("axios"));
const memory_js_1 = require("../config/memory.js");
const vision_config_js_1 = require("../vision/vision.config.js");
const vision_errors_js_1 = require("../vision/vision.errors.js");
const vision_limiter_js_1 = require("../vision/vision.limiter.js");
const vision_service_js_1 = require("../vision/vision.service.js");
const vision_validation_js_1 = require("../vision/vision.validation.js");
const saveToChatService = async (userId, conversationId, role, content) => {
    await axios_1.default.post(`${process.env.CHAT_SERVICE}/save-message`, { conversationId, role, content }, { headers: { "x-user-id": userId }, timeout: 10_000 });
};
const analyzeImagesController = async (req, res) => {
    let release = null;
    try {
        const header = req.headers["x-user-id"];
        const userId = typeof header === "string" ? header.trim() : "";
        if (!userId) {
            throw new vision_errors_js_1.VisionError(401, "Please log in to use the Vision Agent.", "UNAUTHORIZED");
        }
        const config = (0, vision_config_js_1.getVisionConfig)();
        const parsed = vision_validation_js_1.visionBodySchema.safeParse(req.body);
        if (!parsed.success) {
            throw new vision_errors_js_1.VisionError(400, "Invalid request. A conversationId and a prompt of up to 4000 characters are required.", "BAD_BODY");
        }
        const files = Array.isArray(req.files) ? req.files : [];
        if (files.length === 0) {
            throw new vision_errors_js_1.VisionError(400, "Attach at least one image.", "NO_IMAGE");
        }
        if (!(0, vision_limiter_js_1.allowRequest)(userId, config.rateLimitPerMin)) {
            throw new vision_errors_js_1.VisionError(429, "Too many image requests. Please wait a minute.", "RATE_LIMITED");
        }
        release = (0, vision_limiter_js_1.acquireSlot)(config.maxConcurrent);
        if (!release) {
            throw new vision_errors_js_1.VisionError(503, "The server is busy analyzing other images. Please retry shortly.", "BUSY");
        }
        const { prompt, conversationId } = parsed.data;
        const answer = await (0, vision_service_js_1.analyzeImages)(files, prompt);
        const count = files.length;
        const savedUserText = `[${count} image${count > 1 ? "s" : ""} attached] ${prompt}`.trim();
        try {
            await (0, memory_js_1.addMessage)({ conversationId, role: "user", content: savedUserText, isGuest: false });
            await (0, memory_js_1.addMessage)({ conversationId, role: "assistant", content: answer, isGuest: false });
        }
        catch (memoryError) {
            console.error("Vision: memory save failed:", memoryError instanceof Error ? memoryError.message : "unknown");
        }
        try {
            await saveToChatService(userId, conversationId, "user", savedUserText);
            await saveToChatService(userId, conversationId, "assistant", answer);
        }
        catch (saveError) {
            console.error("Vision: chat save failed:", saveError instanceof Error ? saveError.message : "unknown");
        }
        res.status(200).json({ answer, images: [], artifacts: [] });
    }
    catch (error) {
        (0, vision_errors_js_1.sendVisionError)(res, error);
    }
    finally {
        release?.();
    }
};
exports.analyzeImagesController = analyzeImagesController;
