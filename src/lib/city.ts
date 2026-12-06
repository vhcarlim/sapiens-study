// Cidade Sapiens 3D — regras puras (sem React/three). O cenário só desenha este estado.
export type CityInput = {
  level: number; // 1..10
  xpToNext: number;
  streak: number;
  skills: { id: string; name: string; mastery: number; reviewed: boolean; fragile: boolean; topics?: string[]; updatedAt?: string | null }[];
  questionItems: number; // itens de atividades com material "questions"
  avgScore: number | null; // média last_score 0..100
  examDate: string | null;
  now: Date;
};

export const CITADEL_STAGES = ["Vila", "Torre", "Castelo", "Catedral", "Cidadela dourada"] as const;
export const STALE_REVIEW_DAYS = 7;

export function citadelStage(level: number) {
  return Math.min(4, Math.max(0, Math.floor((Math.max(1, level) - 1) / 2)));
}
export function towerHeight(mastery: number) {
  const m = Math.min(100, Math.max(0, mastery));
  return 0.4 + (m / 100) * 2.6;
}
export function arenaTier(items: number) {
  return items >= 500 ? 3 : items >= 150 ? 2 : items >= 30 ? 1 : 0;
}
export const ARENA_TIER_GOALS = [30, 150, 500];
export function overdueCount(skills: CityInput["skills"], now: Date) {
  return skills.filter((s) => s.reviewed && (s.fragile || (s.updatedAt != null && (now.getTime() - new Date(s.updatedAt).getTime()) / 86400000 > STALE_REVIEW_DAYS))).length;
}
/** 0 = apagado (sem data/passou), 1 = máximo (prova em ≤7 dias). */
export function lighthouseIntensity(examDate: string | null, now: Date) {
  if (!examDate) return 0;
  const days = (new Date(examDate + "T12:00:00").getTime() - now.getTime()) / 86400000;
  if (days < 0) return 0;
  if (days <= 7) return 1;
  if (days >= 180) return 0.15;
  return 0.15 + 0.85 * (1 - (days - 7) / 173);
}

export function buildCityState(i: CityInput) {
  const stage = citadelStage(i.level);
  const overdue = overdueCount(i.skills, i.now);
  const days = i.examDate ? Math.ceil((new Date(i.examDate + "T12:00:00").getTime() - i.now.getTime()) / 86400000) : null;
  const tier = arenaTier(i.questionItems);
  return {
    citadel: { stage, name: CITADEL_STAGES[stage], level: i.level, xpToNext: i.xpToNext, nextLevelForStage: stage < 4 ? (stage + 1) * 2 + 1 : null },
    towers: i.skills.map((s) => ({ id: s.id, name: s.name, mastery: Math.round(s.mastery), height: towerHeight(s.mastery), topic: s.topics?.[0] ?? "", topics: [...(s.topics ?? [])], needsReview: s.reviewed && (s.fragile || (s.updatedAt != null && (i.now.getTime() - new Date(s.updatedAt).getTime()) / 86400000 > STALE_REVIEW_DAYS)) })),
    arena: { tier, items: i.questionItems, accuracy: i.avgScore, nextGoal: ARENA_TIER_GOALS[tier] ?? null },
    garden: { overdue, reviewed: i.skills.filter((s) => s.reviewed).length, fog: overdue > 0 },
    lighthouse: { intensity: lighthouseIntensity(i.examDate, i.now), days },
    streak: i.streak,
  };
}
export type CityState = ReturnType<typeof buildCityState>;

/** Derived from real mastery only; stages are goals, not prerequisites or topic assessments. */
export function competencyRoadmap(s: CityState) {
  return [...s.towers]
    .sort((a, b) => Number(b.needsReview) - Number(a.needsReview) || a.mastery - b.mastery || a.name.localeCompare(b.name, "pt-BR"))
    .map((tower) => ({
      ...tower,
      nextMilestone: tower.mastery >= 100 ? null : (Math.floor(Math.max(0, tower.mastery) / 20) + 1) * 20,
      milestones: [20, 40, 60, 80, 100].map((goal) => ({ goal, reached: tower.mastery >= goal })),
      action: tower.needsReview || tower.mastery >= 100 ? "review" as const : "arena" as const,
    }));
}

export type CityDistrict = "geral" | "cidadela" | "materias" | "arena" | "revisoes" | "farol";
export type CityPreview = "today" | "next" | "horizon";
export type CityPreferences = { name: string; style: "classic" | "coastal" | "botanical"; greenery: "balanced" | "lush"; labels: boolean; orbit: boolean; particles: boolean };
export const DEFAULT_CITY_PREFERENCES: CityPreferences = { name: "Cidade Sapiens", style: "classic", greenery: "balanced", labels: true, orbit: false, particles: true };
export function parseCityPreferences(raw: string | null): CityPreferences {
  try {
    const p: unknown = JSON.parse(raw ?? "null");
    if (!p || typeof p !== "object") return { ...DEFAULT_CITY_PREFERENCES };
    const v = p as Record<string, unknown>;
    return {
      name: typeof v['name'] === "string" && v['name'].trim() ? v['name'].trim().slice(0, 48) : DEFAULT_CITY_PREFERENCES.name,
      style: v['style'] === "coastal" || v['style'] === "botanical" ? v['style'] : "classic",
      greenery: v['greenery'] === "lush" ? "lush" : "balanced",
      labels: typeof v['labels'] === "boolean" ? v['labels'] : true,
      orbit: v['orbit'] === true,
      particles: typeof v['particles'] === "boolean" ? v['particles'] : true,
    };
  } catch { return { ...DEFAULT_CITY_PREFERENCES }; }
}

/** Hypothetical milestones only: never changes the input or grants rewards. */
export function previewCity(s: CityState, mode: CityPreview): CityState {
  if (mode === "today") return s;
  const stage = mode === "horizon" ? 4 : Math.min(4, s.citadel.stage + 1);
  const tier = mode === "horizon" ? 3 : Math.min(3, s.arena.tier + 1);
  return {
    ...s,
    citadel: { ...s.citadel, stage, name: CITADEL_STAGES[stage], level: Math.max(s.citadel.level, stage * 2 + 1), nextLevelForStage: stage < 4 ? (stage + 1) * 2 + 1 : null },
    arena: { ...s.arena, tier, items: Math.max(s.arena.items, ARENA_TIER_GOALS[tier - 1] ?? 0), nextGoal: ARENA_TIER_GOALS[tier] ?? null },
    towers: s.towers.map((t) => { const mastery = mode === "horizon" ? 100 : Math.min(100, (Math.floor(t.mastery / 20) + 1) * 20); return { ...t, mastery, height: towerHeight(mastery), needsReview: false }; }),
    garden: { fog: false, overdue: 0, reviewed: Math.max(s.garden.reviewed, s.towers.length) },
  };
}

export type CityGoal = { id: string; district: CityDistrict; title: string; detail: string; reward: string; progress: number; current: number; goal: number; unit: string; skillId?: string; topic?: string; action: "arena" | "review" | "skills" | "plan" };
export function cityGoals(s: CityState): CityGoal[] {
  const goals: CityGoal[] = [];
  const weak = [...s.towers].filter((t) => t.mastery < 100).sort((a, b) => Number(b.needsReview) - Number(a.needsReview) || a.mastery - b.mastery)[0];
  if (weak) {
    const goal = Math.min(100, (Math.floor(weak.mastery / 20) + 1) * 20);
    goals.push({ id: `tower-${weak.id}`, district: "materias", title: weak.name, detail: weak.needsReview ? "Retome esta matéria com uma revisão ativa." : weak.topic ? `Pratique ${weak.topic} e depois revise o conteúdo.` : "Estude esta matéria e faça uma revisão ativa para medir o domínio.", reward: `Erguer a torre até ${goal}% de domínio`, progress: weak.mastery / goal * 100, current: weak.mastery, goal, unit: "%", skillId: weak.id, ...(weak.topic ? { topic: weak.topic } : {}), action: weak.needsReview || !weak.topic ? "review" : "arena" });
  } else if (!s.towers.length) {
    goals.push({ id: "first-tower", district: "materias", title: "Sua primeira torre", detail: "Adicione as matérias do seu edital.", reward: "Fundar o Distrito das Disciplinas", progress: 0, current: 0, goal: 1, unit: "matéria", action: "skills" });
  }
  if (s.arena.nextGoal != null) goals.push({ id: "arena", district: "arena", title: "Ampliar a Arena", detail: `Resolva e registre mais ${s.arena.nextGoal - s.arena.items} questões${weak ? `; comece por ${weak.name}` : ""}.`, reward: "Mais arquibancadas e colunas", progress: s.arena.items / s.arena.nextGoal * 100, current: s.arena.items, goal: s.arena.nextGoal, unit: "questões", ...(weak?.topic ? { skillId: weak.id, topic: weak.topic } : {}), action: "arena" });
  if (s.garden.fog) goals.push({ id: "garden", district: "revisoes", title: "Revitalizar o Jardim", detail: `${s.garden.overdue} matéria(s) frágeis ou sem revisão há mais de 7 dias.`, reward: "Dissipar a névoa e recuperar o verde", progress: (s.garden.reviewed - s.garden.overdue) / Math.max(1, s.garden.reviewed) * 100, current: s.garden.reviewed - s.garden.overdue, goal: s.garden.reviewed, unit: "em dia", action: "review" });
  if (s.citadel.nextLevelForStage != null) goals.push({ id: "citadel", district: "cidadela", title: `Evoluir para ${CITADEL_STAGES[s.citadel.stage + 1]}`, detail: `Estudo registrado e revisões geram XP; faltam ${s.citadel.xpToNext} XP para o próximo nível.`, reward: `Nova arquitetura no nível ${s.citadel.nextLevelForStage}`, progress: s.citadel.level / s.citadel.nextLevelForStage * 100, current: s.citadel.level, goal: s.citadel.nextLevelForStage, unit: "nível", action: "arena" });
  if (s.lighthouse.days == null) goals.push({ id: "lighthouse", district: "farol", title: "Acender o Farol", detail: "Defina a data da prova na sua trilha.", reward: "Luz que acompanha a aproximação da prova", progress: 0, current: 0, goal: 1, unit: "data", action: "plan" });
  return goals;
}
