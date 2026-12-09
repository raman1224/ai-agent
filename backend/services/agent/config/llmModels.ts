import { ChatGroq } from "@langchain/groq";

export const getModel = async (agent: string) => {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    throw new Error("GROQ_API_KEY is not configured");
  }

  const base = { model: "openai/gpt-oss-120b", apiKey };

  switch (agent) {
    case "coding":
      return new ChatGroq({ ...base, temperature: 0, maxTokens: 6000 });
    case "pdf":
      return new ChatGroq({ ...base, temperature: 0.3, maxTokens: 6000 });
    case "ppt":
      return new ChatGroq({ ...base, temperature: 0.5, maxTokens: 6000 });
    case "image":
      return new ChatGroq({ ...base, temperature: 0.7, maxTokens: 2000 });
    default:
      return new ChatGroq(base);
  }
};