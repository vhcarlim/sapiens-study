export type DocumentChunk = { ref: string; text: string; article?: number };
export type LawFocus = { mode: "auto" | "articles" | "whole"; from?: number | undefined; to?: number | undefined };

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const words = (s: string) => fold(s).match(/[a-z0-9]{3,}/g) ?? [];
/** PDF-tolerant text: joins end-of-line hyphenation, unifies quotes/dashes, folds case and accents. */
export function normalizeLegal(s: string): string {
  return fold(s.replace(/(\p{L})-\s*\n\s*(\p{L})/gu, "$1$2"))
    .replace(/[“”«»„"]/g, '"').replace(/[‘’`´]/g, "'").replace(/[–—−]/g, "-")
    .replace(/[^a-z0-9§º°ª\s]/g, " ").replace(/\s+/g, " ").trim();
}

const SYNONYMS: Record<string, string[]> = {
  servidor: ["cargo", "provimento", "posse", "exercicio"], licitacao: ["contratacao", "pregao", "concorrencia", "edital"],
  improbidade: ["enriquecimento", "dano", "erario"], penalidade: ["advertencia", "suspensao", "demissao", "sancao"],
  prazo: ["dias", "prescricao", "decadencia"], competencia: ["compete", "autoridade"], direitos: ["garantias", "deveres"],
};

/** Article boundaries (paragraphs and incisos stay with their article), then bounded passages; no embedding cost. */
export function chunkDocument(text: string): DocumentChunk[] {
  const sections = text.replace(/\r/g, "").split(/\n(?=\s*(?:Art\.?\s*\d|CAP[IÍ]TULO|SE[CÇ][AÃ]O|T[IÍ]TULO))/i);
  const out: DocumentChunk[] = [];
  for (const section of sections) {
    const heading = section.trim().split("\n")[0]?.slice(0, 100) ?? "Trecho";
    const num = /^\s*Art\.?\s*(\d+)/i.exec(section)?.[1];
    for (let i = 0; i < section.length; i += 1400) {
      const passage = section.slice(i, i + 1600).trim();
      if (passage) out.push({ ref: `${heading} · trecho ${out.length + 1}`, text: passage, ...(num ? { article: Number(num) } : {}) });
    }
  }
  return out;
}

/** Picks focus chunks plus neighbouring articles (raw material for law-based distractors). */
export function retrieveChunks(chunks: DocumentChunk[], opts: string | { topic: string; focus?: LawFocus; avoidArticles?: number[]; random?: () => number }, max = 5): DocumentChunk[] {
  const o = typeof opts === "string" ? { topic: opts } : opts;
  const rnd = o.random ?? Math.random;
  const avoid = new Set(o.avoidArticles ?? []);
  const focus = o.focus ?? { mode: "auto" as const };
  let core: number[] = [];
  if (focus.mode === "articles" && focus.from) {
    const to = focus.to ?? focus.from;
    core = chunks.flatMap((c, i) => (c.article && c.article >= focus.from! && c.article <= to ? [i] : []));
    if (!core.length) return [];
  } else if (focus.mode === "auto") {
    const terms = new Set(words(o.topic).flatMap((w) => [w, ...(SYNONYMS[w] ?? [])]));
    core = chunks.map((c, i) => ({ i, score: words(`${c.ref} ${c.text}`).reduce((n, w) => n + Number(terms.has(w)), 0) }))
      .filter((x) => x.score > 0).sort((a, b) => b.score - a.score || a.i - b.i).map((x) => x.i);
  }
  const scored = core.length > 0 && focus.mode === "auto";
  if (!core.length) core = chunks.map((_, i) => i); // whole law, or nothing matched: sample instead of failing
  const fresh = core.filter((i) => !avoid.has(chunks[i]!.article ?? -1));
  const pool = fresh.length ? fresh : core;
  const ranked = scored ? pool : [...pool].sort(() => rnd() - 0.5);
  const pick = new Set<number>();
  for (const i of ranked) {
    if (pick.size >= max) break;
    pick.add(i);
    if (pick.size < max && i + 1 < chunks.length && (focus.mode !== "articles" || core.includes(i + 1))) pick.add(i + 1);
    if (pick.size >= Math.ceil(max / 2)) break;
  }
  for (const i of ranked) { if (pick.size >= max) break; pick.add(i); }
  return [...pick].sort((a, b) => a - b).slice(0, max).map((i) => chunks[i]!);
}

export type Citation = { index: number; basis: string; approximate: boolean };

function tokenRatio(quote: string[], text: string[]): number {
  if (!quote.length) return 0;
  let best = 0;
  for (let s = 0; s < text.length; s++) {
    let qi = 0, hits = 0;
    for (let t = s; t < Math.min(text.length, s + quote.length * 2) && qi < quote.length; t++) {
      if (text[t] === quote[qi]) { hits++; qi++; } else if (text[t] === quote[qi + 1]) { qi += 2; hits++; }
    }
    best = Math.max(best, hits / quote.length);
    if (best === 1) break;
  }
  return best;
}

/** Proves the quote against any sent chunk: normalized exact first, then ≥85% of words in order. */
export function validatedCitation(chunks: DocumentChunk[], index: number, quote: string): Citation | null {
  const q = normalizeLegal(quote);
  if (q.length < 30) return null;
  const order = [index, ...chunks.map((_, i) => i).filter((i) => i !== index)].filter((i) => chunks[i]);
  const shown = quote.replace(/\s+/g, " ").trim();
  for (const i of order) if (normalizeLegal(chunks[i]!.text).includes(q)) return { index: i, basis: `${chunks[i]!.ref}\n“${shown}”`, approximate: false };
  const qt = q.split(" ");
  for (const i of order) if (tokenRatio(qt, normalizeLegal(chunks[i]!.text).split(" ")) >= 0.85) return { index: i, basis: `${chunks[i]!.ref}\n“${shown}”`, approximate: false };
  return null;
}

/** Last resort: the chunk sharing most words with the correct answer, only when overlap is real. */
export function closestChunk(chunks: DocumentChunk[], text: string): Citation | null {
  const t = new Set(words(text));
  if (t.size < 4) return null;
  const best = chunks.map((c, i) => ({ i, n: new Set(words(c.text).filter((w) => t.has(w))).size })).sort((a, b) => b.n - a.n)[0];
  if (!best || best.n / t.size < 0.5) return null;
  const c = chunks[best.i]!;
  return { index: best.i, basis: `${c.ref} (fundamento aproximado)\n“${c.text.replace(/\s+/g, " ").slice(0, 280)}…”`, approximate: true };
}
