import type { Request, Response } from "express";
import axios from "axios";
import { z } from "zod";

import { addMessage } from "../config/memory.js";
import { pdfConfig } from "../pdf/pdf.config.js";
import { saveDoc } from "../pdf/pdf.docstore.js";
import { PdfError, sendPdfError } from "../pdf/pdf.errors.js";
import { answerFromDocument, extractPdf } from "../pdf/pdf.read.js";
import { streamPdf } from "../pdf/pdf.storage.js";
import { acquireSlot, allowRequest } from "../vision/vision.limiter.js";

const bodySchema = z.object({
  prompt: z.string().trim().max(4000).optional().default(""),
  conversationId: z.string().trim().min(1).max(100),
});

const TOKEN_PATTERN = /^[a-f0-9]{48}$/;

const saveToChatService = async (
  userId: string,
  conversationId: string,
  role: "user" | "assistant",
  content: string
): Promise<void> => {
  await axios.post(
    `${process.env.CHAT_SERVICE}/save-message`,
    { conversationId, role, content },
    { headers: { "x-user-id": userId }, timeout: 10_000 }
  );
};

export const askPdfController = async (req: Request, res: Response): Promise<void> => {
  let release: (() => void) | null = null;

  try {
    const header = req.headers["x-user-id"];
    const userId = typeof header === "string" ? header.trim() : "";

    if (!userId) throw new PdfError(401, "Please log in to use PDF reading.");

    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) throw new PdfError(400, "Invalid request.");

    const file = req.file;
    if (!file) throw new PdfError(400, "Attach a PDF file.");

    if (!allowRequest(`pdf:${userId}`, pdfConfig.rateLimitPerMin)) {
      throw new PdfError(429, "Too many PDF requests. Please wait a minute.");
    }

    release = acquireSlot(pdfConfig.maxConcurrent);
    if (!release) throw new PdfError(503, "The server is busy. Please retry shortly.");

    const { prompt, conversationId } = parsed.data;

    const doc = await extractPdf(file.buffer, file.originalname);
    await saveDoc(userId, conversationId, doc);

    const question = prompt || "Give a clear summary of this document.";
    const answer = await answerFromDocument(doc, question);

    const savedUserText = `📎 ${doc.name}${prompt ? `\n${prompt}` : ""}`;

    try {
      await addMessage({ conversationId, role: "user", content: savedUserText, isGuest: false });
      await addMessage({ conversationId, role: "assistant", content: answer, isGuest: false });
    } catch (memoryError) {
      console.error("PDF: memory save failed:", memoryError instanceof Error ? memoryError.message : "unknown");
    }

    try {
      await saveToChatService(userId, conversationId, "user", savedUserText);
      await saveToChatService(userId, conversationId, "assistant", answer);
    } catch (saveError) {
      console.error("PDF: chat save failed:", saveError instanceof Error ? saveError.message : "unknown");
    }

    res.status(200).json({ answer, images: [], artifacts: [] });
  } catch (error) {
    sendPdfError(res, error);
  } finally {
    release?.();
  }
};

export const downloadPdfController = async (req: Request, res: Response): Promise<void> => {
  try {
    const token = String(req.params.token ?? "");

    if (!TOKEN_PATTERN.test(token)) {
      throw new PdfError(404, "This download link has expired or does not exist.");
    }

    await streamPdf(token, res);
  } catch (error) {
    if (res.headersSent) {
      res.end();
      return;
    }

    sendPdfError(res, error);
  }
};