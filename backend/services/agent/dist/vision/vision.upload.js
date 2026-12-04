"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.visionUpload = void 0;
const multer_1 = __importDefault(require("multer"));
const vision_config_js_1 = require("./vision.config.js");
const vision_errors_js_1 = require("./vision.errors.js");
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
let uploader = null;
const getUploader = () => {
    if (uploader)
        return uploader;
    const config = (0, vision_config_js_1.getVisionConfig)();
    uploader = (0, multer_1.default)({
        storage: multer_1.default.memoryStorage(),
        limits: {
            fileSize: config.maxFileBytes,
            files: config.maxFiles,
            fields: 5,
            fieldSize: 32_000,
            parts: config.maxFiles + 5,
        },
        fileFilter: (_req, file, cb) => {
            if (!ALLOWED_MIME.has(file.mimetype)) {
                cb(new vision_errors_js_1.VisionError(400, "Only JPG, PNG and WEBP images are supported.", "UNSUPPORTED_TYPE"));
                return;
            }
            cb(null, true);
        },
    });
    return uploader;
};
const visionUpload = (req, res, next) => {
    let handler;
    try {
        handler = getUploader().array("images", (0, vision_config_js_1.getVisionConfig)().maxFiles);
    }
    catch (error) {
        (0, vision_errors_js_1.sendVisionError)(res, error);
        return;
    }
    handler(req, res, (error) => {
        if (!error) {
            next();
            return;
        }
        if (error instanceof multer_1.default.MulterError) {
            const config = (0, vision_config_js_1.getVisionConfig)();
            if (error.code === "LIMIT_FILE_SIZE") {
                (0, vision_errors_js_1.sendVisionError)(res, new vision_errors_js_1.VisionError(413, `Each image must be under ${Math.floor(config.maxFileBytes / 1024 / 1024)} MB.`, "FILE_TOO_LARGE"));
                return;
            }
            if (error.code === "LIMIT_FILE_COUNT" || error.code === "LIMIT_UNEXPECTED_FILE") {
                (0, vision_errors_js_1.sendVisionError)(res, new vision_errors_js_1.VisionError(400, `You can upload up to ${config.maxFiles} images.`, "TOO_MANY_FILES"));
                return;
            }
            (0, vision_errors_js_1.sendVisionError)(res, new vision_errors_js_1.VisionError(400, "Invalid upload.", "BAD_UPLOAD"));
            return;
        }
        (0, vision_errors_js_1.sendVisionError)(res, error);
    });
};
exports.visionUpload = visionUpload;
