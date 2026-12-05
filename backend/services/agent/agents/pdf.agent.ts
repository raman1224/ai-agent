// import { getModel } from "../config/llmModels"
// import { generatePdf } from "../utils/generatePdf"

// export const pdfAgent = async (state:any, res: Response)=> {
//     try {
//         const llm = await getModel("pdf")
//         const prompt = `
//         you are an expert document writer.
//         Return ONLY valid JSON.
//         Do NOT return markdown.
//         Do NOT return explanations.
//         Structure:
//         {
//         "title":"",
//         "subtitle":"",
//         "sections":[
//         {
//         "heading":"",
//         "points":[]
//         }
//         ]
//         }
//         Generate 4-8 sections.
//         each section should have 3-6 concise bullet points.

//         Topic:
//         ${state.prompt}
//         `
//         const res = await llm.invoke(prompt)
//         const data = JSON.parse(res.content)
//         const pdfBuffer = await generatePdf(data)
//         const filename = `pdf-${DataTransfer.now()}.pdf`
        
//     } catch (error){
//     console.log(error);
    
//     }
// }


import { getModel } from "../config/llmModels";
import { toText } from "../utils/text";
import { loadDoc } from "../pdf/pdf.docstore";
import { PdfError } from "../pdf/pdf.errors.js";
import { pdfConfig } from "../pdf/pdf.config.js";
import { generatePdf } from "../pdf/pdf.generate.js";
import { answerFromDocument } from "../pdf/pdf.read.js";
import { pdfContentSchema, type PdfContent } from "../pdf/pdf.schema.js";
import { savePdf } from "../pdf/pdf.storage.js";

const buildPrompt = (topic: string): string => `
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

const extractJson = (raw: string): unknown => {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");

  if (start === -1 || end <= start) throw new Error("No JSON object in model output");

  return JSON.parse(raw.slice(start, end + 1));
};

const writeContent = async (topic: string): Promise<PdfContent> => {
  const llm = await getModel("pdf");

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await llm.invoke(buildPrompt(topic));
      return pdfContentSchema.parse(extractJson(toText(response.content)));
    } catch (error) {
      console.error(`PDF content attempt ${attempt + 1} failed:`, error instanceof Error ? error.message.slice(0, 200) : "unknown");
    }
  }

  throw new PdfError(502, "I couldn't write a valid document this time. Please try again.");
};

const wantsNewPdf = async (prompt: string): Promise<boolean> => {
  try {
    const llm = await getModel("router");
    const response = await llm.invoke(`A user has an uploaded PDF open in this conversation. What does the new message want?
Reply with exactly one word:
QUESTION - asks about, summarizes, explains or extracts from the uploaded PDF
CREATE - asks to create or write a NEW PDF document

Message: ${prompt}`);

    return toText(response.content).toUpperCase().includes("CREATE");
  } catch {
    return false;
  }
};

export const pdfAgent = async (state: any) => {
  const prompt = String(state.prompt ?? "").trim();
  const userId = typeof state.userId === "string" ? state.userId : "";
  const conversationId = typeof state.conversationId === "string" ? state.conversationId : "";

  try {
    if (userId && !userId.startsWith("guest:") && conversationId) {
      const doc = await loadDoc(userId, conversationId);

      if (doc && !(await wantsNewPdf(prompt))) {
        const answer = await answerFromDocument(doc, prompt);
        return { ...state, aiResponse: answer, images: [], artifacts: [] };
      }
    }

    // 2) make new PDF 
    const content = await writeContent(prompt);
    const buffer = await generatePdf(content);
    const token = await savePdf(buffer, content.title);

    const days = Math.max(1, Math.round(pdfConfig.linkTtlMs / 86_400_000));
    const outline = content.sections.map((section) => `- ${section.heading}`).join("\n");

    return {
      ...state,
      aiResponse:
        `I've created your PDF: **${content.title}**\n\n${outline}\n\n` +
        `[⬇ Download PDF](/api/agent/pdf/download/${token})\n\n` +
        `This link works for ${days} days.`,
      images: [],
      artifacts: [],
    };
  } catch (error) {
    console.error("PDF agent failed:", error instanceof Error ? error.message.slice(0, 300) : "unknown");

    const message =
      error instanceof PdfError ? error.publicMessage : "Sorry, I couldn't create the PDF this time. Please try again.";

    return { ...state, aiResponse: message, images: [], artifacts: [] };
  }
};