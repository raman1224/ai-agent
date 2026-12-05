import axios from "axios";

import type { GeneratedArtifact } from "@/types/chat";
import api from "@/utils/axios";

interface SendPdfPayload {
  prompt: string;
  conversationId: string;
  file: File;
}

interface SendPdfResponse {
  answer: string;
  images?: string[];
  artifacts?: GeneratedArtifact[];
}

export default async function sendPdf({ prompt, conversationId, file }: SendPdfPayload): Promise<SendPdfResponse> {
  const form = new FormData();
  form.append("prompt", prompt);
  form.append("conversationId", conversationId);
  form.append("file", file);

  try {
    const { data } = await api.post<SendPdfResponse>("/api/agent/pdf/ask", form, { timeout: 120000 });
    return data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      const message = (error.response?.data as { message?: string } | undefined)?.message;

      if (status === 401) throw new Error("Please log in to use PDF mode.");
      if (status === 413) throw new Error("The PDF is too large to upload.");
      throw new Error(message ?? "PDF request failed. Please try again.");
    }

    throw new Error("PDF request failed. Please try again.");
  }
}