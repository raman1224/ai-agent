"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pptAgent = void 0;
const llmModels_js_1 = require("../config/llmModels.js");
const text_js_1 = require("../utils/text.js");
const vision_limiter_js_1 = require("../vision/vision.limiter.js");
const ppt_config_js_1 = require("../ppt/ppt.config.js");
const ppt_errors_js_1 = require("../ppt/ppt.errors.js");
const ppt_generate_js_1 = require("../ppt/ppt.generate.js");
const ppt_schema_js_1 = require("../ppt/ppt.schema.js");
const ppt_storage_js_1 = require("../ppt/ppt.storage.js");
const DEFAULT_TOTAL_SLIDES = 8;
const requestedTotal = (prompt) => {
    const match = prompt.match(/\b(\d{1,2})\s*-?\s*slides?\b/i);
    const total = match ? Number(match[1]) : DEFAULT_TOTAL_SLIDES;
    return Math.min(Math.max(total, 3), ppt_config_js_1.pptConfig.maxSlides);
};
const buildPrompt = (topic, contentSlides) => `
Write a presentation for the request below.

Return ONLY one JSON object. No markdown fences, no commentary.
{"title": "", "subtitle": "", "theme": "indigo", "slides": [{"title": "", "bullets": ["", ""], "notes": ""}]}

Rules:
- "theme" must be one of: ${ppt_schema_js_1.PPT_THEMES.join(", ")}. Pick the one that suits the topic.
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
const extractJson = (raw) => {
    const start = raw.indexOf("{");
    const end = raw.lastIndexOf("}");
    if (start === -1 || end <= start)
        throw new Error("No JSON object in model output");
    return JSON.parse(raw.slice(start, end + 1));
};
const writeContent = async (topic, contentSlides) => {
    const llm = await (0, llmModels_js_1.getModel)("ppt");
    for (let attempt = 0; attempt < 2; attempt++) {
        try {
            const response = await llm.invoke(buildPrompt(topic, contentSlides));
            const parsed = ppt_schema_js_1.pptContentSchema.parse(extractJson((0, text_js_1.toText)(response.content)));
            return { ...parsed, slides: parsed.slides.slice(0, contentSlides) };
        }
        catch (error) {
            console.error(`PPT content attempt ${attempt + 1} failed:`, error instanceof Error ? error.message.slice(0, 200) : "unknown");
        }
    }
    throw new ppt_errors_js_1.PptError(502, "I couldn't write a valid presentation this time. Please try again.");
};
const pptAgent = async (state) => {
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
        if (!(0, vision_limiter_js_1.allowRequest)(`ppt:${userId}`, ppt_config_js_1.pptConfig.rateLimitPerMin)) {
            throw new ppt_errors_js_1.PptError(429, "Too many presentation requests. Please wait a minute.");
        }
        const total = requestedTotal(prompt);
        const content = await writeContent(prompt, total - 1);
        const buffer = await (0, ppt_generate_js_1.generatePptx)(content);
        const token = await (0, ppt_storage_js_1.savePptx)(buffer, content.title);
        const days = Math.max(1, Math.round(ppt_config_js_1.pptConfig.linkTtlMs / 86_400_000));
        const outline = content.slides.map((slide, index) => `${index + 2}. ${slide.title}`).join("\n");
        return {
            ...state,
            aiResponse: `I've created your presentation: **${content.title}** (${content.slides.length + 1} slides)\n\n` +
                `1. Title\n${outline}\n\n` +
                `[⬇ Download PPTX](/api/agent/ppt/download/${token})\n\n` +
                `This link works for ${days} days. Open it in PowerPoint, Keynote or Google Slides.`,
            images: [],
            artifacts: [],
        };
    }
    catch (error) {
        console.error("PPT agent failed:", error instanceof Error ? error.message.slice(0, 300) : "unknown");
        const message = error instanceof ppt_errors_js_1.PptError
            ? error.publicMessage
            : "Sorry, I couldn't create the presentation this time. Please try again.";
        return { ...state, aiResponse: message, images: [], artifacts: [] };
    }
};
exports.pptAgent = pptAgent;
