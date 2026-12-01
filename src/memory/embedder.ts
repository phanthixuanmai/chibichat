/**
 * Embedder chạy qua Ollama (CPU).
 * Model mặc định: nomic-embed-text
 */

export class Embedder {
  private baseUrl: string;
  private model: string;
  private dim = 768;

  constructor(baseUrl = "http://localhost:11434", model = "nomic-embed-text") {
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.model = model;
  }

  async embed(text: string): Promise<Float32Array> {
    const clean = text.trim();
    if (!clean) return new Float32Array(this.dim);

    try {
      const res = await fetch(`${this.baseUrl}/api/embeddings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: this.model, prompt: clean }),
      });

      if (!res.ok) {
        throw new Error(`Ollama embedding error: ${res.status} ${await res.text()}`);
      }

      const data = (await res.json()) as { embedding: number[] };
      return new Float32Array(data.embedding);
    } catch (err) {
      console.warn("[Embedder] Fallback zero vector:", err);
      return new Float32Array(this.dim);
    }
  }

  cosine(a: Float32Array, b: Float32Array): number {
    if (a.length !== b.length) return 0;
    let dot = 0;
    let na = 0;
    let nb = 0;
    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      na += a[i] * a[i];
      nb += b[i] * b[i];
    }
    const denom = Math.sqrt(na) * Math.sqrt(nb);
    return denom === 0 ? 0 : dot / denom;
  }
}