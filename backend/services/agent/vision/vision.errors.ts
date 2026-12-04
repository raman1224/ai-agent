import type { Response } from "express";

export class VisionError extends Error {
  readonly status: number;
  readonly publicMessage: string;
  readonly code: string;

  constructor(status: number, publicMessage: string, code = "VISION_ERROR") {
    super(publicMessage);
    this.name = "VisionError";
    this.status = status;
    this.publicMessage = publicMessage;
    this.code = code;
  }
}


export const sendVisionError = (res: Response, error: unknown): void => {
  if (error instanceof VisionError) {
    res.status(error.status).json({ message: error.publicMessage, code: error.code });
    return;
  }

  // image content or secret whenever log never; message only
  console.error("Vision unexpected error:", error instanceof Error ? error.message : "unknown");
  res.status(500).json({ message: "Image analysis failed. Please try again." });
};