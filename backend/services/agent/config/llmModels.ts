// // import { ChatGroq } from "@langchain/groq";

// // export const getModel = async (agent: string) => {
// //   const apiKey = process.env.GROQ_API_KEY;
// //   if (!apiKey) {
// //     throw new Error("GROQ_API_KEY is not configured");
// //   }

// //   if (agent === "coding") {
// //     return new ChatGroq({
// //       model: "openai/gpt-oss-120b",
// //       apiKey,
// //       temperature: 0,
// //       maxTokens: 6000,
// //     });
// //   }
// //     if (agent === "pdf") {
// //     return new ChatGroq({
// //       model: "openai/gpt-oss-120b",
// //       apiKey,
// //       // temperature: 0,
// //       // maxTokens: 6000,
// //     });
// //   }
// //       if (agent === "image" || "vision") {
// //     return new ChatGroq({
// //       model: "openai/gpt-oss-120b",
// //       apiKey,
// //       // temperature: 0,
// //       // maxTokens: 6000,
// //     });
// //   }


// //   return new ChatGroq({
// //     model: "openai/gpt-oss-120b",
// //     apiKey,
// //   });
// // };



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





// import { ChatGroq } from "@langchain/groq";
// import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

// type AgentType =
//   | "chat"
//   | "coding"
//   | "pdf"
//   | "image"
//   | "ppt"
//   | "search";

// export const getModel = (agent: AgentType) => {
//   const groqKey = process.env.GROQ_API_KEY;
//   const geminiKey = process.env.GEMINI_API_KEY;

//   const groqModel = process.env.GROQ_MODEL;
//   const geminiModel = process.env.GEMINI_MODEL;

//   switch (agent) {
//     case "chat":
//     case "coding":
//     case "search":
//       if (!groqKey || !groqModel) {
//         throw new Error("Groq configuration missing");
//       }

//       return new ChatGroq({
//         apiKey: groqKey,
//         model: groqModel,
//         temperature: agent === "coding" ? 0 : 0.3,
//         maxTokens: 6000,
//       });

//     case "pdf":
//     case "image":
//     case "ppt":
//       if (!geminiKey || !geminiModel) {
//         throw new Error("Gemini configuration missing");
//       }

//       return new ChatGoogleGenerativeAI({
//         apiKey: geminiKey,
//         model: geminiModel,
//         temperature: agent === "ppt" ? 0.5 : 0.2,
//         maxOutputTokens: 6000,
//       });

//     default:
//       throw new Error(`Unsupported agent: ${agent}`);
//   }
// };
