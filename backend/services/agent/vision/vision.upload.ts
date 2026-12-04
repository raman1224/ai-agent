import multer from "multer";
import type { NextFunction, Request, Response } from "express";

import { getVisionConfig } from "./vision.config.js";
import { sendVisionError, VisionError } from "./vision.errors.js";

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

let uploader: multer.Multer | null = null;

const getUploader = (): multer.Multer => {
  if (uploader) return uploader;

  const config = getVisionConfig();

  uploader = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: config.maxFileBytes,
      files: config.maxFiles,
      fields: 5,
      fieldSize: 32_000,
      parts: config.maxFiles + 5,
    },
    fileFilter: (_req, file, cb) => {
      if (!ALLOWED_MIME.has(file.mimetype)) {
        cb(new VisionError(400, "Only JPG, PNG and WEBP images are supported.", "UNSUPPORTED_TYPE"));
        return;
      }
      cb(null, true);
    },
  });

  return uploader;
};

export const visionUpload = (req: Request, res: Response, next: NextFunction): void => {
  let handler;

  try {
    handler = getUploader().array("images", getVisionConfig().maxFiles);
  } catch (error) {
    sendVisionError(res, error);
    return;
  }

  handler(req, res, (error: unknown) => {
    if (!error) {
      next();
      return;
    }

    if (error instanceof multer.MulterError) {
      const config = getVisionConfig();

      if (error.code === "LIMIT_FILE_SIZE") {
        sendVisionError(
          res,
          new VisionError(413, `Each image must be under ${Math.floor(config.maxFileBytes / 1024 / 1024)} MB.`, "FILE_TOO_LARGE")
        );
        return;
      }

      if (error.code === "LIMIT_FILE_COUNT" || error.code === "LIMIT_UNEXPECTED_FILE") {
        sendVisionError(res, new VisionError(400, `You can upload up to ${config.maxFiles} images.`, "TOO_MANY_FILES"));
        return;
      }

      sendVisionError(res, new VisionError(400, "Invalid upload.", "BAD_UPLOAD"));
      return;
    }

    sendVisionError(res, error);
  });
};