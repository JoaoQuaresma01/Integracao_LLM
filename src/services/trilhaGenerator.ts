import { GoogleGenerativeAI } from "@google/generative-ai";
import { env } from "../config/env.js";
import type { VectorStore } from "../rag/vectorStore.js";
import type { GerarTrilhaRequest, GerarTrilhaResponse } from "../types/trilha.js";

let genAI: GoogleGenerativeAI | null = null;

function getGenAI(): GoogleGenerativeAI {
  if (!genAI) genAI = new GoogleGenerativeAI(env.geminiApiKey());
  return genAI;
}

function buildPrompt(
  body: GerarTrilhaRequest,
  ragContext: string
): string {
  const nivel = body.nivel ?? "intermediario";
  const modulos = body.numeroModulos ?? 3;
  const pp = body.perguntasPorModulo ?? 4;
  const titulo = body.titulo?.trim() || "(definir título adequado ao tema)";
  return `Você é um especialista em design instrucional para a plataforma Estudemy.

Tarefa: sugerir conteúdo para uma TRILHA DE APRENDIZAGEM.

Dados:
- Título sugerido ou provisório: ${titulo}
- Tema central: ${body.tema}
- Nível: ${nivel}
- Quantidade de módulos: ${modulos}
- Perguntas de múltipla escolha por módulo: ${pp}
${body.contextoAdicional ? `- Contexto adicional do professor/sistema:\n${body.contextoAdicional}` : ""}

Contexto recuperado da base de conhecimento (RAG) — use para alinhar termos e profundidade; se vazio, use seu conhecimento geral de forma coerente com o nível:
"""
${ragContext || "(nenhum trecho recuperado — base vazia ou tema muito específico)"}
"""

Regras:
1. Responda APENAS um JSON válido, sem markdown, sem texto fora do JSON.
2. Cada módulo deve ter título, descrição pedagógica clara, e exatamente ${pp} perguntas.
3. Cada pergunta: exatamente 4 alternativas, uma correta; indiceRespostaCorreta é 0..3.
4. Linguagem em português do Brasil, adequada ao nível ${nivel}.

Formato exato do JSON:
{
  "descricaoTrilha": "string — visão geral da trilha (2–5 frases)",
  "modulos": [
    {
      "titulo": "string",
      "descricao": "string",
      "perguntas": [
        {
          "enunciado": "string",
          "alternativas": ["a","b","c","d"],
          "indiceRespostaCorreta": 0
        }
      ]
    }
  ]
}`;
}

function parseJsonStrict(raw: string): unknown {
  const t = raw.trim();
  const fence = /^```(?:json)?\s*([\s\S]*?)```$/m.exec(t);
  const inner = fence ? fence[1].trim() : t;
  return JSON.parse(inner);
}

function normalizeResponse(
  parsed: unknown,
  expectedModulos: number,
  expectedPp: number
): GerarTrilhaResponse["modulos"] {
  if (!parsed || typeof parsed !== "object") throw new Error("Resposta inválida");
  const o = parsed as Record<string, unknown>;
  const mods = o.modulos;
  if (!Array.isArray(mods)) throw new Error("Campo modulos ausente");
  const out: GerarTrilhaResponse["modulos"] = [];
  for (let mi = 0; mi < Math.min(mods.length, expectedModulos); mi++) {
    const m = mods[mi] as Record<string, unknown>;
    const perguntasRaw = Array.isArray(m.perguntas) ? m.perguntas : [];
    const perguntas: GerarTrilhaResponse["modulos"][0]["perguntas"] = [];
    for (let pi = 0; pi < Math.min(perguntasRaw.length, expectedPp); pi++) {
      const p = perguntasRaw[pi] as Record<string, unknown>;
      const alts = Array.isArray(p.alternativas) ? p.alternativas.map(String) : [];
      while (alts.length < 4) alts.push("");
      const idx = Number(p.indiceRespostaCorreta);
      perguntas.push({
        enunciado: String(p.enunciado ?? ""),
        alternativas: alts.slice(0, 4),
        indiceRespostaCorreta: Number.isFinite(idx) ? Math.min(3, Math.max(0, Math.floor(idx))) : 0,
      });
    }
    out.push({
      titulo: String(m.titulo ?? `Módulo ${mi + 1}`),
      descricao: String(m.descricao ?? ""),
      perguntas,
    });
  }
  return out;
}

export async function gerarTrilhaComIa(
  body: GerarTrilhaRequest,
  store: VectorStore
): Promise<GerarTrilhaResponse> {
  const query = [body.tema, body.titulo, body.contextoAdicional].filter(Boolean).join(" \n ");
  const top = await store.search(query, env.ragTopK);
  const ragContext = top.map((t) => t.text).join("\n---\n");

  const model = getGenAI().getGenerativeModel({
    model: env.geminiModel,
    generationConfig: {
      temperature: 0.65,
      responseMimeType: "application/json",
    },
  });

  const expectedModulos = body.numeroModulos ?? 3;
  const expectedPp = body.perguntasPorModulo ?? 4;

  const result = await model.generateContent(buildPrompt(body, ragContext));
  const raw = result.response.text();
  if (!raw) throw new Error("Resposta vazia do modelo");

  let parsed: unknown;
  try {
    parsed = parseJsonStrict(raw);
  } catch {
    throw new Error("JSON inválido retornado pelo modelo");
  }

  const root = parsed as Record<string, unknown>;
  const descricaoTrilha = String(root.descricaoTrilha ?? "");
  const modulos = normalizeResponse(parsed, expectedModulos, expectedPp);

  return {
    descricaoTrilha,
    modulos,
    rag: {
      chunksUsados: top.length,
      trechos: top.map((t) => ({ texto: t.text, score: t.score })),
    },
  };
}
