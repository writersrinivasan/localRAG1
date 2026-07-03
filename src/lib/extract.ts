// pdfjs-dist (used by pdf-parse) normally offloads parsing to a worker via
// a dynamic import of its own worker script. Turbopack rewrites that import
// into a bundled chunk path that doesn't exist on disk, breaking it. This
// worker module registers globalThis.pdfjsWorker as a side effect on
// import, which pdfjs-dist checks first and uses in place of the broken
// dynamic import — so a plain static import here avoids the issue.
import "pdfjs-dist/legacy/build/pdf.worker.mjs";

export async function extractText(
  filename: string,
  buffer: Buffer
): Promise<string> {
  const ext = filename.split(".").pop()?.toLowerCase();

  if (ext === "pdf") {
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      return result.text;
    } finally {
      await parser.destroy();
    }
  }

  // .txt, .md, and anything else readable as plain text
  return buffer.toString("utf-8");
}
