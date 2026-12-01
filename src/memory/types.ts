/** Kiểu dữ liệu chung cho module trí nhớ */

export type Emotion =
  | "happy"
  | "sad"
  | "angry"
  | "shy"
  | "surprised"
  | "sleepy"
  | "excited"
  | "worried"
  | "neutral";

export interface Message {
  id?: number;
  role: "user" | "assistant" | "system";
  content: string;
  emotion?: Emotion;
  intensity?: number;
  action?: string;
  thought?: string;
  createdAt: string;
}

export interface Fact {
  id: number;
  text: string;
  importance: number; // 1-5
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
  embedding?: Float32Array;
}

export interface Summary {
  id: number;
  content: string;
  messageCount: number;
  createdAt: string;
}

export interface CharacterResponse {
  speech: string;
  action?: string;
  emotion: Emotion;
  emotion_intensity: number;
  inner_thought?: string;
  memory_note?: string;
}

export interface MemoryContext {
  shortTerm: Message[];
  mediumSummary: string;
  longTermFacts: Array<{ text: string; importance: number; pinned: boolean; score: number }>;
  hasRelevantMemory: boolean;
  latencyMs: number;
}

export interface MemoryStats {
  avgLatencyMs: number;
  maxLatencyMs: number;
  numTurns: number;
  numFacts: number;
  shortTermSize: number;
  mediumSummaryWords: number;
}