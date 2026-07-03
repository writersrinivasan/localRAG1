"use client";

import { useState } from "react";
import Sidebar from "@/components/Sidebar";
import ChatPanel from "@/components/ChatPanel";
import { DEFAULT_CHAT_MODEL } from "@/lib/ollama";
import type { DocMeta } from "@/lib/store";

export default function Home() {
  const [model, setModel] = useState(DEFAULT_CHAT_MODEL);
  const [useRag, setUseRag] = useState(true);
  const [topK, setTopK] = useState(4);
  const [documents, setDocuments] = useState<DocMeta[]>([]);

  return (
    <div className="flex flex-1 min-h-0">
      <Sidebar
        model={model}
        onModelChange={setModel}
        useRag={useRag}
        onUseRagChange={setUseRag}
        topK={topK}
        onTopKChange={setTopK}
        onDocumentsChange={setDocuments}
      />
      <ChatPanel
        model={model}
        useRag={useRag && documents.length > 0}
        topK={topK}
        hasDocuments={documents.length > 0}
      />
    </div>
  );
}
