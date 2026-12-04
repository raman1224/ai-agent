import axios from "axios";

import type { GeneratedArtifact } from "@/types/chat";
import api from "@/utils/axios";

interface SendVisionPayload {
  prompt: string;
  conversationId: string;
  files: File[];
}

interface SendVisionResponse {
  answer: string;
  images?: string[];
  artifacts?: GeneratedArtifact[];
}

export default async function sendVision({
  prompt,
  conversationId,
  files,
}: SendVisionPayload): Promise<SendVisionResponse> {
  const form = new FormData();
  form.append("prompt", prompt);
  form.append("conversationId", conversationId);
  files.forEach((file) => form.append("images", file));

  try {
    const { data } = await api.post<SendVisionResponse>("/api/agent/vision", form, {
      timeout: 120000,
    });
    return data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      const message = (error.response?.data as { message?: string } | undefined)?.message;

      if (status === 401) throw new Error("Please log in to use Image mode.");
      if (status === 413) throw new Error("The images are too large to upload.");
      throw new Error(message ?? "Image analysis failed. Please try again.");
    }

    throw new Error("Image analysis failed. Please try again.");
  }
}