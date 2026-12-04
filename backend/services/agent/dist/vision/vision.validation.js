"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.detectImageMime = exports.visionBodySchema = void 0;
const zod_1 = require("zod");
exports.visionBodySchema = zod_1.z.object({
    prompt: zod_1.z.string().trim().max(4000).optional().default(""),
    conversationId: zod_1.z.string().trim().min(1).max(100),
});
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
// Header original bytes looking (Content-Type or filename doesnt depend)
const detectImageMime = (buffer) => {
    if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
        return "image/jpeg";
    }
    if (buffer.length >= 8 && PNG_SIGNATURE.every((byte, i) => buffer[i] === byte)) {
        return "image/png";
    }
    if (buffer.length >= 12 &&
        buffer.toString("ascii", 0, 4) === "RIFF" &&
        buffer.toString("ascii", 8, 12) === "WEBP") {
        return "image/webp";
    }
    return null;
};
exports.detectImageMime = detectImageMime;
