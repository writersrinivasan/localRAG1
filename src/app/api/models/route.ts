import { NextResponse } from "next/server";
import { listModels } from "@/lib/ollama";

export async function GET() {
  try {
    const models = await listModels();
    // Embedding-only models can't be used for chat generation.
    const chatModels = models.filter((m) => !m.toLowerCase().includes("embed"));
    return NextResponse.json({ models: chatModels });
  } catch {
    return NextResponse.json(
      { models: [], error: "Could not reach Ollama at localhost:11434. Is it running?" },
      { status: 200 }
    );
  }
}
