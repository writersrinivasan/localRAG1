import type { ChatMessage } from "@/lib/ollama";
import type { ChatStreamEvent } from "@/lib/types";
import type { DocMeta } from "@/lib/store";

export async function fetchDocuments(): Promise<DocMeta[]> {
  const res = await fetch("/api/documents");
  const data = await res.json();
  return data.documents ?? [];
}

export async function uploadDocument(file: File): Promise<{ document?: DocMeta; error?: string }> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch("/api/documents", { method: "POST", body: form });
  return res.json();
}

export async function deleteDocument(id: string): Promise<void> {
  await fetch("/api/documents", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id }),
  });
}

export async function fetchModels(): Promise<string[]> {
  const res = await fetch("/api/models");
  const data = await res.json();
  return data.models ?? [];
}

export async function* streamChat(params: {
  message: string;
  history: ChatMessage[];
  model: string;
  useRag: boolean;
  topK: number;
}): AsyncGenerator<ChatStreamEvent> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });

  if (!res.body) throw new Error("No response stream from server");

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.trim()) continue;
      yield JSON.parse(line) as ChatStreamEvent;
    }
  }
}
