import type { Response } from "express";

export class PdfError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "PdfError";
  }
}

export const sendPdfError = (
  res: Response,
  error: unknown
): void => {
  if (error instanceof PdfError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
    return;
  }

  console.error("PDF error:", error);

  res.status(500).json({
    success: false,
    message: "An unexpected PDF processing error occurred.",
  });
};