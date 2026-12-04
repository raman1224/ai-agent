"use client";

import { X } from "lucide-react";

import type { Attachment } from "@/hooks/useImageAttachments";

type Props = {
  attachments: Attachment[];
  onRemove: (id: string) => void;
  disabled?: boolean;
};

export default function AttachmentPreviews({ attachments, onRemove, disabled }: Props) {
  if (attachments.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2 px-4 pt-3 sm:px-5">
      {attachments.map((item, index) => (
        <div
          key={item.id}
          className="relative h-16 w-16 overflow-hidden rounded-lg border border-white/10 bg-black/30"
        >
          <img
            src={item.previewUrl}
            alt={`Attachment ${index + 1}`}
            className="h-full w-full object-cover"
          />

          <button
            type="button"
            onClick={() => onRemove(item.id)}
            disabled={disabled}
            aria-label={`Remove image ${index + 1}`}
            className="absolute right-0.5 top-0.5 rounded-full bg-black/70 p-0.5 text-white transition hover:bg-red-500/80 disabled:opacity-40"
          >
            <X size={12} />
          </button>
        </div>
      ))}
    </div>
  );
}