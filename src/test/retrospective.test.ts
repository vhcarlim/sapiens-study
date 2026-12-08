import { describe, expect, it } from 'vitest';
import { buildRecap, recapPeriod, type RecapActivity, type RecapReview } from '@/lib/contexts/progression';
const now = new Date('2026-12-08T01:50:00Z');
const activity = (patch: Partial<RecapActivity> = {}): RecapActivity => ({ id: 'a', date: '2026-12-01', minutes: 60, quantity: 5, material: 'questions', status: 'approved', knowledge_summary: 'Meu resumo', activity_skills: [{ skill_id: 's' }], ...patch });
const review = (patch: Partial<RecapReview> = {}): RecapReview => ({ id: 'r', xp: 25, created_at: '2026-12-02T02:30:00Z', ...patch });
const skills = [{ id: 's', name: 'Direito' }];
describe('retrospectiva honesta e sem IA', () => {
  it('identifica parcial no dia de São Paulo e permite meses e anos concluídos', () => {
    expect(recapPeriod(2026, 12, now)).toMatchObject({ start: '2026-12-01', until: '2026-12-07', partial: true });
    expect(recapPeriod(2026, 11, now)).toMatchObject({ until: '2026-11-30', partial: false });
    expect(recapPeriod(2025, null, now)).toMatchObject({ start: '2025-01-01', until: '2025-12-31', partial: false });
    expect(recapPeriod(2026, null, now)).toMatchObject({ start: '2026-01-01', until: '2026-12-07', partial: true });
    expect(recapPeriod(2024, 2, now).until).toBe('2024-02-29');
    expect(recapPeriod(2027, 12, now).year).toBe(2026);
  });
  it('conta só aprovados e exclui dias fora do período e datas futuras', () => {
    const recap = buildRecap([activity(), activity({ id: 'pending', status: 'pending' }), activity({ id: 'old', date: '2026-11-30' }), activity({ id: 'future', date: '2026-12-08' })], [review()], skills, recapPeriod(2026, 12, now));
    expect(recap).toMatchObject({ minutes: 60, questions: 5, xp: 155, days: 1, activities: 1, reviews: 1, summaries: 1 });
  });
  it('não infere questões de itens genéricos e não soma tempo nas revisões', () => {
    const recap = buildRecap([activity({ material: 'pdf', knowledge_summary: null })], [review()], skills, recapPeriod(2026, 12, now));
    expect(recap).toMatchObject({ questions: 0, minutes: 60, xp: 135, summaries: 0 });
  });
  it('deduplica registros e dias e calcula sequência apenas dentro do período', () => {
    const a = activity();
    const r = review({ created_at: '2026-12-02T15:00:00Z' });
    const recap = buildRecap([a, a, activity({ id: 'b', date: '2026-12-03' }), activity({ id: 'c', date: '2026-12-05' }), activity({ id: 'outside', date: '2026-11-30' })], [r, r], skills, recapPeriod(2026, 12, now));
    expect(recap).toMatchObject({ activities: 3, reviews: 1, days: 4, longestStreak: 3, minutes: 180 });
  });
  it('revisão de atividade antiga conta no mês da revisão, não no mês do estudo', () => {
    expect(buildRecap([], [review()], [], recapPeriod(2026, 12, now))).toMatchObject({ hasRecords: true, minutes: 0, questions: 0, xp: 25, reviews: 1, days: 1 });
    expect(buildRecap([], [review({ created_at: '2026-12-01T01:00:00Z' })], [], recapPeriod(2026, 12, now))).toMatchObject({ hasRecords: false, xp: 0, reviews: 0 });
  });
  it('vincula competências e evita duplicar minutos de nomes iguais na visão global', () => {
    const recap = buildRecap([activity({ activity_skills: [{ skill_id: 's' }, { skill_id: 's2' }, { skill_id: 's' }] })], [], [...skills, { id: 's2', name: 'Direito' }], recapPeriod(2026, 12, now));
    expect(recap.topSkills).toEqual([{ name: 'Direito', minutes: 60 }]);
    expect(recap.minutes).toBe(60);
  });
  it('não inventa conquistas quando não há registros', () => {
    expect(buildRecap([], [], [], recapPeriod(2026, null, now))).toMatchObject({ hasRecords: false, minutes: 0, questions: 0, days: 0, longestStreak: 0, xp: 0, topSkills: [] });
  });
});
