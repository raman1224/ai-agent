"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendVisionError = exports.VisionError = void 0;
class VisionError extends Error {
    status;
    publicMessage;
    code;
    constructor(status, publicMessage, code = "VISION_ERROR") {
        super(publicMessage);
        this.name = "VisionError";
        this.status = status;
        this.publicMessage = publicMessage;
        this.code = code;
    }
}
exports.VisionError = VisionError;
const sendVisionError = (res, error) => {
    if (error instanceof VisionError) {
        res.status(error.status).json({ message: error.publicMessage, code: error.code });
        return;
    }
    // image content or secret whenever log never; message only
    console.error("Vision unexpected error:", error instanceof Error ? error.message : "unknown");
    res.status(500).json({ message: "Image analysis failed. Please try again." });
};
exports.sendVisionError = sendVisionError;
