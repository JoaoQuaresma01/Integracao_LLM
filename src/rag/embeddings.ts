import { GoogleGenerativeAI } from "@google/generative-ai";
import { env } from "../config/env.js";

let client: GoogleGenerativeAI | null = null;

function getClient(): GoogleGenerativeAI {
  if (!client) client = new GoogleGenerativeAI(env.geminiApiKey());
  return client;
}

export async function embedText(text: string): Promise<number[]> {
  const model = getClient().getGenerativeModel({ model: env.geminiEmbeddingModel });
  const res = await model.embedContent(text);
  return res.embedding.values;
}
