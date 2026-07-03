const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";

export const EMBED_MODEL = "nomic-embed-text";
export const DEFAULT_CHAT_MODEL = "phi3.5";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export async function embed(text: string): Promise<number[]> {
  const res = await fetch(`${OLLAMA_URL}/api/embeddings`, {
    method: "POST",
    body: JSON.stringify({ model: EMBED_MODEL, prompt: text }),
  });
  if (!res.ok) {
    throw new Error(
      `Ollama embeddings request failed (${res.status}). Is "ollama serve" running and has "${EMBED_MODEL}" been pulled?`
    );
  }
  const data = await res.json();
  return data.embedding as number[];
}

export async function* chatStream(
  model: string,
  messages: ChatMessage[]
): AsyncGenerator<string> {
  const res = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: "POST",
    body: JSON.stringify({ model, messages, stream: true }),
  });
  if (!res.ok || !res.body) {
    throw new Error(
      `Ollama chat request failed (${res.status}). Is "ollama serve" running and has "${model}" been pulled?`
    );
  }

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
      const obj = JSON.parse(line);
      if (obj.message?.content) yield obj.message.content as string;
      if (obj.done) return;
    }
  }
}

export async function listModels(): Promise<string[]> {
  const res = await fetch(`${OLLAMA_URL}/api/tags`);
  if (!res.ok) throw new Error("Could not reach Ollama");
  const data = await res.json();
  return (data.models ?? []).map((m: { name: string }) => m.name);
}
