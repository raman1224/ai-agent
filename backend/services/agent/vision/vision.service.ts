import sharp from "sharp";

import { getVisionProvider, type VisionImage } from "./groq.provider.js";
import { getVisionConfig } from "./vision.config.js";
import { buildUserPrompt, VISION_SYSTEM_PROMPT } from "./vision.prompts.js";
import { detectImageMime } from "./vision.validation.js";
import { VisionError } from "./vision.errors.js";

sharp.cache(false);
sharp.concurrency(1);

type Prepared = VisionImage & { source: Buffer };

const MAX_TOTAL_BASE64_CHARS = 3_600_000;

const FALLBACK_STEPS = [
  { dimension: 1600, quality: 82 },
  { dimension: 1280, quality: 78 },
  { dimension: 1024, quality: 74 },
  { dimension: 768, quality: 70 },
];

const prepareImage = async (file: Express.Multer.File): Promise<Prepared> => {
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
      return { mimeType, base64: file.buffer.toString("base64"), source: file.buffer };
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

    return { mimeType, base64: output.toString("base64"), source: file.buffer };
  } catch (error) {
    if (error instanceof VisionError) throw error;
    throw new VisionError(400, "The image is corrupted, too large, or unreadable.", "INVALID_IMAGE");
  }
};

const encodeJpeg = async (source: Buffer, dimension: number, quality: number): Promise<VisionImage> => {
  const config = getVisionConfig();

  const output = await sharp(source, { limitInputPixels: config.maxPixels })
    .rotate()
    .resize({ width: dimension, height: dimension, fit: "inside", withoutEnlargement: true })
    .flatten({ background: "#ffffff" })
    .jpeg({ quality })
    .toBuffer();

  return { mimeType: "image/jpeg", base64: output.toString("base64") };
};

const totalChars = (images: VisionImage[]): number =>
  images.reduce((sum, image) => sum + image.base64.length, 0);

const fitBudget = async (prepared: Prepared[]): Promise<VisionImage[]> => {
  let images: VisionImage[] = prepared.map(({ mimeType, base64 }) => ({ mimeType, base64 }));

  if (totalChars(images) <= MAX_TOTAL_BASE64_CHARS) return images;

  try {
    for (const step of FALLBACK_STEPS) {
      const next: VisionImage[] = [];

      for (const item of prepared) {
        next.push(await encodeJpeg(item.source, step.dimension, step.quality)); // एकपटकमा एउटा: RAM बचत
      }

      images = next;
      if (totalChars(images) <= MAX_TOTAL_BASE64_CHARS) return images;
    }
  } catch {
    throw new VisionError(400, "The image is corrupted, too large, or unreadable.", "INVALID_IMAGE");
  }

  throw new VisionError(413, "The images are too large. Try fewer or smaller images.", "PAYLOAD_TOO_LARGE");
};

export const analyzeImages = async (files: Express.Multer.File[], prompt: string): Promise<string> => {
  const prepared: Prepared[] = [];
  for (const file of files) {
    prepared.push(await prepareImage(file));
  }

  const images = await fitBudget(prepared);

  return getVisionProvider().analyze({
    images,
    prompt: buildUserPrompt(prompt, images.length),
    systemInstruction: VISION_SYSTEM_PROMPT,
  });
};