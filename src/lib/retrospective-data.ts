import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { shiftStudyDay } from '@/lib/study-day';
import type { RecapActivity, RecapPeriod, RecapReview, RecapSkill } from '@/lib/retrospective';

/** Fetch all pages in the selected period; never silently show a truncated retrospective. */
async function pages<T>(read: (offset: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const rows: T[] = [];
  for (let offset = 0; offset < 50_000; offset += 500) {
    const { data, error } = await read(offset);
    if (error) throw error;
    rows.push(...(data ?? []));
    if ((data?.length ?? 0) < 500) return rows;
  }
  throw new Error('Este período tem muitos registros. Experimente a retrospectiva mensal.');
}

export const recapQuery = (userId: string, trackId: string | null, period: RecapPeriod) => queryOptions({
  queryKey: ['retrospective', userId, trackId, period.start, period.until],
  enabled: !!userId,
  staleTime: 0,
  queryFn: async () => {
    const activities = pages<RecapActivity>(offset => {
      let q = supabase.from('activities').select('id,date,status,minutes,quantity,material,knowledge_summary,activity_skills(skill_id)').eq('user_id', userId).eq('status', 'approved').gte('date', period.start).lte('date', period.until);
      if (trackId) q = q.eq('track_id', trackId);
      return q.order('date').order('id').range(offset, offset + 499);
    });
    const reviews = pages<RecapReview>(offset => {
      // Broad UTC bounds also cover historical daylight saving. Pure rules filter São Paulo days.
      let q = supabase.from('review_results').select('id,created_at,xp').eq('user_id', userId).gte('created_at', `${period.start}T00:00:00Z`).lt('created_at', `${shiftStudyDay(period.until, 2)}T00:00:00Z`);
      if (trackId) q = q.eq('track_id', trackId);
      return q.order('created_at').order('id').range(offset, offset + 499);
    });
    const skills = pages<RecapSkill>(offset => supabase.from('skills').select('id,name').eq('user_id', userId).order('id').range(offset, offset + 499));
    const [acts, rounds, subjects] = await Promise.all([activities, reviews, skills]);
    return { acts, rounds, subjects };
  },
});
