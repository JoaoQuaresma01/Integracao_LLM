export function chunkText(text: string, size = 700, overlap = 80): string[] {
  const t = text.replace(/\r\n/g, "\n").trim();
  if (!t) return [];
  const chunks: string[] = [];
  for (let i = 0; i < t.length; i += size - overlap) {
    const piece = t.slice(i, i + size).trim();
    if (piece.length > 40) chunks.push(piece);
  }
  return chunks.length ? chunks : [t];
}
