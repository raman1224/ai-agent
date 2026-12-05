// import { ChatGoogleGenerativeAI } from "@langchain/google-genai"
// import { getModel } from "../config/llmModels.js"
// import { ChatGroq } from "@langchain/groq"

// export const router = async (state: any): Promise<ChatGroq | ChatGoogleGenerativeAI> => {

//     if(state.agent && state.agent!=="auto"){
//             return {
//         ...state,
//         agent:state.agent
//     }

//     }

//     const llm = await getModel("router")
//     const prompt = `you are an agent router.
//     available agents:
//     - chat
//     - search
//     - coding
//     - pdf
//     - ppt
//     - vision

//     rules:
//     chat: general conversation, explanation, learning, questions.
//     search: current events, latest information, news, recent developments, internet lookup.
//     coding: generate code, debug code, build projects, architecture, api design.
//     pdf: questions about generate PDFs or document contexts or ONLY when the user explicitly asks to create/generate a PDF file or document, or asks about an uploaded PDF.
//     ppt: questions about generate ppts or ppt context.
//     vision: generate image, create image
//     return only one word:
//     chat
//     search
//     coding
//     pdf
//     ppt
//     vision

//     user query:
//     ${state.prompt}
//     `
//     const response = await llm.invoke(prompt)
//     const content = response.content
//     const agent = typeof content === "string"
//         ? content.trim().toLowerCase()
//         : Array.isArray(content)
//             ? content
//                 .filter((block: any) => typeof block === "object" && block && "text" in block && typeof block.text === "string")
//                 .map((block: any) => block.text)
//                 .join("")
//                 .trim()
//                 .toLowerCase()
//             : String(content ?? "").trim().toLowerCase()

//     return {
//         ...state,
//         agent
//     }

// }

import { getModel } from "../config/llmModels.js";
import { toText } from "../utils/text.js";

const ALLOWED_AGENTS = ["chat", "search", "coding", "pdf", "ppt"];

export const router = async (state: any): Promise<Record<string, unknown>> => {
  const requested =
    typeof state.agent === "string" ? state.agent.trim().toLowerCase() : "auto";

  if (requested !== "auto") {
    return {
      ...state,
      agent: ALLOWED_AGENTS.includes(requested) ? requested : "chat",
    };
  }

  const llm = await getModel("router");
  const response = await llm.invoke(`You are an agent router.
Available agents: chat, search, coding, pdf, ppt

Rules:
chat: general conversation, explanation, learning, questions.
search: current events, latest information, news, internet lookup.
coding: generate code, debug code, build projects, architecture, API design.
pdf: ONLY when the user explicitly asks to create/generate a PDF file or document, or asks about an uploaded PDF.
ppt: ONLY when the user explicitly asks to create a presentation, PowerPoint, PPT, slides or a slide deck.

Return only one word: chat, search, coding, pdf or ppt.

User query:
${state.prompt}
`);

  const text = toText(response.content).trim().toLowerCase();
  const picked = ALLOWED_AGENTS.find((name) => text.includes(name)) ?? "chat";

  return { ...state, agent: picked };
};
