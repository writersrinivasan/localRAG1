import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { extractText } from "@/lib/extract";
import { chunkText } from "@/lib/chunk";
import { embed } from "@/lib/ollama";
import { addDocument, listDocuments, deleteDocument, type Chunk, type DocMeta } from "@/lib/store";

export async function GET() {
  const documents = await listDocuments();
  return NextResponse.json({ documents });
}

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const file = form.get("file") as File | null;
  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  let text: string;
  try {
    text = await extractText(file.name, buffer);
  } catch (e) {
    console.error(`Failed to parse "${file.name}":`, e);
    return NextResponse.json(
      {
        error: `Could not parse "${file.name}": ${
          e instanceof Error ? e.message : "unknown error"
        }`,
      },
      { status: 400 }
    );
  }

  if (!text.trim()) {
    return NextResponse.json({ error: "No extractable text found in file" }, { status: 400 });
  }

  const pieces = chunkText(text);
  const docId = randomUUID();
  const chunks: Chunk[] = [];

  try {
    for (let i = 0; i < pieces.length; i++) {
      const embedding = await embed(pieces[i]);
      chunks.push({
        id: randomUUID(),
        docId,
        docName: file.name,
        index: i,
        text: pieces[i],
        embedding,
      });
    }
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Embedding failed" },
      { status: 502 }
    );
  }

  const doc: DocMeta = {
    id: docId,
    filename: file.name,
    uploadedAt: new Date().toISOString(),
    chunkCount: chunks.length,
    charCount: text.length,
  };

  await addDocument(doc, chunks);
  return NextResponse.json({ document: doc });
}

export async function DELETE(req: NextRequest) {
  const { id } = await req.json();
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  await deleteDocument(id);
  return NextResponse.json({ ok: true });
}
