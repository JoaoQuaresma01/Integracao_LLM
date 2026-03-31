import { Router } from "express";
import type { VectorStore } from "../rag/vectorStore.js";
import { chunkText } from "../rag/chunkText.js";
import { gerarTrilhaComIa } from "../services/trilhaGenerator.js";
import type { GerarTrilhaRequest } from "../types/trilha.js";
import { optionalServiceAuth } from "../middleware/authService.js";

export function createApiRouter(store: VectorStore): Router {
  const r = Router();

  r.post("/trilha/gerar", optionalServiceAuth, async (req, res) => {
    try {
      const body = req.body as GerarTrilhaRequest;
      if (!body?.tema || typeof body.tema !== "string" || !body.tema.trim()) {
        res.status(400).json({ erro: 'Campo "tema" é obrigatório.' });
        return;
      }
      const out = await gerarTrilhaComIa(
        {
          titulo: body.titulo,
          tema: body.tema.trim(),
          nivel: body.nivel,
          contextoAdicional: body.contextoAdicional,
          numeroModulos: body.numeroModulos,
          perguntasPorModulo: body.perguntasPorModulo,
        },
        store
      );
      res.json(out);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Erro ao gerar trilha";
      res.status(500).json({ erro: msg });
    }
  });

  /** Ingere texto livre na base RAG (ex.: material do professor). */
  r.post("/rag/ingest", optionalServiceAuth, async (req, res) => {
    try {
      const texto = typeof req.body?.texto === "string" ? req.body.texto : "";
      if (!texto.trim()) {
        res.status(400).json({ erro: 'Campo "texto" é obrigatório.' });
        return;
      }
      const parts = chunkText(texto);
      await store.addMany(parts);
      res.json({ ok: true, chunksAdicionados: parts.length, totalNoStore: store.size() });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Erro no ingest";
      res.status(500).json({ erro: msg });
    }
  });

  r.get("/rag/status", (_req, res) => {
    res.json({ chunks: store.size() });
  });

  return r;
}
