import type { Response } from "express";

export class PptError extends Error {
  readonly status: number;
  readonly publicMessage: string;

  constructor(status: number, publicMessage: string) {
    super(publicMessage);
    this.name = "PptError";
    this.status = status;
    this.publicMessage = publicMessage;
  }
}

export const sendPptError = (res: Response, error: unknown): void => {
  if (error instanceof PptError) {
    res.status(error.status).json({ message: error.publicMessage });
    return;
  }

  console.error("PPT unexpected error:", error instanceof Error ? error.message : "unknown");
  res.status(500).json({ message: "PPT request failed. Please try again." });
};