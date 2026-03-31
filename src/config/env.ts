import "dotenv/config";

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v?.trim()) throw new Error(`Variável de ambiente obrigatória ausente: ${name}`);
  return v.trim();
}

export const env = {
  port: Number(process.env.PORT ?? 3780),
  geminiApiKey: () => requireEnv("GEMINI_API_KEY"),
  geminiModel: process.env.GEMINI_MODEL ?? "gemini-2.0-flash",
  geminiEmbeddingModel: process.env.GEMINI_EMBEDDING_MODEL ?? "text-embedding-004",
  ragTopK: Math.min(12, Math.max(1, Number(process.env.RAG_TOP_K ?? 5))),
  knowledgeDir: process.env.KNOWLEDGE_DIR ?? "data/knowledge",
  serviceApiKey: process.env.SERVICE_API_KEY?.trim() ?? "",
};
