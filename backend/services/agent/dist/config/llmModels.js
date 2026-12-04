"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getModel = void 0;
const groq_1 = require("@langchain/groq");
const getModel = async (agent) => {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
        throw new Error("GROQ_API_KEY is not configured");
    }
    if (agent === "coding") {
        return new groq_1.ChatGroq({
            model: "openai/gpt-oss-120b",
            apiKey,
            temperature: 0,
            maxTokens: 6000,
        });
    }
    return new groq_1.ChatGroq({
        model: "openai/gpt-oss-120b",
        apiKey,
    });
};
exports.getModel = getModel;
