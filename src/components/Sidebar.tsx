"use client";

import { useEffect, useRef, useState } from "react";
import { deleteDocument, fetchDocuments, fetchModels, uploadDocument } from "@/lib/api";
import type { DocMeta } from "@/lib/store";

interface SidebarProps {
  model: string;
  onModelChange: (model: string) => void;
  useRag: boolean;
  onUseRagChange: (value: boolean) => void;
  topK: number;
  onTopKChange: (value: number) => void;
  onDocumentsChange: (docs: DocMeta[]) => void;
}

export default function Sidebar({
  model,
  onModelChange,
  useRag,
  onUseRagChange,
  topK,
  onTopKChange,
  onDocumentsChange,
}: SidebarProps) {
  const [documents, setDocuments] = useState<DocMeta[]>([]);
  const [models, setModels] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const refreshDocuments = async () => {
    const docs = await fetchDocuments();
    setDocuments(docs);
    onDocumentsChange(docs);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time fetch on mount
    refreshDocuments();
    fetchModels().then((m) => {
      setModels(m);
      if (m.length && !m.includes(model)) onModelChange(m[0]);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFiles = async (files: FileList | null) => {
    if (!files || !files.length) return;
    setError(null);
    setUploading(true);
    for (const file of Array.from(files)) {
      const result = await uploadDocument(file);
      if (result.error) setError(result.error);
    }
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
    await refreshDocuments();
  };

  const handleDelete = async (id: string) => {
    await deleteDocument(id);
    await refreshDocuments();
  };

  return (
    <aside className="w-80 shrink-0 border-r border-neutral-200 bg-white flex flex-col overflow-y-auto">
      <div className="p-4 border-b border-neutral-200">
        <h2 className="text-sm font-semibold mb-2">1. Add documents</h2>
        <label
          className={`flex flex-col items-center justify-center gap-1 border-2 border-dashed rounded-lg py-6 px-3 text-center cursor-pointer transition-colors ${
            uploading ? "border-neutral-300 bg-neutral-50" : "border-neutral-300 hover:border-neutral-400"
          }`}
        >
          <span className="text-sm text-neutral-600">
            {uploading ? "Reading, chunking, embedding…" : "Click to upload .txt, .md or .pdf"}
          </span>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md,.pdf"
            multiple
            className="hidden"
            disabled={uploading}
            onChange={(e) => handleFiles(e.target.files)}
          />
        </label>
        {error && <p className="mt-2 text-xs text-red-600">{error}</p>}

        <ul className="mt-3 space-y-1.5">
          {documents.map((doc) => (
            <li
              key={doc.id}
              className="flex items-center justify-between gap-2 text-xs bg-neutral-50 rounded-md px-2 py-1.5"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-neutral-800">{doc.filename}</p>
                <p className="text-neutral-500">{doc.chunkCount} chunks</p>
              </div>
              <button
                onClick={() => handleDelete(doc.id)}
                className="text-neutral-400 hover:text-red-600 shrink-0"
                title="Remove document"
              >
                ✕
              </button>
            </li>
          ))}
          {documents.length === 0 && (
            <li className="text-xs text-neutral-400">No documents yet.</li>
          )}
        </ul>
      </div>

      <div className="p-4 border-b border-neutral-200">
        <h2 className="text-sm font-semibold mb-2">2. Retrieval</h2>
        <label className="flex items-center justify-between text-sm mb-3">
          <span>Use RAG (retrieve from docs)</span>
          <input
            type="checkbox"
            checked={useRag}
            onChange={(e) => onUseRagChange(e.target.checked)}
            disabled={documents.length === 0}
          />
        </label>
        <label className="block text-sm mb-1">
          Top-K chunks: <span className="font-mono">{topK}</span>
        </label>
        <input
          type="range"
          min={1}
          max={8}
          value={topK}
          onChange={(e) => onTopKChange(Number(e.target.value))}
          className="w-full"
        />
      </div>

      <div className="p-4">
        <h2 className="text-sm font-semibold mb-2">3. Local model</h2>
        <select
          value={model}
          onChange={(e) => onModelChange(e.target.value)}
          className="w-full text-sm border border-neutral-300 rounded-md px-2 py-1.5 bg-white"
        >
          {models.length === 0 && <option value={model}>{model}</option>}
          {models.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
        <p className="mt-2 text-xs text-neutral-500">
          Embeddings use <span className="font-mono">nomic-embed-text</span>. Everything runs locally via
          Ollama — no data leaves your Mac.
        </p>
      </div>
    </aside>
  );
}
