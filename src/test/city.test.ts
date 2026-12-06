import { describe, it, expect } from "vitest";
import { citadelStage, towerHeight, arenaTier, overdueCount, lighthouseIntensity, buildCityState, previewCity, cityGoals, competencyRoadmap, parseCityPreferences, DEFAULT_CITY_PREFERENCES } from "@/lib/city";

describe("Cidade Sapiens", () => {
  it("nível vira 5 estágios da cidadela", () => {
    expect([1, 2, 3, 5, 7, 9, 10].map(citadelStage)).toEqual([0, 0, 1, 2, 3, 4, 4]);
  });
  it("domínio define altura da torre", () => {
    expect(towerHeight(0)).toBeCloseTo(0.4);
    expect(towerHeight(100)).toBeCloseTo(3);
    expect(towerHeight(150)).toBeCloseTo(3);
  });
  it("arena por volume de questões", () => {
    expect([0, 30, 150, 500].map(arenaTier)).toEqual([0, 1, 2, 3]);
  });
  it("revisão frágil ou antiga gera névoa", () => {
    const now = new Date("2026-11-26T12:00:00Z");
    expect(overdueCount([
      { id: "a", name: "a", mastery: 80, reviewed: true, fragile: false, updatedAt: "2026-11-25T00:00:00Z" },
      { id: "b", name: "b", mastery: 40, reviewed: true, fragile: true },
      { id: "c", name: "c", mastery: 70, reviewed: true, fragile: false, updatedAt: "2026-11-10T00:00:00Z" },
      { id: "d", name: "d", mastery: 0, reviewed: false, fragile: false },
    ], now)).toBe(2);
  });
  it("farol acende com a prova próxima", () => {
    const now = new Date("2026-11-26T12:00:00Z");
    expect(lighthouseIntensity(null, now)).toBe(0);
    expect(lighthouseIntensity("2026-11-30", now)).toBe(1);
    expect(lighthouseIntensity("2026-01-01", now)).toBe(0);
    expect(lighthouseIntensity("2027-12-01", now)).toBeCloseTo(0.15);
  });
  const fixture = () => buildCityState({ level: 2, xpToNext: 123, streak: 3, questionItems: 12, avgScore: 60, examDate: "2027-03-01", now: new Date("2026-12-04T12:00:00Z"), skills: [
    { id: "law", name: "Direito", mastery: 45, reviewed: true, fragile: true, topics: ["Atos administrativos"] },
    { id: "math", name: "Matemática", mastery: 10, reviewed: false, fragile: false, topics: ["Porcentagem"] },
  ] });
  it("prévia não altera progresso real nem simula a aproximação da prova", () => {
    const s = fixture(); const before = JSON.stringify(s); const preview = previewCity(s, "horizon");
    expect(JSON.stringify(s)).toBe(before);
    expect(s.arena.items).toBe(12);
    expect(preview.citadel.stage).toBe(4);
    expect(preview.arena.items).toBe(500);
    expect(preview.towers.map((t) => t.mastery)).toEqual([100, 100]);
    expect(preview.lighthouse).toEqual(s.lighthouse);
    expect(previewCity(s, "today")).toBe(s);
  });
  it("próximos marcos mostram apenas uma etapa adiante e não rebaixam progresso", () => {
    const s = fixture(); const next = previewCity(s, "next");
    expect(next.citadel.stage).toBe(1);
    expect(next.arena.tier).toBe(1);
    expect(next.arena.items).toBe(30);
    expect(next.towers.map((t) => t.mastery)).toEqual([60, 20]);
    const maxed = { ...s, citadel: { ...s.citadel, level: 10, stage: 4 }, arena: { ...s.arena, items: 750, tier: 3 } };
    expect(previewCity(maxed, "horizon").arena.items).toBe(750);
    expect(previewCity(maxed, "horizon").citadel.level).toBe(10);
  });
  it("meta prioriza revisão frágil e liga a torre à matéria correta", () => {
    const goals = cityGoals(fixture()); const first = goals[0];
    expect(first?.skillId).toBe("law");
    expect(first?.action).toBe("review");
    expect(first?.current).toBe(45);
    expect(first?.goal).toBe(60);
    expect(goals.find((g) => g.id === "arena")?.goal).toBe(30);
  });
  it("prática abre o tópico real da matéria e não aumenta domínio sozinha", () => {
    const s = fixture(); const math = s.towers.find((t) => t.id === "math");
    if (!math) throw new Error("missing fixture");
    const goal = cityGoals({ ...s, towers: [math] })[0];
    expect(goal?.skillId).toBe("math"); expect(goal?.topic).toBe("Porcentagem"); expect(goal?.action).toBe("arena");
    expect(s.towers.find((t) => t.id === "math")?.mastery).toBe(10);
  });
  it("todas as matérias são representadas, sem truncar em 16", () => {
    const s = buildCityState({ level: 1, xpToNext: 50, streak: 0, questionItems: 0, avgScore: null, examDate: null, now: new Date("2026-12-04T12:00:00Z"), skills: Array.from({ length: 22 }, (_, n) => ({ id: `${n}`, name: `Matéria ${n}`, mastery: 0, reviewed: false, fragile: false })) });
    expect(s.towers).toHaveLength(22);
  });
  it("preferências inválidas não quebram a cidade e não carregam campos extras", () => {
    expect(parseCityPreferences("bad-json")).toEqual(DEFAULT_CITY_PREFERENCES);
    expect(parseCityPreferences('{"style":"unknown","name":"","orbit":"yes"}')).toEqual(DEFAULT_CITY_PREFERENCES);
    expect(parseCityPreferences('{"style":"coastal","greenery":"lush","name":"Minha ilha","level":10}')).toEqual({ ...DEFAULT_CITY_PREFERENCES, style: "coastal", greenery: "lush", name: "Minha ilha" });
  });
  it("roteiro inclui todas as competências e prioriza retenção pendente", () => {
    const rows = competencyRoadmap(fixture());
    expect(rows.map((r) => r.id)).toEqual(["law", "math"]);
    expect(rows[0]?.action).toBe("review");
    expect(rows[1]?.topics).toEqual(["Porcentagem"]);
  });
  it("roteiro atualiza marcos com o domínio real sem atribuir XP ou alterar estado", () => {
    const s = fixture(); const before = JSON.stringify(s);
    expect(competencyRoadmap(s)[0]?.nextMilestone).toBe(60);
    expect(competencyRoadmap(s)[0]?.milestones.map((m) => m.reached)).toEqual([true, true, false, false, false]);
    const complete = { ...s, towers: s.towers.map((t) => ({ ...t, mastery: 100, needsReview: false })) };
    expect(competencyRoadmap(complete).every((r) => r.nextMilestone === null && r.action === "review")).toBe(true);
    expect(JSON.stringify(s)).toBe(before);
    expect(competencyRoadmap({ ...s, towers: [] })).toEqual([]);
  });
});
