import type { Response } from "express";

export class ImageGenError extends Error {
  readonly status: number;
  readonly publicMessage: string;

  constructor(status: number, publicMessage: string) {
    super(publicMessage);
    this.name = "ImageGenError";
    this.status = status;
    this.publicMessage = publicMessage;
  }
}

export const sendImageGenError = (res: Response, error: unknown): void => {
  if (error instanceof ImageGenError) {
    res.status(error.status).json({ message: error.publicMessage });
    return;
  }

  console.error("Image unexpected error:", error instanceof Error ? error.message : "unknown");
  res.status(500).json({ message: "Image request failed. Please try again." });
};