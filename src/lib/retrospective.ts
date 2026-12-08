import { activityXp } from '@/lib/gamification';
import { shiftStudyDay, studyDay } from '@/lib/study-day';
import type { Activity, Skill } from '@/lib/data';
import type { Tables } from '@/integrations/supabase/types';

export type RecapActivity = Pick<Activity, 'id' | 'date' | 'status' | 'minutes' | 'quantity' | 'material' | 'knowledge_summary' | 'activity_skills'>;
export type RecapReview = Pick<Tables<'review_results'>, 'id' | 'created_at' | 'xp'>;
export type RecapSkill = Pick<Skill, 'id' | 'name'>;
export type RecapPeriod = ReturnType<typeof recapPeriod>;

export function recapPeriod(year: number, month: number | null, now: Date) {
  const today = studyDay(now);
  const y = Math.min(Number(today.slice(0, 4)), Math.max(2000, Math.floor(year)));
  const m = month === null ? null : Math.min(y === Number(today.slice(0, 4)) ? Number(today.slice(5, 7)) : 12, Math.max(1, Math.floor(month)));
  const start = `${y}-${String(m ?? 1).padStart(2, '0')}-01`;
  const next = m === null || m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
  const end = shiftStudyDay(next, -1);
  const partial = today <= end;
  const until = partial ? today : end;
  const monthName = m === null ? null : new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' }).format(new Date(`${start}T12:00:00Z`));
  return { start, until, next, partial, year: y, month: m, label: monthName ? `${monthName} de ${y}` : String(y) };
}

/** Period totals, not lifetime mastery or inferred correctness. Every record counts once. */
export function buildRecap(activities: RecapActivity[], reviews: RecapReview[], skills: RecapSkill[], period: RecapPeriod) {
  const within = (day: string) => day >= period.start && day <= period.until;
  const acts = [...new Map(activities.filter(a => a.status === 'approved' && within(a.date)).map(a => [a.id, a])).values()];
  const rounds = [...new Map(reviews.filter(r => within(studyDay(r.created_at))).map(r => [r.id, r])).values()];
  const days = [...new Set([...acts.map(a => a.date), ...rounds.map(r => studyDay(r.created_at))])].sort();
  let streak = 0, longestStreak = 0, previous = '';
  for (const day of days) {
    streak = previous && shiftStudyDay(previous, 1) === day ? streak + 1 : 1;
    longestStreak = Math.max(streak, longestStreak);
    previous = day;
  }
  const bySkill = new Map<string, number>();
  const names = new Map(skills.map(s => [s.id, s.name.trim()]));
  for (const a of acts) {
    for (const name of new Set(a.activity_skills.map(l => names.get(l.skill_id)).filter((name): name is string => !!name))) {
      if (name) bySkill.set(name, (bySkill.get(name) ?? 0) + Math.max(0, a.minutes));
    }
  }
  const topSkills = [...bySkill].map(([name, minutes]) => ({ name, minutes })).sort((a, b) => b.minutes - a.minutes || a.name.localeCompare(b.name, 'pt-BR'));
  const minutes = acts.reduce((n, a) => n + Math.max(0, a.minutes), 0);
  const questions = acts.filter(a => a.material === 'questions').reduce((n, a) => n + Math.max(0, a.quantity), 0);
  const xp = acts.reduce((n, a) => n + activityXp(a), 0) + rounds.reduce((n, r) => n + Math.max(0, r.xp), 0);
  const hasRecords = acts.length > 0 || rounds.length > 0;
  const title = !hasRecords ? 'Sua história começa com um passo.' : longestStreak >= 7 ? 'A constância é sua conquista.' : days.length >= 3 ? 'Cada dia conta. E você fez contar.' : 'Seu esforço merece ser celebrado.';
  return { minutes, questions, xp, days: days.length, longestStreak, reviews: rounds.length, activities: acts.length, summaries: acts.filter(a => a.knowledge_summary?.trim()).length, topSkills, title, hasRecords };
}
export type Recap = ReturnType<typeof buildRecap>;
