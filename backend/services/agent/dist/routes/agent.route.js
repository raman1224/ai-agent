"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const agent_controller_1 = require("../controllers/agent.controller");
const vision_controller_1 = require("../controllers/vision.controller");
const vision_upload_1 = require("../vision/vision.upload");
const router = express_1.default.Router();
router.post("/chat", agent_controller_1.agent);
router.post("/vision", vision_upload_1.visionUpload, vision_controller_1.analyzeImagesController);
exports.default = router;
