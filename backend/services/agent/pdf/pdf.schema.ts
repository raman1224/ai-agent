import { z } from "zod";

const clip = (max: number) => z.string().transform((value) => value.trim().slice(0, max));

export const pdfContentSchema = z
  .object({
    title: clip(150).refine((value) => value.length > 0, { message: "empty title" }),
    subtitle: clip(250).nullish().transform((value) => value ?? ""),
    sections: z
      .array(
        z.object({
          heading: clip(150),
          points: z.array(clip(600)).transform((points) => points.filter(Boolean).slice(0, 12)),
        })
      )
      .transform((sections) =>
        sections.filter((section) => section.heading && section.points.length > 0).slice(0, 12)
      ),
  })
  .refine((data) => data.sections.length > 0, { message: "no sections" });

export type PdfContent = z.infer<typeof pdfContentSchema>;