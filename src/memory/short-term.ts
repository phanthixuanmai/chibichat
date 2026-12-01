import { Message } from "./types";

export class ShortTermMemory {
  private buffer: Message[] = [];
  private maxSize: number;

  constructor(maxSize = 8) {
    this.maxSize = Math.min(Math.max(maxSize, 6), 10);
  }

  add(msg: Message): void {
    this.buffer.push(msg);
    if (this.buffer.length > this.maxSize) {
      this.buffer.shift();
    }
  }

  getMessages(): Message[] {
    return [...this.buffer];
  }

  clear(): void {
    this.buffer = [];
  }

  get size(): number {
    return this.buffer.length;
  }
}