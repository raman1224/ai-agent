import express from "express";

import { agent } from "../controllers/agent.controller";
import { analyzeImagesController } from "../controllers/vision.controller";
import { visionUpload } from "../vision/vision.upload";
import { askPdfController, downloadPdfController } from "../controllers/pdf.controller.js";
import { pdfUpload } from "../pdf/pdf.upload.js";
import { downloadPptController } from "../controllers/ppt.controller";
import { serveImageController } from "../controllers/image.controller";
import multer from "../config/multer";

const router = express.Router();

router.post("/chat", multer.single("file"), agent);
router.post("/vision", visionUpload, analyzeImagesController);
router.post("/pdf/ask", pdfUpload, askPdfController);
router.get("/pdf/download/:token", downloadPdfController);
router.get("/ppt/download/:token", downloadPptController);
router.get("/image/file/:token", serveImageController);

export default router;