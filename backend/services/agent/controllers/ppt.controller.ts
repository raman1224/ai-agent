import type { Request, Response } from "express";

import { PptError, sendPptError } from "../ppt/ppt.errors.js";
import { streamPptx } from "../ppt/ppt.storage.js";

const TOKEN_PATTERN = /^[a-f0-9]{48}$/;

export const downloadPptController = async (req: Request, res: Response): Promise<void> => {
  try {
    const token = String(req.params.token ?? "");

    if (!TOKEN_PATTERN.test(token)) {
      throw new PptError(404, "This download link has expired or does not exist.");
    }

    await streamPptx(token, res);
  } catch (error) {
    if (res.headersSent) {
      res.end();
      return;
    }

    sendPptError(res, error);
  }
};