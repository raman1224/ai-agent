import { randomBytes } from "node:crypto";
import { pipeline } from "node:stream/promises";
import type { Response } from "express";
import mongoose from "mongoose";

import { pdfConfig } from "./pdf.config.js";
import { PdfError } from "./pdf.errors.js";

const BUCKET_NAME = "generated_pdfs";

const getBucket = () => {
  const db = mongoose.connection.db;

  if (!db) {
    throw new PdfError(503, "Storage is not ready yet. Please try again in a moment.");
  }

  return new mongoose.mongo.GridFSBucket(db, { bucketName: BUCKET_NAME });
};

export const savePdf = async (buffer: Buffer, title: string): Promise<string> => {
  const bucket = getBucket();
  const token = randomBytes(24).toString("hex");

  const upload = bucket.openUploadStream(`${token}.pdf`, {
    metadata: {
      title: title.slice(0, 120),
      expiresAt: new Date(Date.now() + pdfConfig.linkTtlMs),
    },
  });

  await new Promise<void>((resolve, reject) => {
    upload.once("finish", () => resolve());
    upload.once("error", reject);
    upload.end(buffer);
  });

  return token;
};

export const streamPdf = async (token: string, res: Response): Promise<void> => {
  const bucket = getBucket();
  const [file] = await bucket.find({ filename: `${token}.pdf` }).limit(1).toArray();

  const expiresAt = file?.metadata?.expiresAt;
  const expired = expiresAt ? new Date(expiresAt).getTime() < Date.now() : false;

  if (!file || expired) {
    throw new PdfError(404, "This download link has expired or does not exist.");
  }

  const rawTitle = typeof file.metadata?.title === "string" ? file.metadata.title : "document";
  const safeTitle = rawTitle.replace(/[^\p{L}\p{M}\p{N} _-]/gu, "").trim().slice(0, 80) || "document";

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Length", String(file.length));
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="document.pdf"; filename*=UTF-8''${encodeURIComponent(safeTitle)}.pdf`
  );
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");

  await pipeline(bucket.openDownloadStream(file._id), res);
};

export const cleanupExpiredPdfs = async (): Promise<void> => {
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
    console.error("PDF cleanup failed:", error instanceof Error ? error.message : "unknown");
  }
};

export const startPdfCleanup = (): void => {
  const run = () => void cleanupExpiredPdfs();
  setTimeout(run, 30_000).unref();
  setInterval(run, 6 * 60 * 60 * 1000).unref();
};