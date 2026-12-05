import type { Response } from "express";

export class PdfError extends Error {
  readonly status: number;
  readonly publicMessage: string;

  constructor(status: number, publicMessage: string) {
    super(publicMessage);
    this.name = "PdfError";
    this.status = status;
    this.publicMessage = publicMessage;
  }
}

export const sendPdfError = (res: Response, error: unknown): void => {
  if (error instanceof PdfError) {
    res.status(error.status).json({ message: error.publicMessage });
    return;
  }

  console.error("PDF unexpected error:", error instanceof Error ? error.message : "unknown");
  res.status(500).json({ message: "PDF request failed. Please try again." });
};