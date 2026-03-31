# Integração LLM (Gemini + RAG)

Serviço HTTP separado para o **Estudemy**: gera descrição da trilha, módulos, perguntas e respostas via **Gemini**, com contexto **RAG** (embeddings + similaridade).

## Configuração

1. Copie `.env.example` para `.env` e defina `GEMINI_API_KEY` ([Google AI Studio](https://aistudio.google.com/app/apikey)).
2. Opcional: `SERVICE_API_KEY` — se definido, as rotas `POST /api/*` exigem `Authorization: Bearer <SERVICE_API_KEY>`.
3. Coloque textos `.txt` em `data/knowledge/` para alimentar o RAG na subida do serviço, ou use `POST /api/rag/ingest`.

```bash
npm install
npm run dev
```

## Endpoints

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/health` | Saúde do serviço |
| POST | `/api/trilha/gerar` | Gera trilha (JSON) |
| POST | `/api/rag/ingest` | Ingere texto na base RAG |
| GET | `/api/rag/status` | Quantidade de chunks |

### `POST /api/trilha/gerar`

Corpo (JSON):

```json
{
  "tema": "Introdução ao TypeScript",
  "titulo": "TS para iniciantes",
  "nivel": "iniciante",
  "contextoAdicional": "Público: ensino médio técnico.",
  "numeroModulos": 3,
  "perguntasPorModulo": 4
}
```

Resposta: `descricaoTrilha`, `modulos[]` com `titulo`, `descricao`, `perguntas[]` (`enunciado`, `alternativas`, `indiceRespostaCorreta`), e `rag` com trechos usados.

## Integração no Back-End-TS (Estudemy)

No repositório **Back-End-TS** já existe `POST /api/trilhas/gerar-com-ia`. Configure:

- `TRILHA_IA_API_URL=http://localhost:3780` (base; o backend acrescenta `/api/trilha/gerar`), ou a URL completa `http://localhost:3780/api/trilha/gerar`.
- Opcional: `TRILHA_IA_API_KEY` igual a `SERVICE_API_KEY` deste serviço, se você proteger o microsserviço.

O backend envia o corpo esperado por `POST /api/trilha/gerar` e converte a resposta para o formato `{ trilha, secoes }` do front.
