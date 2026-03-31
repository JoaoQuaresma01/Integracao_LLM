import { cosineSimilarity } from "./cosine.js";
import { embedText } from "./embeddings.js";

export type VectorChunk = {
  id: string;
  text: string;
  vector: number[];
};

export class VectorStore {
  private chunks: VectorChunk[] = [];
  private nextId = 1;

  async addText(text: string): Promise<void> {
    const trimmed = text.trim();
    if (!trimmed) return;
    const vector = await embedText(trimmed);
    this.chunks.push({
      id: `c${this.nextId++}`,
      text: trimmed,
      vector,
    });
  }

  async addMany(texts: string[]): Promise<void> {
    for (const t of texts) await this.addText(t);
  }

  size(): number {
    return this.chunks.length;
  }

  async search(query: string, topK: number): Promise<{ text: string; score: number }[]> {
    if (this.chunks.length === 0) return [];
    const qv = await embedText(query);
    const scored = this.chunks.map((c) => ({
      text: c.text,
      score: cosineSimilarity(qv, c.vector),
    }));
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, topK);
  }
}
