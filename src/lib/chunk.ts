/**
 * Splits text into overlapping chunks. Overlap keeps a sentence that spans a
 * chunk boundary readable in both chunks, so retrieval doesn't lose context
 * that happens to fall right at a cut point.
 */
export function chunkText(
  text: string,
  chunkSize = 800,
  overlap = 150
): string[] {
  const clean = text.replace(/\r\n/g, "\n").replace(/[ \t]+/g, " ").trim();
  if (!clean) return [];

  const chunks: string[] = [];
  let start = 0;

  while (start < clean.length) {
    let end = Math.min(start + chunkSize, clean.length);

    if (end < clean.length) {
      const window = clean.slice(start, end);
      const lastParagraph = window.lastIndexOf("\n\n");
      const lastSentence = window.lastIndexOf(". ");
      const breakAt = Math.max(lastParagraph, lastSentence);
      if (breakAt > chunkSize * 0.4) {
        end = start + breakAt + 1;
      }
    }

    const piece = clean.slice(start, end).trim();
    if (piece) chunks.push(piece);

    if (end >= clean.length) break;
    start = end - overlap;
  }

  return chunks;
}
