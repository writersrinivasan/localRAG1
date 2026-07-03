"use client";

import { useRef, useState } from "react";
import { streamChat } from "@/lib/api";
import type { ChatUIMessage, PipelineStage } from "@/lib/types";
import PipelineIndicator from "@/components/PipelineIndicator";
import RetrievedChunks from "@/components/RetrievedChunks";

interface ChatPanelProps {
  model: string;
  useRag: boolean;
  topK: number;
  hasDocuments: boolean;
}

export default function ChatPanel({ model, useRag, topK, hasDocuments }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatUIMessage[]>([]);
  const [input, setInput] = useState("");
  const [stage, setStage] = useState<PipelineStage>("idle");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () =>
    requestAnimationFrame(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }));

  const send = async () => {
    const text = input.trim();
    if (!text || sending) return;

    const history = messages.map((m) => ({ role: m.role, content: m.content }));
    const userMsg: ChatUIMessage = { role: "user", content: text };
    const assistantMsg: ChatUIMessage = { role: "assistant", content: "", retrieved: [], usedRag: useRag };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setInput("");
    setSending(true);
    scrollToBottom();

    try {
      for await (const event of streamChat({ message: text, history, model, useRag, topK })) {
        if (event.type === "status") {
          setStage(event.stage);
        } else if (event.type === "retrieval") {
          setMessages((prev) => {
            const next = [...prev];
            next[next.length - 1] = { ...next[next.length - 1], retrieved: event.chunks };
            return next;
          });
        } else if (event.type === "token") {
          setMessages((prev) => {
            const next = [...prev];
            const last = next[next.length - 1];
            next[next.length - 1] = { ...last, content: last.content + event.content };
            return next;
          });
          scrollToBottom();
        } else if (event.type === "error") {
          setMessages((prev) => {
            const next = [...prev];
            next[next.length - 1] = { ...next[next.length - 1], content: `⚠️ ${event.message}` };
            return next;
          });
        }
      }
    } catch (e) {
      setMessages((prev) => {
        const next = [...prev];
        next[next.length - 1] = {
          ...next[next.length - 1],
          content: `⚠️ ${e instanceof Error ? e.message : "Request failed"}`,
        };
        return next;
      });
    } finally {
      setStage("idle");
      setSending(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <PipelineIndicator stage={stage} />

      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-sm text-neutral-400 max-w-md mx-auto text-center mt-16">
            {hasDocuments
              ? useRag
                ? "Ask a question about your uploaded documents. Retrieval will pull the most relevant chunks before the model answers."
                : "RAG is off — this will just chat with the local model directly, no document context."
              : "Upload a document on the left, then ask a question about it to see retrieval-augmented generation in action."}
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-2xl ${m.role === "user" ? "" : "w-full"}`}>
              <div
                className={`rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap ${
                  m.role === "user"
                    ? "bg-neutral-900 text-white"
                    : "bg-white border border-neutral-200 text-neutral-800"
                }`}
              >
                {m.content || (m.role === "assistant" ? "…" : "")}
              </div>
              {m.role === "assistant" && m.usedRag && m.retrieved && (
                <RetrievedChunks chunks={m.retrieved} />
              )}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-neutral-200 p-4 bg-white">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="flex gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={useRag ? "Ask something about your documents…" : "Ask anything…"}
            disabled={sending}
            className="flex-1 border border-neutral-300 rounded-full px-4 py-2 text-sm outline-none focus:border-neutral-500 disabled:bg-neutral-50"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="rounded-full bg-neutral-900 text-white text-sm font-medium px-5 py-2 disabled:opacity-40"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
