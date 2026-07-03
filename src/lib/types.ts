export interface RetrievedChunk {
  docName: string;
  index: number;
  score: number;
  text: string;
}

export type PipelineStage =
  | "embedding-query"
  | "searching"
  | "generating"
  | "idle";

export interface ChatUIMessage {
  role: "user" | "assistant";
  content: string;
  retrieved?: RetrievedChunk[];
  usedRag?: boolean;
}

// Newline-delimited JSON event types streamed from /api/chat
export type ChatStreamEvent =
  | { type: "status"; stage: PipelineStage }
  | { type: "retrieval"; chunks: RetrievedChunk[] }
  | { type: "token"; content: string }
  | { type: "done" }
  | { type: "error"; message: string };
