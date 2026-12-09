"use strict";
// // // import { ChatGroq } from "@langchain/groq";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getModel = void 0;
// // // export const getModel = async (agent: string) => {
// // //   const apiKey = process.env.GROQ_API_KEY;
// // //   if (!apiKey) {
// // //     throw new Error("GROQ_API_KEY is not configured");
// // //   }
// // //   if (agent === "coding") {
// // //     return new ChatGroq({
// // //       model: "openai/gpt-oss-120b",
// // //       apiKey,
// // //       temperature: 0,
// // //       maxTokens: 6000,
// // //     });
// // //   }
// // //     if (agent === "pdf") {
// // //     return new ChatGroq({
// // //       model: "openai/gpt-oss-120b",
// // //       apiKey,
// // //       // temperature: 0,
// // //       // maxTokens: 6000,
// // //     });
// // //   }
// // //       if (agent === "image" || "vision") {
// // //     return new ChatGroq({
// // //       model: "openai/gpt-oss-120b",
// // //       apiKey,
// // //       // temperature: 0,
// // //       // maxTokens: 6000,
// // //     });
// // //   }
// // //   return new ChatGroq({
// // //     model: "openai/gpt-oss-120b",
// // //     apiKey,
// // //   });
// // // };
// import { ChatGroq } from "@langchain/groq";
// import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
// export const getModel = async (agent: string) => {
//   const gemini = new ChatGoogleGenerativeAI({
//     model: "gemini-2.5-flash",
//     apiKey: process.env.GEMINI_API_KEY
//   })
//   const apiKey = process.env.GROQ_API_KEY;
//   if (!apiKey) {
//     throw new Error("GROQ_API_KEY is not configured");
//   }
//   const base = { model: "openai/gpt-oss-120b", apiKey };
//   switch (agent) {
//     case "coding":
//       return new ChatGroq({ ...base, temperature: 0, maxTokens: 6000 });
//     case "pdf":
//       return new ChatGroq({ ...base, temperature: 0.3, maxTokens: 6000 });
//     case "ppt":
//       return new ChatGroq({ ...base, temperature: 0.5, maxTokens: 6000 });
//     case "image":
//       return new ChatGroq({ ...base, temperature: 0.7, maxTokens: 2000 });
//     case "imageAnalyzer":
//       return gemini;
//     case "pdfRag":
//       return gemini;
//     default:
//       return new ChatGroq(base);
//   }
// };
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
