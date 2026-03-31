import type { Request, Response, NextFunction } from "express";
import { env } from "../config/env.js";

/** Se SERVICE_API_KEY estiver definido, exige header Authorization: Bearer <key>. */
export function optionalServiceAuth(req: Request, res: Response, next: NextFunction): void {
  if (!env.serviceApiKey) {
    next();
    return;
  }
  const h = req.headers.authorization;
  const token = h?.startsWith("Bearer ") ? h.slice(7).trim() : "";
  if (token !== env.serviceApiKey) {
    res.status(401).json({ erro: "Não autorizado" });
    return;
  }
  next();
}
