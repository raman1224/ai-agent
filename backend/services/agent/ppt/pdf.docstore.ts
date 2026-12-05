import redis from "../redis/redis.js";
import { pdfConfig } from "./pdf.config.js";

export type PdfDoc = { name: string; pages: number; text: string };

// user + conversation both key
const keyFor = (userId: string, conversationId: string) => `pdfdoc:${userId}:${conversationId}`;

export const saveDoc = async (userId: string, conversationId: string, doc: PdfDoc): Promise<void> => {
  await redis.set(keyFor(userId, conversationId), JSON.stringify(doc), "EX", pdfConfig.docTtlSeconds);
};

export const loadDoc = async (userId: string, conversationId: string): Promise<PdfDoc | null> => {
  try {
    const raw = await redis.get(keyFor(userId, conversationId));
    if (!raw) return null;

    const doc = JSON.parse(raw) as Partial<PdfDoc>;
    if (typeof doc.text !== "string" || typeof doc.name !== "string") return null;

    return { name: doc.name, pages: Number(doc.pages) || 0, text: doc.text };
  } catch {
    return null;
  }
};