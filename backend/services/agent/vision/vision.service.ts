import sharp from "sharp";

import { getVisionProvider, type VisionImage } from "./gemini.provider.js";
import { getVisionConfig } from "./vision.config.js";
import { buildUserPrompt, VISION_SYSTEM_PROMPT } from "./vision.prompts.js";
import { detectImageMime } from "./vision.validation.js";
import { VisionError } from "./vision.errors.js";

sharp.cache(false);
sharp.concurrency(1);

const prepareImage = async (file: Express.Multer.File): Promise<VisionImage> => {
  const config = getVisionConfig();

  const mimeType = detectImageMime(file.buffer);
  if (!mimeType) {
    throw new VisionError(400, "Unsupported or corrupted image. Use JPG, PNG or WEBP.", "INVALID_IMAGE");
  }

  try {
    const metadata = await sharp(file.buffer, { limitInputPixels: config.maxPixels }).metadata();

    if (!metadata.width || !metadata.height) {
      throw new VisionError(400, "The image could not be read.", "INVALID_IMAGE");
    }

    const needsResize = Math.max(metadata.width, metadata.height) > config.maxDimension;
    const needsRotate = (metadata.orientation ?? 1) > 1;

    if (!needsResize && !needsRotate) {
      return { mimeType, base64: file.buffer.toString("base64") };
    }

    let pipeline = sharp(file.buffer, { limitInputPixels: config.maxPixels }).rotate();

    if (needsResize) {
      pipeline = pipeline.resize({
        width: config.maxDimension,
        height: config.maxDimension,
        fit: "inside",
        withoutEnlargement: true,
      });
    }

    const output =
      mimeType === "image/png"
        ? await pipeline.png().toBuffer()
        : mimeType === "image/webp"
          ? await pipeline.webp({ quality: 90 }).toBuffer()
          : await pipeline.jpeg({ quality: 90 }).toBuffer();

    return { mimeType, base64: output.toString("base64") };
  } catch (error) {
    if (error instanceof VisionError) throw error;
    throw new VisionError(400, "The image is corrupted, too large, or unreadable.", "INVALID_IMAGE");
  }
};

export const analyzeImages = async (files: Express.Multer.File[], prompt: string): Promise<string> => {
  const images: VisionImage[] = [];
  for (const file of files) {
    images.push(await prepareImage(file));
  }

  return getVisionProvider().analyze({
    images,
    prompt: buildUserPrompt(prompt, images.length),
    systemInstruction: VISION_SYSTEM_PROMPT,
  });
};