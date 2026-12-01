import Database from "better-sqlite3";
import { Embedder } from "./embedder";
import { ShortTermMemory } from "./short-term";
import { MediumTermMemory } from "./medium-term";
import { LongTermMemory } from "./long-term";
import { extractFactsFromNote } from "./fact-extractor";
import {
  Message,
  CharacterResponse,
  MemoryContext,
  MemoryStats,
  Fact,
} from "./types";

export class MemoryService {
  private short: ShortTermMemory;
  private medium: MediumTermMemory;
  private long: LongTermMemory;
  private embedder: Embedder;
  private latencyLog: number[] = [];
  private db: Database.Database;

  constructor(dbPath: string, ollamaBaseUrl = "http://localhost:11434") {
    this.db = new Database(dbPath);
    this.db.pragma("journal_mode = WAL");
    this.embedder = new Embedder(ollamaBaseUrl, "nomic-embed-text");
    this.short = new ShortTermMemory(8);
    this.medium = new MediumTermMemory();
    this.long = new LongTermMemory(this.db, this.embedder);
  }

  /** Đóng DB (cần gọi trước khi xóa file) */
  close(): void {
    try {
      this.db.close();
    } catch {
      // ignore
    }
  }

  async afterTurn(userMsg: string, response: CharacterResponse): Promise<number> {
    const t0 = performance.now();

    this.short.add({
      role: "user",
      content: userMsg,
      createdAt: new Date().toISOString(),
    });
    this.short.add({
      role: "assistant",
      content: response.speech,
      emotion: response.emotion,
      intensity: response.emotion_intensity,
      action: response.action,
      thought: response.inner_thought,
      createdAt: new Date().toISOString(),
    });

    if (response.memory_note) {
      const facts = extractFactsFromNote(response.memory_note, response.speech);
      for (const f of facts) {
        await this.long.addFact(f.text, f.importance);
      }
    }

    this.medium.maybeUpdate(this.short.getMessages());

    const latency = performance.now() - t0;
    this.latencyLog.push(latency);
    return latency;
  }

  async getContextForPrompt(query: string, topK = 4): Promise<MemoryContext> {
    const t0 = performance.now();

    const relevant = await this.long.search(query, topK);
    const hasRelevant = relevant.length > 0 && relevant[0].score > 0.38;

    return {
      shortTerm: this.short.getMessages(),
      mediumSummary: this.medium.getSummary(),
      longTermFacts: relevant.map((r) => ({
        text: r.fact.text,
        importance: r.fact.importance,
        pinned: r.fact.pinned,
        score: Math.round(r.score * 100) / 100,
      })),
      hasRelevantMemory: hasRelevant,
      latencyMs: performance.now() - t0,
    };
  }

  /**
   * Chống bịa thông minh hơn:
   * Chỉ admit unknown khi câu hỏi hỏi về thuộc tính cụ thể
   * mà trong fact không có thông tin tương ứng.
   */
  shouldAdmitUnknown(query: string, ctx: MemoryContext): boolean {
    const q = query.toLowerCase();

    const checks: Array<{ keywords: string[]; factMustContain: string[] }> = [
      { keywords: ["tên"], factMustContain: ["tên"] },
      { keywords: ["tuổi"], factMustContain: ["tuổi"] },
      { keywords: ["màu"], factMustContain: ["màu"] },
      { keywords: ["sống", "ở đâu"], factMustContain: ["địa điểm", "sống"] },
      { keywords: ["nghề", "làm gì"], factMustContain: ["nghề", "lập trình", "sinh viên"] },
      { keywords: ["thích gì", "sở thích gì", "thích màu"], factMustContain: ["sở thích", "thích"] },
    ];

    for (const check of checks) {
      const asks = check.keywords.some((kw) => q.includes(kw));
      if (!asks) continue;

      const hasMatchingFact = ctx.longTermFacts.some((f) =>
        check.factMustContain.some((need) => f.text.toLowerCase().includes(need))
      );

      if (!hasMatchingFact) {
        return true;
      }
    }

    // Đặc biệt: hỏi màu trong khi không có fact về màu
    if ((q.includes("màu") || q.includes("thích màu")) &&
        !ctx.longTermFacts.some((f) => f.text.toLowerCase().includes("màu"))) {
      return true;
    }

    return false;
  }

  listFacts(): Fact[] {
    return this.long.getAllFacts();
  }

  async searchFacts(query: string, topK = 10) {
    return this.long.search(query, topK);
  }

  async editFact(
    id: number,
    patch: { text?: string; importance?: number; pinned?: boolean }
  ): Promise<boolean> {
    const ok = this.long.updateFact(id, patch);
    if (ok && patch.text) {
      await this.long.updateEmbedding(id, patch.text);
    }
    return ok;
  }

  deleteFact(id: number): boolean {
    return this.long.deleteFact(id);
  }

  pinFact(id: number, pinned = true): boolean {
    return this.long.pinFact(id, pinned);
  }

  exportMemory(): string {
    return this.long.exportJson();
  }

  async importMemory(jsonStr: string): Promise<number> {
    return this.long.importJson(jsonStr);
  }

  getStats(): MemoryStats {
    const lat = this.latencyLog;
    return {
      avgLatencyMs: lat.length ? Math.round((lat.reduce((a, b) => a + b, 0) / lat.length) * 10) / 10 : 0,
      maxLatencyMs: lat.length ? Math.round(Math.max(...lat) * 10) / 10 : 0,
      numTurns: lat.length,
      numFacts: this.long.getAllFacts().length,
      shortTermSize: this.short.size,
      mediumSummaryWords: this.medium.getWordCount(),
    };
  }

  endSession(): void {
    this.medium.maybeUpdate(this.short.getMessages(), true);
  }
}