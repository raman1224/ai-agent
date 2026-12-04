import { z } from "zod";

export const visionBodySchema = z.object({
  prompt: z.string().trim().max(4000).optional().default(""),
  conversationId: z.string().trim().min(1).max(100),
});

export type VisionBody = z.infer<typeof visionBodySchema>;

export type ImageMime = "image/jpeg" | "image/png" | "image/webp";

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

// Header original bytes looking (Content-Type or filename doesnt depend)
export const detectImageMime = (buffer: Buffer): ImageMime | null => {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  if (buffer.length >= 8 && PNG_SIGNATURE.every((byte, i) => buffer[i] === byte)) {
    return "image/png";
  }

  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
};