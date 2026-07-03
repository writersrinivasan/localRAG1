"use client";

import type { PipelineStage } from "@/lib/types";

const STEPS: { key: PipelineStage; label: string }[] = [
  { key: "embedding-query", label: "Embed query" },
  { key: "searching", label: "Similarity search" },
  { key: "generating", label: "Generate answer" },
];

export default function PipelineIndicator({ stage }: { stage: PipelineStage }) {
  if (stage === "idle") return null;
  const activeIndex = STEPS.findIndex((s) => s.key === stage);

  return (
    <div className="flex items-center gap-2 text-xs text-neutral-500 px-4 py-2 border-b border-neutral-100 bg-neutral-50">
      {STEPS.map((step, i) => {
        const state = i < activeIndex ? "done" : i === activeIndex ? "active" : "pending";
        return (
          <div key={step.key} className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 ${
                state === "active"
                  ? "bg-neutral-900 text-white"
                  : state === "done"
                  ? "bg-neutral-200 text-neutral-600"
                  : "bg-neutral-100 text-neutral-400"
              }`}
            >
              {state === "active" && (
                <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
              )}
              {step.label}
            </span>
            {i < STEPS.length - 1 && <span className="text-neutral-300">→</span>}
          </div>
        );
      })}
    </div>
  );
}
