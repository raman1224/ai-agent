import { ChatGroq } from "@langchain/groq";

export const getModel = async (agent: string) => {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error("GROQ_API_KEY is not configured");
  }

  if (agent === "coding") {
    return new ChatGroq({
      model: "openai/gpt-oss-120b",
      apiKey,
      temperature: 0,
      maxTokens: 6000,
    });
  }

  return new ChatGroq({
    model: "openai/gpt-oss-120b",
    apiKey,
  });
};