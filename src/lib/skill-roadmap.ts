import { groupTopics } from "@/lib/arena";

export type TopicStatus = "done" | "learning" | "review" | "pending";
export type RoadmapTopic = { topic: string; label: string; status: TopicStatus; sessions: number; next: boolean };
export type RoadmapSkill = { id: string; name: string; color: string; mastery: number; groups: { heading: string | null; items: RoadmapTopic[] }[]; done: number; total: number };
export type RoadmapBlock = { id: string; name: string; skills: RoadmapSkill[] };

type In = {
  skills: { id: string; name: string; color: string; topics: string[] | null }[];
  blocks: { id: string; name: string; position: number }[];
  rules: { skill_id: string; block_id: string | null }[];
  activities: { date: string; syllabus_topic: string | null; activity_skills: { skill_id: string }[] }[];
  mastery: { skill_id: string; mastery: number }[];
  now?: Date;
};

export const REVIEW_AFTER_DAYS = 21;
const norm = (t: string) => t.trim().toLocaleLowerCase("pt-BR");

/** Builds the chronological tree: exam blocks (in order) → skills → syllabus topics with study status. Pure. */
export function buildSkillRoadmap(i: In): RoadmapBlock[] {
  const now = (i.now ?? new Date()).getTime();
  const stats = new Map<string, { n: number; last: string }>();
  for (const a of i.activities) {
    if (!a.syllabus_topic) continue;
    for (const s of a.activity_skills) {
      const k = `${s.skill_id}|${norm(a.syllabus_topic)}`;
      const cur = stats.get(k);
      stats.set(k, { n: (cur?.n ?? 0) + 1, last: !cur || a.date > cur.last ? a.date : cur.last });
    }
  }
  const mastery = new Map(i.mastery.map((m) => [m.skill_id, m.mastery]));
  let nextAssigned = false;
  const node = (s: In["skills"][number]): RoadmapSkill => {
    const m = Math.round(mastery.get(s.id) ?? 0);
    const groups = groupTopics(s.topics ?? []).map((g) => ({ heading: g.heading, items: g.items.map(({ topic, label }): RoadmapTopic => {
      const st = stats.get(`${s.id}|${norm(topic)}`);
      let status: TopicStatus = "pending";
      if (st) status = (now - new Date(`${st.last}T12:00:00`).getTime()) / 86400000 > REVIEW_AFTER_DAYS ? "review" : st.n >= 3 || m >= 80 ? "done" : "learning";
      const next = !nextAssigned && status === "pending";
      if (next) nextAssigned = true;
      return { topic, label, status, sessions: st?.n ?? 0, next };
    }) }));
    const items = groups.flatMap((g) => g.items);
    return { id: s.id, name: s.name, color: s.color, mastery: m, groups, done: items.filter((t) => t.status === "done").length, total: items.length };
  };
  const blockOf = new Map(i.rules.map((r) => [r.skill_id, r.block_id]));
  const ordered = [...i.blocks].sort((a, b) => a.position - b.position);
  const out: RoadmapBlock[] = ordered.map((b) => ({ id: b.id, name: b.name, skills: [] }));
  const loose: RoadmapBlock = { id: "loose", name: ordered.length ? "Outras competências" : "Competências", skills: [] };
  const byId = new Map(out.map((b) => [b.id, b]));
  // Assign skills first (block order), so the "next" marker follows the chronological order.
  const assigned = i.skills.map((s) => ({ s, b: byId.get(blockOf.get(s.id) ?? "") ?? loose }));
  for (const b of [...out, loose]) for (const { s } of assigned.filter((x) => x.b === b)) b.skills.push(node(s));
  return [...out, loose].filter((b) => b.skills.length);
}
