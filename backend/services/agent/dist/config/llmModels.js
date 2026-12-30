"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getModel = void 0;
const groq_1 = require("@langchain/groq");
const getModel = async (agent) => {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
        throw new Error("GROQ_API_KEY is not configured");
    }
    const base = { model: "openai/gpt-oss-120b", apiKey };
    switch (agent) {
        case "coding":
            return new groq_1.ChatGroq({ ...base, temperature: 0, maxTokens: 6000 });
        case "pdf":
            return new groq_1.ChatGroq({ ...base, temperature: 0.3, maxTokens: 6000 });
        case "ppt":
            return new groq_1.ChatGroq({ ...base, temperature: 0.5, maxTokens: 6000 });
        case "image":
            return new groq_1.ChatGroq({ ...base, temperature: 0.7, maxTokens: 2000 });
        default:
            return new groq_1.ChatGroq(base);
    }
};
exports.getModel = getModel;
