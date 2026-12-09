import mongoose from "mongoose";

import { pdfConfig } from "../pdf/pdf.config.js";
import { PdfError } from "../pdf/pdf.errors.js";

const COLLECTION = "pdf_rag";

type RagRecord = {
  _id: string;
  userId: string;
  conversationId: string;
  name: string;
  pages: number;
  chunks: string[];
  chunkPages: number[];
  dim: number;
  vectors: Buffer | null;
  createdAt: Date;
  expiresAt: Date;
};

export type RagDoc = {
  name: string;
  pages: number;
  chunks: string[];
  chunkPages: number[];
  vectors: Float32Array[] | null;
};

let indexReady = false;

const getCollection = async () => {
  const db = mongoose.connection.db;

  if (!db) {
    throw new PdfError(503, "Storage is not ready yet. Please try again in a moment.");
  }

  const collection = db.collection<RagRecord>(COLLECTION);

  if (!indexReady) {
    await collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // पुराना आफैँ मेटिने
    indexReady = true;
  }

  return collection;
};

const keyFor = (userId: string, conversationId: string): string => `${userId}:${conversationId}`;

export const saveRagDoc = async (
  userId: string,
  conversationId: string,
  input: { name: string; pages: number; chunks: string[]; chunkPages: number[]; vectors: number[][] | null }
): Promise<void> => {
  const collection = await getCollection();

  let buffer: Buffer | null = null;
  let dim = 0;

  if (input.vectors && input.vectors.length === input.chunks.length && input.vectors.length > 0) {
    dim = input.vectors[0].length;

    if (input.vectors.every((vector) => vector.length === dim)) {
      const flat = new Float32Array(input.chunks.length * dim);
      input.vectors.forEach((vector, index) => flat.set(vector, index * dim));
      buffer = Buffer.from(flat.buffer, flat.byteOffset, flat.byteLength);
    } else {
      dim = 0;
    }
  }

  await collection.replaceOne(
    { _id: keyFor(userId, conversationId) },
    {
      userId,
      conversationId,
      name: input.name,
      pages: input.pages,
      chunks: input.chunks,
      chunkPages: input.chunkPages,
      dim,
      vectors: buffer,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + pdfConfig.docTtlSeconds * 1000),
    },
    { upsert: true }
  );
};

const toBytes = (raw: unknown): Uint8Array | null => {
  if (raw instanceof Uint8Array) return raw;

  if (raw && typeof raw === "object" && "buffer" in raw) {
    const candidate = (raw as { buffer: unknown }).buffer;

    if (candidate instanceof Uint8Array) {
      const lengthFn = (raw as { length?: unknown }).length;
      const length = typeof lengthFn === "function" ? Number((lengthFn as () => number).call(raw)) : candidate.length;
      return candidate.subarray(0, length);
    }
  }

  return null;
};

const parseVectors = (raw: unknown, count: number, dim: number): Float32Array[] | null => {
  if (!raw || dim <= 0) return null;

  const bytes = toBytes(raw);
  if (!bytes || bytes.length !== count * dim * 4) return null;

  const copy = new Uint8Array(bytes); 
  const floats = new Float32Array(copy.buffer);

  return Array.from({ length: count }, (_, index) => floats.subarray(index * dim, (index + 1) * dim));
};

export const loadRagDoc = async (userId: string, conversationId: string): Promise<RagDoc | null> => {
  const collection = await getCollection();
  const record = await collection.findOne({ _id: keyFor(userId, conversationId) });

  if (!record || record.expiresAt.getTime() < Date.now()) return null;

  return {
    name: record.name,
    pages: record.pages,
    chunks: record.chunks,
    chunkPages: record.chunkPages,
    vectors: parseVectors(record.vectors, record.chunks.length, record.dim),
  };
};

export const getRagMeta = async (
  userId: string,
  conversationId: string
): Promise<{ name: string; pages: number } | null> => {
  const collection = await getCollection();
  const record = await collection.findOne(
    { _id: keyFor(userId, conversationId) },
    { projection: { name: 1, pages: 1, expiresAt: 1 } }
  );

  if (!record || record.expiresAt.getTime() < Date.now()) return null;

  return { name: record.name, pages: record.pages };
};