import { describe, expect, it } from "vitest";
import { buildSkillRoadmap } from "@/lib/skill-roadmap";

const now = new Date("2026-12-07T12:00:00");
const act = (date: string, topic: string, skill = "s1") => ({ date, syllabus_topic: topic, activity_skills: [{ skill_id: skill }] });

describe("buildSkillRoadmap", () => {
  it("orders skills by exam block and marks topic status", () => {
    const tree = buildSkillRoadmap({
      now,
      skills: [{ id: "s1", name: "TI", color: "#000", topics: ["Redes", "Banco", "Cloud", "Python"] }, { id: "s2", name: "Português", color: "#000", topics: ["Crase"] }],
      blocks: [{ id: "b2", name: "Específicos", position: 2 }, { id: "b1", name: "Básicos", position: 1 }],
      rules: [{ skill_id: "s1", block_id: "b2" }, { skill_id: "s2", block_id: "b1" }],
      activities: [act("2026-12-01", "Redes"), act("2026-12-02", "Redes"), act("2026-12-03", "Redes"), act("2026-12-05", "Banco"), act("2026-10-01", "Cloud")],
      mastery: [],
    });
    expect(tree.map((b) => b.name)).toEqual(["Básicos", "Específicos"]);
    const ti = tree[1]!.skills[0]!.groups.flatMap((g) => g.items);
    expect(ti.map((t) => t.status)).toEqual(["done", "learning", "review", "pending"]);
    // first pending topic in chronological order is the Portuguese one
    expect(tree[0]!.skills[0]!.groups[0]!.items[0]!.next).toBe(true);
    expect(ti[3]!.next).toBe(false);
  });
});
