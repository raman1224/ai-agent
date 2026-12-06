import { getModel } from "../config/llmModels.js";
import { toText } from "../utils/text.js";
import { generateImage } from "../imagegen/cloudflare.provider.js";
import { imageGenConfig } from "../imagegen/imagegen.config.js";
import { ImageGenError } from "../imagegen/imagegen.errors.js";
import { refundDailyAllowance, takeDailyAllowance } from "../imagegen/imagegen.limiter.js";
import { saveImage } from "../imagegen/imagegen.storage.js";
import { acquireSlot, allowRequest } from "../vision/vision.limiter.js";

const MAX_PROMPT_CHARS = 1000;

// FLUX अंग्रेजीमा राम्रो चल्छ: प्रयोगकर्ताको अनुरोधलाई विस्तृत अंग्रेजी prompt बनाउने
const enhancePrompt = async (userPrompt: string): Promise<string> => {
  const original = userPrompt.slice(0, MAX_PROMPT_CHARS);

  try {
    const llm = await getModel("image");
    const response = await llm.invoke(`Rewrite the request below as ONE detailed English prompt for an AI image generator (FLUX).
Rules:
- Keep the user's intent exactly. Do not add new subjects.
- Describe subject, setting, style, lighting and composition.
- Maximum 70 words.
- Do not add text, captions, logos or watermarks unless the user asked for them.
- Return ONLY the prompt text, with no quotes and no explanation.

Request:
${original}`);

    const text = toText(response.content).replace(/^["'\s]+|["'\s]+$/g, "").slice(0, MAX_PROMPT_CHARS);

    if (text.length < 8 || /^(i can'?t|i cannot|i'm sorry|sorry)/i.test(text)) return original;

    return text;
  } catch (error) {
    console.error("Image prompt enhance failed:", error instanceof Error ? error.message.slice(0, 200) : "unknown");
    return original;
  }
};

export const imageAgent = async (state: any) => {
  const prompt = String(state.prompt ?? "").trim();
  const userId = typeof state.userId === "string" ? state.userId : "";

  let release: (() => void) | null = null;
  let counted = false;

  try {
    // login जाँच (guest ले GridFS/free quota नखाओस् भनेर)
    if (!userId || userId.startsWith("guest:")) {
      return {
        ...state,
        aiResponse: "Please log in to create images.",
        images: [],
        artifacts: [],
      };
    }

    if (!prompt) {
      throw new ImageGenError(400, "Describe the image you want me to create.");
    }

    if (!allowRequest(`img:${userId}`, imageGenConfig.rateLimitPerMin)) {
      throw new ImageGenError(429, "Too many image requests. Please wait a minute.");
    }

    if (!takeDailyAllowance(userId, imageGenConfig.dailyLimit)) {
      throw new ImageGenError(
        429,
        `You've reached today's limit of ${imageGenConfig.dailyLimit} generated images. Please try again tomorrow.`
      );
    }
    counted = true;

    release = acquireSlot(2);
    if (!release) {
      throw new ImageGenError(503, "The server is busy right now. Please retry shortly.");
    }

    const finalPrompt = await enhancePrompt(prompt);
    const { buffer, mimeType } = await generateImage(finalPrompt);
    const token = await saveImage(buffer, mimeType, prompt);

    const url = `/api/agent/image/file/${token}`;
    const days = Math.max(1, Math.round(imageGenConfig.ttlMs / 86_400_000));

    return {
      ...state,
      aiResponse:
        `Here is your image.\n\n**Prompt used:** ${finalPrompt}\n\n` +
        `[⬇ Download image](${url}?download=1)\n\n` +
        `The image is kept for ${days} days.`,
      images: [url],
      artifacts: [],
    };
  } catch (error) {
    if (counted) refundDailyAllowance(userId); // असफल भए गनिएको फिर्ता

    console.error("Image agent failed:", error instanceof Error ? error.message.slice(0, 300) : "unknown");

    const message =
      error instanceof ImageGenError
        ? error.publicMessage
        : "Sorry, I couldn't create the image this time. Please try again.";

    return { ...state, aiResponse: message, images: [], artifacts: [] };
  } finally {
    release?.();
  }
};