import { Message, Summary } from "./types";

export class MediumTermMemory {
  private summary = "";
  private messageCountSinceUpdate = 0;
  private readonly maxWords = 200;
  private readonly updateEvery = 20;
  private updating = false;

  maybeUpdate(messages: Message[], force = false): void {
    this.messageCountSinceUpdate += 1;
    if (force || this.messageCountSinceUpdate >= this.updateEvery) {
      this.messageCountSinceUpdate = 0;
      setTimeout(() => this.rebuild(messages), 0);
    }
  }

  private rebuild(messages: Message[]): void {
    if (this.updating) return;
    this.updating = true;
    try {
      const recent = messages.slice(-30).map((m) => m.content).join(" | ");
      const combined = (this.summary ? this.summary + " | " : "") + recent;
      const words = combined.split(/\s+/).filter(Boolean);
      this.summary = words.slice(-this.maxWords).join(" ");
    } finally {
      this.updating = false;
    }
  }

  getSummary(): string {
    return this.summary;
  }

  getWordCount(): number {
    return this.summary ? this.summary.split(/\s+/).filter(Boolean).length : 0;
  }

  toSummaryRecord(messageCount: number): Omit<Summary, "id"> {
    return {
      content: this.summary,
      messageCount,
      createdAt: new Date().toISOString(),
    };
  }

  load(summary: string): void {
    this.summary = summary;
  }
}