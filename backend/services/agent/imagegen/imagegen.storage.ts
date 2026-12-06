import { randomBytes } from "node:crypto";
import { pipeline } from "node:stream/promises";
import type { Response } from "express";
import mongoose from "mongoose";

import { imageGenConfig } from "./imagegen.config.js";
import { ImageGenError } from "./imagegen.errors.js";

const BUCKET_NAME = "generated_images";
const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp"];
const EXTENSION: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

const getBucket = () => {
  const db = mongoose.connection.db;

  if (!db) {
    throw new ImageGenError(503, "Storage is not ready yet. Please try again in a moment.");
  }

  return new mongoose.mongo.GridFSBucket(db, { bucketName: BUCKET_NAME });
};

export const saveImage = async (buffer: Buffer, mimeType: string, title: string): Promise<string> => {
  const bucket = getBucket();
  const token = randomBytes(24).toString("hex");

  const upload = bucket.openUploadStream(token, {
    metadata: {
      mime: mimeType,
      title: title.slice(0, 120),
      expiresAt: new Date(Date.now() + imageGenConfig.ttlMs),
    },
  });

  await new Promise<void>((resolve, reject) => {
    upload.once("finish", () => resolve());
    upload.once("error", reject);
    upload.end(buffer);
  });

  return token;
};

export const streamImage = async (token: string, res: Response, asDownload: boolean): Promise<void> => {
  const bucket = getBucket();
  const [file] = await bucket.find({ filename: token }).limit(1).toArray();

  const mime = typeof file?.metadata?.mime === "string" ? file.metadata.mime : "";
  const expiresAt = file?.metadata?.expiresAt;
  const expired = expiresAt ? new Date(expiresAt).getTime() < Date.now() : false;

  if (!file || expired || !ALLOWED_MIME.includes(mime)) {
    throw new ImageGenError(404, "This image link has expired or does not exist.");
  }

  res.setHeader("Content-Type", mime);
  res.setHeader("Content-Length", String(file.length));
  res.setHeader(
    "Content-Disposition",
    `${asDownload ? "attachment" : "inline"}; filename="dangol-ai-image.${EXTENSION[mime]}"`
  );
  res.setHeader("Cache-Control", "private, max-age=86400");
  res.setHeader("X-Content-Type-Options", "nosniff");

  await pipeline(bucket.openDownloadStream(file._id), res);
};

export const cleanupExpiredImages = async (): Promise<void> => {
  try {
    const bucket = getBucket();
    const expired = await bucket
      .find({ "metadata.expiresAt": { $lt: new Date() } })
      .limit(100)
      .toArray();

    for (const file of expired) {
      await bucket.delete(file._id);
    }
  } catch (error) {
    console.error("Image cleanup failed:", error instanceof Error ? error.message : "unknown");
  }
};

export const startImageCleanup = (): void => {
  const run = () => void cleanupExpiredImages();
  setTimeout(run, 60_000).unref();
  setInterval(run, 6 * 60 * 60 * 1000).unref();
};