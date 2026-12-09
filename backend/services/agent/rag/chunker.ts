const CHUNK_SIZE = 1000;
const CHUNK_OVERLAP = 200;

export const splitText = (text: string, size = CHUNK_SIZE, overlap = CHUNK_OVERLAP): string[] => {
  const pieces: string[] = [];

  for (const paragraph of text.split(/\n{2,}/)) {
    const clean = paragraph.trim();
    if (!clean) continue;

    if (clean.length <= size) {
      pieces.push(clean);
      continue;
    }

    for (const sentence of clean.split(/(?<=[.!?])\s+/)) {
      const part = sentence.trim();
      if (!part) continue;

      if (part.length <= size) {
        pieces.push(part);
      } else {
        for (let start = 0; start < part.length; start += size) {
          pieces.push(part.slice(start, start + size));
        }
      }
    }
  }

  const chunks: string[] = [];
  let current = "";

  for (const piece of pieces) {
    if (current && current.length + piece.length + 1 > size) {
      chunks.push(current);

      const tail = current.slice(-overlap);
      const cut = tail.indexOf(" ");
      current = `${cut > 0 ? tail.slice(cut + 1) : tail} ${piece}`;
    } else {
      current = current ? `${current}\n${piece}` : piece;
    }
  }

  if (current) chunks.push(current);

  return chunks;
};