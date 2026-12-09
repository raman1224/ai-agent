"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pdfAgent = void 0;
const llmModels_1 = require("../config/llmModels");
const text_1 = require("../utils/text");
const pdf_errors_js_1 = require("../pdf/pdf.errors.js");
const pdf_config_js_1 = require("../pdf/pdf.config.js");
const pdf_generate_js_1 = require("../pdf/pdf.generate.js");
// import { answerFromDocument } from "../pdf/pdf.read.js";
const pdf_schema_js_1 = require("../pdf/pdf.schema.js");
const pdf_storage_js_1 = require("../pdf/pdf.storage.js");
const pdf_read_js_1 = require("../pdf/pdf.read.js");
const rag_store_js_1 = require("../rag/rag.store.js");
const buildPrompt = (topic) => `
You are an expert document writer. Write a well-structured document for the request below.
Write in the same language as the request.

Return ONLY one JSON object. No markdown fences, no commentary.
{"title": "", "subtitle": "", "sections": [{"heading": "", "points": ["", ""]}]}

Rules:
- 4 to 8 sections.
- Each section has 3 to 6 bullet points, each one or two clear sentences.
- Be factual. Do not invent statistics, quotes or citations.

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
const writeContent = async (topic) => {
    const llm = await (0, llmModels_1.getModel)("pdf");
    for (let attempt = 0; attempt < 2; attempt++) {
        try {
            const response = await llm.invoke(buildPrompt(topic));
            return pdf_schema_js_1.pdfContentSchema.parse(extractJson((0, text_1.toText)(response.content)));
        }
        catch (error) {
            console.error(`PDF content attempt ${attempt + 1} failed:`, error instanceof Error ? error.message.slice(0, 200) : "unknown");
        }
    }
    throw new pdf_errors_js_1.PdfError(502, "I couldn't write a valid document this time. Please try again.");
};
const wantsNewPdf = async (prompt) => {
    try {
        const llm = await (0, llmModels_1.getModel)("router");
        const response = await llm.invoke(`A user has an uploaded PDF open in this conversation. What does the new message want?
Reply with exactly one word:
QUESTION - asks about, summarizes, explains or extracts from the uploaded PDF
CREATE - asks to create or write a NEW PDF document

Message: ${prompt}`);
        return (0, text_1.toText)(response.content).toUpperCase().includes("CREATE");
    }
    catch {
        return false;
    }
};
const pdfAgent = async (state) => {
    const prompt = String(state.prompt ?? "").trim();
    const userId = typeof state.userId === "string" ? state.userId : "";
    const conversationId = typeof state.conversationId === "string" ? state.conversationId : "";
    try {
        // if (userId && !userId.startsWith("guest:") && conversationId) {
        //   const doc = await loadDoc(userId, conversationId);
        //   if (doc && !(await wantsNewPdf(prompt))) {
        //     const answer = await answerFromDocument(doc, prompt);
        //     return { ...state, aiResponse: answer, images: [], artifacts: [] };
        //   }
        // }
        if (userId && !userId.startsWith("guest:") && conversationId) {
            const meta = await (0, rag_store_js_1.getRagMeta)(userId, conversationId);
            if (meta && !(await wantsNewPdf(prompt))) {
                const answer = await (0, pdf_read_js_1.answerFromRag)(userId, conversationId, prompt);
                return { ...state, aiResponse: answer, images: [], artifacts: [] };
            }
        }
        // 2) make new PDF 
        const content = await writeContent(prompt);
        const buffer = await (0, pdf_generate_js_1.generatePdf)(content);
        const token = await (0, pdf_storage_js_1.savePdf)(buffer, content.title);
        const days = Math.max(1, Math.round(pdf_config_js_1.pdfConfig.linkTtlMs / 86_400_000));
        const outline = content.sections.map((section) => `- ${section.heading}`).join("\n");
        return {
            ...state,
            aiResponse: `I've created your PDF: **${content.title}**\n\n${outline}\n\n` +
                `[⬇ Download PDF](/api/agent/pdf/download/${token})\n\n` +
                `This link works for ${days} days.`,
            images: [],
            artifacts: [],
        };
    }
    catch (error) {
        console.error("PDF agent failed:", error instanceof Error ? error.message.slice(0, 300) : "unknown");
        const message = error instanceof pdf_errors_js_1.PdfError ? error.publicMessage : "Sorry, I couldn't create the PDF this time. Please try again.";
        return { ...state, aiResponse: message, images: [], artifacts: [] };
    }
};
exports.pdfAgent = pdfAgent;
