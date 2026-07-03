import fs from "fs/promises";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_FILE = path.join(DATA_DIR, "store.json");

export interface DocMeta {
  id: string;
  filename: string;
  uploadedAt: string;
  chunkCount: number;
  charCount: number;
}

export interface Chunk {
  id: string;
  docId: string;
  docName: string;
  index: number;
  text: string;
  embedding: number[];
}

interface StoreShape {
  documents: DocMeta[];
  chunks: Chunk[];
}

// Module-level cache so repeated requests in the same dev server process
// don't re-read the file. Persisted to disk so it survives restarts.
let cache: StoreShape | null = null;

async function load(): Promise<StoreShape> {
  if (cache) return cache;
  try {
    const raw = await fs.readFile(STORE_FILE, "utf-8");
    cache = JSON.parse(raw) as StoreShape;
  } catch {
    cache = { documents: [], chunks: [] };
  }
  return cache;
}

async function persist() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(STORE_FILE, JSON.stringify(cache), "utf-8");
}

export async function addDocument(doc: DocMeta, chunks: Chunk[]) {
  const store = await load();
  store.documents.push(doc);
  store.chunks.push(...chunks);
  await persist();
}

export async function listDocuments(): Promise<DocMeta[]> {
  const store = await load();
  return store.documents;
}

export async function deleteDocument(id: string) {
  const store = await load();
  store.documents = store.documents.filter((d) => d.id !== id);
  store.chunks = store.chunks.filter((c) => c.docId !== id);
  await persist();
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export async function search(
  queryEmbedding: number[],
  topK = 4
): Promise<(Chunk & { score: number })[]> {
  const store = await load();
  return store.chunks
    .map((c) => ({ ...c, score: cosineSimilarity(queryEmbedding, c.embedding) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

export async function hasDocuments(): Promise<boolean> {
  const store = await load();
  return store.documents.length > 0;
}
