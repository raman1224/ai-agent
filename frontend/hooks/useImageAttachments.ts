"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DragEvent } from "react";

export const VISION_MAX_FILES = 3;
export const VISION_MAX_FILE_MB = 4;

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = VISION_MAX_FILE_MB * 1024 * 1024;

export type Attachment = {
  id: string;
  file: File;
  previewUrl: string;
};

export function useImageAttachments() {
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const currentRef = useRef<Attachment[]>([]);

  const commit = (next: Attachment[]) => {
    currentRef.current = next;
    setAttachments(next);
  };

  const addFiles = useCallback((incoming: File[]) => {
    const current = currentRef.current;
    const accepted: Attachment[] = [];
    let message: string | null = null;

    for (const file of incoming) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        message = "Only JPG, PNG and WEBP images are supported.";
        continue;
      }

      if (file.size > MAX_BYTES) {
        message = `Each image must be under ${VISION_MAX_FILE_MB} MB.`;
        continue;
      }

      if (current.length + accepted.length >= VISION_MAX_FILES) {
        message = `You can attach up to ${VISION_MAX_FILES} images.`;
        break;
      }

      accepted.push({
        id: crypto.randomUUID(),
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    setError(message);

    if (accepted.length > 0) {
      commit([...current, ...accepted]);
    }
  }, []);

  const remove = useCallback((id: string) => {
    const target = currentRef.current.find((item) => item.id === id);
    if (target) URL.revokeObjectURL(target.previewUrl);
    commit(currentRef.current.filter((item) => item.id !== id));
    setError(null);
  }, []);

  const reset = useCallback(() => {
    commit([]);
    setError(null);
  }, []);

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items) return;

      const files: File[] = [];
      for (const item of Array.from(items)) {
        if (item.kind === "file" && item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) files.push(file);
        }
      }

      if (files.length === 0) return;

      event.preventDefault();
      addFiles(files);
    };

    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, [addFiles]);

  useEffect(() => {
    return () => {
      currentRef.current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
  }, []);

  const hasFiles = (event: DragEvent) => event.dataTransfer?.types?.includes("Files");

  const dropHandlers = {
    onDragOver: (event: DragEvent<HTMLElement>) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
    },
    onDragEnter: (event: DragEvent<HTMLElement>) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      setIsDragging(true);
    },
    onDragLeave: (event: DragEvent<HTMLElement>) => {
      if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
      setIsDragging(false);
    },
    onDrop: (event: DragEvent<HTMLElement>) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      setIsDragging(false);
      addFiles(Array.from(event.dataTransfer.files));
    },
  };

  return { attachments, error, isDragging, addFiles, remove, reset, dropHandlers };
}