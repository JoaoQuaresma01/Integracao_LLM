import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import { loadKnowledgeIntoStore } from "./rag/loadKnowledge.js";
import { VectorStore } from "./rag/vectorStore.js";
import { createApiRouter } from "./routes/api.js";

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

const store = new VectorStore();

app.get("/health", (_req, res) => {
  res.json({ ok: true, ragChunks: store.size() });
});

app.use("/api", createApiRouter(store));

async function main(): Promise<void> {
  env.geminiApiKey();
  const n = await loadKnowledgeIntoStore(store);
  console.log(`RAG: ${store.size()} chunks (${n} carregados de data/knowledge).`);
  app.listen(env.port, () => {
    console.log(`Integração LLM ouvindo em http://localhost:${env.port}`);
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
