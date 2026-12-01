import Database from "better-sqlite3";
import { Fact } from "./types";
import { Embedder } from "./embedder";

export class LongTermMemory {
  private db: Database.Database;
  private embedder: Embedder;
  private readonly dedupThreshold = 0.88;

  constructor(db: Database.Database, embedder: Embedder) {
    this.db = db;
    this.embedder = embedder;
    this.initSchema();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS facts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        text TEXT NOT NULL,
        importance INTEGER NOT NULL DEFAULT 3 CHECK(importance BETWEEN 1 AND 5),
        pinned INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        embedding BLOB
      );
      CREATE INDEX IF NOT EXISTS idx_facts_pinned ON facts(pinned);
      CREATE INDEX IF NOT EXISTS idx_facts_importance ON facts(importance);
    `);
  }

  private toBlob(vec: Float32Array): Buffer {
    return Buffer.from(vec.buffer);
  }

  private fromBlob(blob: Buffer | null): Float32Array | undefined {
    if (!blob) return undefined;
    return new Float32Array(blob.buffer, blob.byteOffset, blob.byteLength / 4);
  }

  async addFact(text: string, importance = 3, pinned = false): Promise<number> {
    const clean = text.trim();
    if (!clean) return -1;

    const emb = await this.embedder.embed(clean);

    const existing = this.getAllFacts();
    for (const f of existing) {
      if (f.embedding && this.embedder.cosine(emb, f.embedding) >= this.dedupThreshold) {
        if (importance > f.importance) {
          this.updateFact(f.id, { importance });
        }
        return f.id;
      }
    }

    const now = new Date().toISOString();
    const stmt = this.db.prepare(`
      INSERT INTO facts (text, importance, pinned, created_at, updated_at, embedding)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(clean, importance, pinned ? 1 : 0, now, now, this.toBlob(emb));
    return Number(result.lastInsertRowid);
  }

  getAllFacts(): Fact[] {
    const rows = this.db.prepare(`
      SELECT id, text, importance, pinned, created_at, updated_at, embedding
      FROM facts ORDER BY pinned DESC, importance DESC, id DESC
    `).all() as any[];

    return rows.map((r) => ({
      id: r.id,
      text: r.text,
      importance: r.importance,
      pinned: Boolean(r.pinned),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      embedding: this.fromBlob(r.embedding),
    }));
  }

  async search(query: string, topK = 5): Promise<Array<{ fact: Fact; score: number }>> {
    const qEmb = await this.embedder.embed(query);
    const facts = this.getAllFacts();
    const qLower = query.toLowerCase();

    const scored = facts
      .filter((f) => f.embedding)
      .map((f) => {
        let score = this.embedder.cosine(qEmb, f.embedding!);

        const contentLower = f.text.toLowerCase();
        const keywords = ["tên", "thích", "sở thích", "tuổi", "nghề", "sống", "không thích", "mèo", "nhạc", "sách", "bạn"];
        for (const kw of keywords) {
          if (qLower.includes(kw) && contentLower.includes(kw)) {
            score += 0.22;
            break;
          }
        }

        if (f.pinned) score += 0.15;
        score += (f.importance - 3) * 0.04;

        return { fact: f, score };
      });

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, topK);
  }

  updateFact(
    id: number,
    patch: { text?: string; importance?: number; pinned?: boolean }
  ): boolean {
    const sets: string[] = [];
    const params: any[] = [];

    if (patch.text !== undefined) {
      sets.push("text = ?");
      params.push(patch.text);
    }
    if (patch.importance !== undefined) {
      sets.push("importance = ?");
      params.push(patch.importance);
    }
    if (patch.pinned !== undefined) {
      sets.push("pinned = ?");
      params.push(patch.pinned ? 1 : 0);
    }
    if (sets.length === 0) return false;

    sets.push("updated_at = ?");
    params.push(new Date().toISOString());
    params.push(id);

    const result = this.db.prepare(
      `UPDATE facts SET ${sets.join(", ")} WHERE id = ?`
    ).run(...params);
    return result.changes > 0;
  }

  async updateEmbedding(id: number, text: string): Promise<void> {
    const emb = await this.embedder.embed(text);
    this.db.prepare(`UPDATE facts SET embedding = ?, updated_at = ? WHERE id = ?`).run(
      this.toBlob(emb),
      new Date().toISOString(),
      id
    );
  }

  deleteFact(id: number): boolean {
    const result = this.db.prepare(`DELETE FROM facts WHERE id = ?`).run(id);
    return result.changes > 0;
  }

  pinFact(id: number, pinned = true): boolean {
    return this.updateFact(id, { pinned });
  }

  exportJson(): string {
    const facts = this.getAllFacts().map(({ embedding, ...rest }) => rest);
    return JSON.stringify(
      { version: 1, exportedAt: new Date().toISOString(), facts },
      null,
      2
    );
  }

  async importJson(jsonStr: string): Promise<number> {
    const data = JSON.parse(jsonStr);
    let count = 0;
    for (const f of data.facts || []) {
      await this.addFact(f.text, f.importance ?? 3, f.pinned ?? false);
      count++;
    }
    return count;
  }
}