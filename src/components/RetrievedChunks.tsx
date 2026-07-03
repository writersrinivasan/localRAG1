"use client";

import { useState } from "react";
import type { RetrievedChunk } from "@/lib/types";

export default function RetrievedChunks({ chunks }: { chunks: RetrievedChunk[] }) {
  const [open, setOpen] = useState(false);
  if (!chunks.length) return null;

  return (
    <div className="mt-2 border border-neutral-200 rounded-lg bg-neutral-50 text-xs">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-3 py-2 font-medium text-neutral-600"
      >
        <span>
          {open ? "▾" : "▸"} Retrieved {chunks.length} chunk{chunks.length > 1 ? "s" : ""} from your
          documents
        </span>
      </button>
      {open && (
        <div className="px-3 pb-3 space-y-2">
          {chunks.map((c, i) => (
            <div key={i} className="bg-white border border-neutral-200 rounded-md p-2">
              <div className="flex items-center justify-between mb-1 text-neutral-500">
                <span className="font-medium">
                  Source {i + 1}: {c.docName} · chunk #{c.index}
                </span>
                <span className="font-mono">score {c.score.toFixed(3)}</span>
              </div>
              <p className="text-neutral-700 whitespace-pre-wrap line-clamp-4">{c.text}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
