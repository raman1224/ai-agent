import { z } from "zod";

export const PPT_THEMES = ["indigo", "emerald", "rose", "amber", "slate"] as const;
export type PptTheme = (typeof PPT_THEMES)[number];

const clip = (max: number) => z.string().transform((value) => value.trim().slice(0, max));

export const pptContentSchema = z
  .object({
    title: clip(120).refine((value) => value.length > 0, { message: "empty title" }),
    subtitle: clip(200)
      .nullish()
      .transform((value) => value ?? ""),
    theme: z.enum(PPT_THEMES).catch("indigo"),
    slides: z
      .array(
        z.object({
          title: clip(100),
          bullets: z.array(clip(300)).transform((bullets) => bullets.filter(Boolean).slice(0, 6)),
          notes: clip(1200)
            .nullish()
            .transform((value) => value ?? ""),
        })
      )
      .transform((slides) => slides.filter((slide) => slide.title && slide.bullets.length > 0).slice(0, 30)),
  })
  .refine((data) => data.slides.length > 0, { message: "no slides" });

export type PptContent = z.infer<typeof pptContentSchema>;