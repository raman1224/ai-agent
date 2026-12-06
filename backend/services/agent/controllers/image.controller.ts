import type { Request, Response } from "express";

import { ImageGenError, sendImageGenError } from "../imagegen/imagegen.errors.js";
import { streamImage } from "../imagegen/imagegen.storage.js";

const TOKEN_PATTERN = /^[a-f0-9]{48}$/;

export const serveImageController = async (req: Request, res: Response): Promise<void> => {
  try {
    const token = String(req.params.token ?? "");

    if (!TOKEN_PATTERN.test(token)) {
      throw new ImageGenError(404, "This image link has expired or does not exist.");
    }

    await streamImage(token, res, req.query.download === "1");
  } catch (error) {
    if (res.headersSent) {
      res.end();
      return;
    }

    sendImageGenError(res, error);
  }
};