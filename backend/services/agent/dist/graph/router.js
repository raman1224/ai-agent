"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.router = void 0;
const llmModels_js_1 = require("../config/llmModels.js");
const text_js_1 = require("../utils/text.js");
const ALLOWED_AGENTS = ["chat", "search", "coding", "pdf", "ppt", "image"];
const router = async (state) => {
    const requested = typeof state.agent === "string" ? state.agent.trim().toLowerCase() : "auto";
    if (requested !== "auto") {
        return {
            ...state,
            agent: ALLOWED_AGENTS.includes(requested) ? requested : "chat",
        };
    }
    if (state.file?.mimetype === "application/pdf") {
        return {
            ...state,
            agent: "pdfRag"
        };
    }
    if (state.file?.mimetype?.startsWith("image/")) {
        return {
            ...state,
            agent: "imageAnalyzer"
        };
    }
    const llm = await (0, llmModels_js_1.getModel)("router");
    const response = await llm.invoke(`You are an agent router.
Available agents: chat, search, coding, pdf, ppt, image

Rules:
chat: general conversation, explanation, learning, questions.
search: current events, latest information, news, internet lookup.
coding: generate code, debug code, build projects, architecture, API design.
pdf: ONLY when the user explicitly asks to create/generate a PDF file or document, or asks about an uploaded PDF.
ppt: ONLY when the user explicitly asks to create a presentation, PowerPoint, PPT, slides or a slide deck.
image: ONLY when the user asks to create, draw, generate or design a NEW picture, image, illustration, logo or poster.

Return only one word: chat, search, coding, pdf, ppt or image.

User query:
${state.prompt}
`);
    const text = (0, text_js_1.toText)(response.content).trim().toLowerCase();
    const picked = ALLOWED_AGENTS.find((name) => text.includes(name)) ?? "chat";
    return { ...state, agent: picked };
};
exports.router = router;
