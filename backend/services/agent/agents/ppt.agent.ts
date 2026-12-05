import { getModel } from "../config/llmModels.js";
import { toText } from "../utils/text.js";
import { allowRequest } from "../vision/vision.limiter.js";
import { pptConfig } from "../ppt/ppt.config.js";
import { PptError } from "../ppt/ppt.errors.js";
import { generatePptx } from "../ppt/ppt.generate.js";
import { pptContentSchema, PPT_THEMES, type PptContent } from "../ppt/ppt.schema.js";
import { savePptx } from "../ppt/ppt.storage.js";

const DEFAULT_TOTAL_SLIDES = 8;

const requestedTotal = (prompt: string): number => {
  const match = prompt.match(/\b(\d{1,2})\s*-?\s*slides?\b/i);
  const total = match ? Number(match[1]) : DEFAULT_TOTAL_SLIDES;
  return Math.min(Math.max(total, 3), pptConfig.maxSlides);
};

const buildPrompt = (topic: string, contentSlides: number): string => `
Write a presentation for the request below.

Return ONLY one JSON object. No markdown fences, no commentary.
{"title": "", "subtitle": "", "theme": "indigo", "slides": [{"title": "", "bullets": ["", ""], "notes": ""}]}

Rules:
- "theme" must be one of: ${PPT_THEMES.join(", ")}. Pick the one that suits the topic.
- Put exactly ${contentSlides} items in "slides". The title slide is added automatically, so do not include it.
- The last slide should be a short summary or key takeaways.
- Each slide has 3 to 5 bullets. Each bullet is one short sentence (maximum 20 words).
- Slide titles are short (maximum 8 words).
- "notes" is 1 to 3 sentences of speaker notes for that slide.
- Plain text only: no markdown, no emojis.
- Be factual. Do not invent statistics, quotes or sources.
- Write in the same language as the request.

Request:
${topic}
`;

const extractJson = (raw: string): unknown => {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");

  if (start === -1 || end <= start) throw new Error("No JSON object in model output");

  return JSON.parse(raw.slice(start, end + 1));
};

const writeContent = async (topic: string, contentSlides: number): Promise<PptContent> => {
  const llm = await getModel("ppt");

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await llm.invoke(buildPrompt(topic, contentSlides));
      const parsed = pptContentSchema.parse(extractJson(toText(response.content)));

      return { ...parsed, slides: parsed.slides.slice(0, contentSlides) };
    } catch (error) {
      console.error(
        `PPT content attempt ${attempt + 1} failed:`,
        error instanceof Error ? error.message.slice(0, 200) : "unknown"
      );
    }
  }

  throw new PptError(502, "I couldn't write a valid presentation this time. Please try again.");
};

export const pptAgent = async (state: any) => {
  const prompt = String(state.prompt ?? "").trim();
  const userId = typeof state.userId === "string" ? state.userId : "";

  try {
    if (!userId || userId.startsWith("guest:")) {
      return {
        ...state,
        aiResponse: "Please log in to create PowerPoint presentations.",
        images: [],
        artifacts: [],
      };
    }

    if (!allowRequest(`ppt:${userId}`, pptConfig.rateLimitPerMin)) {
      throw new PptError(429, "Too many presentation requests. Please wait a minute.");
    }

    const total = requestedTotal(prompt);
    const content = await writeContent(prompt, total - 1);

    const buffer = await generatePptx(content);
    const token = await savePptx(buffer, content.title);

    const days = Math.max(1, Math.round(pptConfig.linkTtlMs / 86_400_000));
    const outline = content.slides.map((slide, index) => `${index + 2}. ${slide.title}`).join("\n");

    return {
      ...state,
      aiResponse:
        `I've created your presentation: **${content.title}** (${content.slides.length + 1} slides)\n\n` +
        `1. Title\n${outline}\n\n` +
        `[⬇ Download PPTX](/api/agent/ppt/download/${token})\n\n` +
        `This link works for ${days} days. Open it in PowerPoint, Keynote or Google Slides.`,
      images: [],
      artifacts: [],
    };
  } catch (error) {
    console.error("PPT agent failed:", error instanceof Error ? error.message.slice(0, 300) : "unknown");

    const message =
      error instanceof PptError
        ? error.publicMessage
        : "Sorry, I couldn't create the presentation this time. Please try again.";

    return { ...state, aiResponse: message, images: [], artifacts: [] };
  }
};