import multer from "multer";
import type { NextFunction, Request, Response } from "express";

import { pdfConfig } from "./pdf.config.js";
import { PdfError, sendPdfError } from "./pdf.errors.js";

const uploader = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: pdfConfig.maxUploadBytes, files: 1, fields: 5, fieldSize: 32_000, parts: 8 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== "application/pdf") {
      cb(new PdfError(400, "Only PDF files are supported."));
      return;
    }
    cb(null, true);
  },
}).single("file");

export const pdfUpload = (req: Request, res: Response, next: NextFunction): void => {
  uploader(req, res, (error: unknown) => {
    if (!error) {
      next();
      return;
    }

    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        const mb = Math.floor(pdfConfig.maxUploadBytes / 1024 / 1024);
        sendPdfError(res, new PdfError(413, `The PDF must be under ${mb} MB.`));
        return;
      }

      sendPdfError(res, new PdfError(400, "Invalid upload."));
      return;
    }

    sendPdfError(res, error);
  });
};