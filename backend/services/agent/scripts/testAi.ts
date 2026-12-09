import "dotenv/config";
import fs from "node:fs";

import { embedTexts } from "../rag/embeddings.js";
import { getVisionProvider } from "../vision/groq.provider.js";
import { VISION_SYSTEM_PROMPT } from "../vision/vision.prompts.js";

const run = async (): Promise<void> => {
  // 1) Embeddings
  try {
    const vectors = await embedTexts(["hello world"]);
    console.log("Embeddings OK. dimension =", vectors[0].length);
  } catch (error) {
    console.error("Embeddings FAILED:", error instanceof Error ? error.message : error);
  }

  // 2) Vision 
  const file = process.argv[2];
  if (!file) {
    console.log("Vision skipped (pass an image path)");
    return;
  }

  const lower = file.toLowerCase();
  const mimeType = lower.endsWith(".png") ? "image/png" : lower.endsWith(".webp") ? "image/webp" : "image/jpeg";

  try {
    const answer = await getVisionProvider().analyze({
      images: [{ mimeType, base64: fs.readFileSync(file).toString("base64") }],
      prompt: "Describe this image and extract any text.",
      systemInstruction: VISION_SYSTEM_PROMPT,
    });
    console.log("Vision OK:\n", answer);
  } catch (error) {
    console.error("Vision FAILED:", error instanceof Error ? error.message : error);
  }
};

void run();