import type { Request, Response } from "express";
import axios from "axios";

import { addMessage } from "../config/memory.js";
import { getVisionConfig } from "../vision/vision.config.js";
import { sendVisionError, VisionError } from "../vision/vision.errors.js";
import { acquireSlot, allowRequest } from "../vision/vision.limiter.js";
import { analyzeImages } from "../vision/vision.service.js";
import { visionBodySchema } from "../vision/vision.validation.js";

const saveToChatService = async (
  userId: string,
  conversationId: string,
  role: "user" | "assistant",
  content: string
): Promise<void> => {
  await axios.post(
    `${process.env.CHAT_SERVICE}/save-message`,
    { conversationId, role, content },
    { headers: { "x-user-id": userId }, timeout: 10_000 }
  );
};

export const analyzeImagesController = async (req: Request, res: Response): Promise<void> => {
  let release: (() => void) | null = null;

  try {
    const header = req.headers["x-user-id"];
    const userId = typeof header === "string" ? header.trim() : "";

    if (!userId) {
      throw new VisionError(401, "Please log in to use the Vision Agent.", "UNAUTHORIZED");
    }

    const config = getVisionConfig();

    const parsed = visionBodySchema.safeParse(req.body);
    if (!parsed.success) {
      throw new VisionError(400, "Invalid request. A conversationId and a prompt of up to 4000 characters are required.", "BAD_BODY");
    }

    const files = Array.isArray(req.files) ? (req.files as Express.Multer.File[]) : [];
    if (files.length === 0) {
      throw new VisionError(400, "Attach at least one image.", "NO_IMAGE");
    }

    if (!allowRequest(userId, config.rateLimitPerMin)) {
      throw new VisionError(429, "Too many image requests. Please wait a minute.", "RATE_LIMITED");
    }

    release = acquireSlot(config.maxConcurrent);
    if (!release) {
      throw new VisionError(503, "The server is busy analyzing other images. Please retry shortly.", "BUSY");
    }

    const { prompt, conversationId } = parsed.data;


    const answer = await analyzeImages(files, prompt);


    const count = files.length;
    const savedUserText = `[${count} image${count > 1 ? "s" : ""} attached] ${prompt}`.trim();

    try {
      await addMessage({ conversationId, role: "user", content: savedUserText, isGuest: false });
      await addMessage({ conversationId, role: "assistant", content: answer, isGuest: false });
    } catch (memoryError) {
      console.error("Vision: memory save failed:", memoryError instanceof Error ? memoryError.message : "unknown");
    }

    try {
      await saveToChatService(userId, conversationId, "user", savedUserText);
      await saveToChatService(userId, conversationId, "assistant", answer);
    } catch (saveError) {
      console.error("Vision: chat save failed:", saveError instanceof Error ? saveError.message : "unknown");
    }

    res.status(200).json({ answer, images: [], artifacts: [] });
  } catch (error) {
    sendVisionError(res, error);
  } finally {
    release?.();
  }
};