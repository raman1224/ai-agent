import express from "express";

import { agent } from "../controllers/agent.controller";
import { analyzeImagesController } from "../controllers/vision.controller";
import { visionUpload } from "../vision/vision.upload";

const router = express.Router();

router.post("/chat", agent);
router.post("/vision", visionUpload, analyzeImagesController);

export default router;