import { describe, expect, it } from "vitest";
import { chunkDocument, closestChunk, retrieveChunks, validatedCitation } from "@/lib/document-grounding";

const law = chunkDocument([
  "Art. 116. São deveres do servidor: I - exercer com zelo e dedicação as atribuições do cargo;",
  "Art. 117. Ao servidor é proibido ausentar-se do serviço durante o expediente, sem prévia autorização do chefe imediato;",
  "Art. 118. Ressalvados os casos previstos na Constituição, é vedada a acumulação remunerada de cargos públicos.",
  "Art. 127. São penalidades disciplinares: advertência, suspensão e demissão.",
].join("\n"));

describe("Law citation is tolerant of PDF text but never of invented content", () => {
  it("accepts quotes broken by end-of-line hyphenation", () => {
    const pdf = [{ ref: "Art. 117", text: "Ao servidor é proibido ausentar-se do serviço durante o expe-\ndiente, sem prévia autorização do chefe imediato" }];
    expect(validatedCitation(pdf, 0, "ausentar-se do serviço durante o expediente, sem prévia autorização")).not.toBeNull();
  });
  it("ignores curly quotes, dashes, case and accents", () => {
    expect(validatedCitation(law, 0, "“SAO DEVERES DO SERVIDOR — I – EXERCER COM ZELO E DEDICACAO”")).not.toBeNull();
  });
  it("finds the quote even when the AI reports the wrong chunk index", () => {
    expect(validatedCitation(law, 0, "é vedada a acumulação remunerada de cargos públicos")?.index).toBe(2);
  });
  it("accepts ≥85% of words in order and rejects a rewritten rule", () => {
    expect(validatedCitation(law, 1, "Ao servidor é proibido ausentar-se do serviço durante expediente, sem prévia autorização do chefe imediato")).not.toBeNull();
    expect(validatedCitation(law, 1, "Ao servidor é permitido sair do trabalho a qualquer momento sem avisar ninguém")).toBeNull();
  });
  it("falls back to the closest article only when the answer really overlaps it", () => {
    expect(closestChunk(law, "penalidades disciplinares advertência suspensão demissão")?.approximate).toBe(true);
    expect(closestChunk(law, "fotossíntese clorofila plantas energia solar")).toBeNull();
  });
});

describe("Law retrieval by article focus", () => {
  it("keeps only the chosen article range", () => {
    const got = retrieveChunks(law, { topic: "x", focus: { mode: "articles", from: 116, to: 117 } });
    expect(got.map((c) => c.article)).toEqual([116, 117]);
  });
  it("returns nothing for articles absent from the document", () => {
    expect(retrieveChunks(law, { topic: "x", focus: { mode: "articles", from: 900, to: 910 } })).toEqual([]);
  });
  it("samples articles instead of failing when the topic matches nothing", () => {
    expect(retrieveChunks(law, { topic: "zzzz qqqq", focus: { mode: "auto" } }).length).toBeGreaterThan(0);
  });
  it("prefers articles not yet examined", () => {
    const got = retrieveChunks(law, { topic: "", focus: { mode: "whole" }, avoidArticles: [116, 117, 118], random: () => 0.4 }, 1);
    expect(got[0]?.article).toBe(127);
  });
});
