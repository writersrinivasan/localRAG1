import { NextRequest } from "next/server";
import { chatStream, embed, type ChatMessage, DEFAULT_CHAT_MODEL } from "@/lib/ollama";
import { search } from "@/lib/store";
import type { ChatStreamEvent, RetrievedChunk } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const { message, history, model, useRag, topK } = (await req.json()) as {
    message: string;
    history?: ChatMessage[];
    model?: string;
    useRag?: boolean;
    topK?: number;
  };

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: ChatStreamEvent) => {
        controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      };

      try {
        let contextBlock = "";

        if (useRag) {
          send({ type: "status", stage: "embedding-query" });
          const queryEmbedding = await embed(message);

          send({ type: "status", stage: "searching" });
          const results = await search(queryEmbedding, topK ?? 4);

          const retrieved: RetrievedChunk[] = results.map((r) => ({
            docName: r.docName,
            index: r.index,
            score: r.score,
            text: r.text,
          }));
          send({ type: "retrieval", chunks: retrieved });

          contextBlock = results
            .map((r, i) => `[Source ${i + 1}: ${r.docName}, chunk #${r.index}]\n${r.text}`)
            .join("\n\n---\n\n");
        } else {
          send({ type: "retrieval", chunks: [] });
        }

        const systemPrompt = useRag
          ? `You are a helpful assistant. Answer the user's question using ONLY the context excerpts below, retrieved from their uploaded documents. If the answer isn't contained in the context, say you don't know based on the provided documents rather than guessing. Cite sources inline like [Source 1] when you use them.\n\nContext:\n${contextBlock || "(no relevant excerpts found)"}`
          : `You are a helpful assistant.`;

        const messages: ChatMessage[] = [
          { role: "system", content: systemPrompt },
          ...(history ?? []),
          { role: "user", content: message },
        ];

        send({ type: "status", stage: "generating" });
        for await (const token of chatStream(model || DEFAULT_CHAT_MODEL, messages)) {
          send({ type: "token", content: token });
        }

        send({ type: "done" });
      } catch (e) {
        send({ type: "error", message: e instanceof Error ? e.message : "Unknown error" });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  });
}
