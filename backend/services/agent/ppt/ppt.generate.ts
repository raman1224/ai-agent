import PptxGenJS from "pptxgenjs";

import type { PptContent, PptTheme } from "./ppt.schema.js";

type Slide = ReturnType<PptxGenJS["addSlide"]>;
type Palette = { dark: string; accent: string; soft: string; light: string };

const PALETTES: Record<PptTheme, Palette> = {
  indigo: { dark: "1E1B4B", accent: "6366F1", soft: "EEF2FF", light: "C7D2FE" },
  emerald: { dark: "064E3B", accent: "10B981", soft: "ECFDF5", light: "A7F3D0" },
  rose: { dark: "4C0519", accent: "F43F5E", soft: "FFF1F2", light: "FECDD3" },
  amber: { dark: "451A03", accent: "F59E0B", soft: "FFFBEB", light: "FDE68A" },
  slate: { dark: "0F172A", accent: "64748B", soft: "F1F5F9", light: "CBD5E1" },
};

const FONT = "Calibri";
const MARGIN_X = 0.7;
const CONTENT_W = 11.93; // LAYOUT_WIDE (13.33in) - 2 * 0.7

const rect = (pptx: PptxGenJS, slide: Slide, x: number, y: number, w: number, h: number, color: string): void => {
  slide.addShape(pptx.ShapeType.rect, {
    x,
    y,
    w,
    h,
    fill: { color },
    line: { color, width: 0.5 },
  });
};

const addFooter = (slide: Slide): void => {
  slide.addText("Nirnaaya AI", {
    x: MARGIN_X,
    y: 6.95,
    w: 4,
    h: 0.3,
    fontFace: FONT,
    fontSize: 10,
    color: "9CA3AF",
    margin: 0,
  });

  slide.slideNumber = {
    x: 12.0,
    y: 6.95,
    w: 0.63,
    h: 0.3,
    fontFace: FONT,
    fontSize: 10,
    color: "9CA3AF",
    align: "right",
  };
};

const addTitleSlide = (pptx: PptxGenJS, content: PptContent, palette: Palette): void => {
  const slide = pptx.addSlide();
  slide.background = { color: palette.dark };

  rect(pptx, slide, 0, 0, 0.35, 7.5, palette.accent);

  const titleSize = content.title.length <= 40 ? 44 : content.title.length <= 70 ? 36 : 30;

  slide.addText(content.title, {
    x: 1.0,
    y: 1.7,
    w: 11.3,
    h: 2.4,
    fontFace: FONT,
    fontSize: titleSize,
    bold: true,
    color: "FFFFFF",
    valign: "bottom",
    margin: 0,
  });

  rect(pptx, slide, 1.0, 4.3, 1.4, 0.08, palette.accent);

  if (content.subtitle) {
    slide.addText(content.subtitle, {
      x: 1.0,
      y: 4.6,
      w: 11.3,
      h: 1.3,
      fontFace: FONT,
      fontSize: 20,
      color: palette.light,
      valign: "top",
      margin: 0,
    });
  }

  slide.addText("Created with Nirnaaya AI", {
    x: 1.0,
    y: 6.8,
    w: 6,
    h: 0.35,
    fontFace: FONT,
    fontSize: 11,
    color: palette.light,
    margin: 0,
  });
};

const useCards = (bullets: string[]): boolean =>
  bullets.length >= 3 && bullets.length <= 4 && bullets.every((bullet) => bullet.length <= 110);

const addCards = (pptx: PptxGenJS, slide: Slide, bullets: string[], palette: Palette): void => {
  const gap = 0.3;
  const count = bullets.length;
  const width = (CONTENT_W - gap * (count - 1)) / count;
  const top = 1.95;
  const height = 4.3;

  bullets.forEach((text, index) => {
    const x = MARGIN_X + index * (width + gap);

    rect(pptx, slide, x, top, width, height, palette.soft);
    rect(pptx, slide, x, top, width, 0.1, palette.accent);

    slide.addText(String(index + 1).padStart(2, "0"), {
      x: x + 0.25,
      y: top + 0.35,
      w: width - 0.5,
      h: 0.7,
      fontFace: FONT,
      fontSize: 30,
      bold: true,
      color: palette.accent,
      valign: "middle",
      margin: 0,
    });

    slide.addText(text, {
      x: x + 0.25,
      y: top + 1.2,
      w: width - 0.5,
      h: height - 1.5,
      fontFace: FONT,
      fontSize: count === 4 ? 15 : 17,
      color: "1F2937",
      valign: "top",
      margin: 0,
    });
  });
};

const addBullets = (slide: Slide, bullets: string[]): void => {
  const total = bullets.reduce((sum, bullet) => sum + bullet.length, 0);
  const fontSize = bullets.length <= 4 && total <= 300 ? 22 : total <= 520 ? 20 : total <= 760 ? 18 : 16;

  slide.addText(
    bullets.map((text, index) => ({
      text,
      options: {
        bullet: { indent: 22 },
        breakLine: index < bullets.length - 1,
        paraSpaceAfter: 10,
      },
    })),
    {
      x: MARGIN_X,
      y: 1.9,
      w: CONTENT_W,
      h: 4.8,
      fontFace: FONT,
      fontSize,
      color: "1F2937",
      valign: "top",
      margin: 0,
    }
  );
};

const addContentSlide = (
  pptx: PptxGenJS,
  item: PptContent["slides"][number],
  palette: Palette
): void => {
  const slide = pptx.addSlide();
  slide.background = { color: "FFFFFF" };

  const titleSize = item.title.length <= 45 ? 30 : item.title.length <= 70 ? 26 : 22;

  slide.addText(item.title, {
    x: MARGIN_X,
    y: 0.45,
    w: CONTENT_W,
    h: 0.95,
    fontFace: FONT,
    fontSize: titleSize,
    bold: true,
    color: "111827",
    valign: "middle",
    margin: 0,
  });

  rect(pptx, slide, MARGIN_X, 1.5, 1.2, 0.07, palette.accent);

  if (useCards(item.bullets)) {
    addCards(pptx, slide, item.bullets, palette);
  } else {
    addBullets(slide, item.bullets);
  }

  addFooter(slide);

  if (item.notes) {
    slide.addNotes(item.notes);
  }
};

const toBuffer = (output: unknown): Buffer => {
  if (Buffer.isBuffer(output)) return output;
  if (output instanceof Uint8Array) return Buffer.from(output);
  if (output instanceof ArrayBuffer) return Buffer.from(output);
  throw new Error("Unexpected PPTX output type");
};

export const generatePptx = async (content: PptContent): Promise<Buffer> => {
  const palette = PALETTES[content.theme];

  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.author = "Nirnaaya AI";
  pptx.company = "Nirnaaya AI";
  pptx.title = content.title;

  addTitleSlide(pptx, content, palette);

  for (const item of content.slides) {
    addContentSlide(pptx, item, palette);
  }

  const output = await pptx.write({ outputType: "nodebuffer" } as unknown as Parameters<PptxGenJS["write"]>[0]);

  return toBuffer(output);
};