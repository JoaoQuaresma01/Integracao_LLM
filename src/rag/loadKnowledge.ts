import fs from "node:fs/promises";
import path from "node:path";
import { env } from "../config/env.js";
import { chunkText } from "./chunkText.js";
import type { VectorStore } from "./vectorStore.js";

export async function loadKnowledgeIntoStore(store: VectorStore): Promise<number> {
  const dir = path.resolve(process.cwd(), env.knowledgeDir);
  let count = 0;
  try {
    const names = await fs.readdir(dir);
    for (const name of names) {
      if (!name.endsWith(".txt")) continue;
      const full = path.join(dir, name);
      const raw = await fs.readFile(full, "utf8");
      const parts = chunkText(raw);
      for (const p of parts) {
        await store.addText(`[fonte:${name}] ${p}`);
        count++;
      }
    }
  } catch {
    // diretório ausente: RAG fica vazio até POST /api/rag/ingest
  }
  return count;
}
