import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { EXPERIENCE_OPTIONS, isChallenge, type GuideAnswers, type MethodLevel } from "@/lib/active-study-guide";

export type LearningProfile = Tables<"learning_profiles">;
export type LearningProfileInput = Omit<TablesInsert<"learning_profiles">, "user_id" | "created_at" | "updated_at">;
export type LearningProfilePatch = Omit<TablesUpdate<"learning_profiles">, "user_id" | "created_at" | "updated_at">;

export function answersFromProfile(profile: LearningProfile | null): GuideAnswers {
  const experience = EXPERIENCE_OPTIONS.find((option) => option.value === profile?.experience)?.value ?? null;
  return {
    experience,
    activeRecall: (profile?.active_recall ?? null) as MethodLevel | null,
    spacedReview: (profile?.spaced_review ?? null) as MethodLevel | null,
    challenges: (profile?.challenges ?? []).filter(isChallenge),
  };
}

export function learningProfileInput(profile: LearningProfile | null): LearningProfileInput {
  return {
    interview_status: profile?.interview_status ?? "completed",
    experience: profile?.experience ?? null,
    active_recall: profile?.active_recall ?? null,
    spaced_review: profile?.spaced_review ?? null,
    challenges: profile?.challenges ?? [],
    completed_lessons: profile?.completed_lessons ?? [],
  };
}

export function interviewInput(answers: GuideAnswers, profile: LearningProfile | null): LearningProfileInput {
  return {
    interview_status: "completed",
    experience: answers.experience,
    active_recall: answers.activeRecall,
    spaced_review: answers.spacedReview,
    challenges: answers.challenges,
    // Refazer a entrevista nunca apaga o avanço nas mini-aulas.
    completed_lessons: profile?.completed_lessons ?? [],
  };
}

export const learningProfileQuery = (userId: string) => queryOptions({
  queryKey: ["learning-profile", userId],
  enabled: !!userId,
  queryFn: async (): Promise<LearningProfile | null> => {
    const { data, error } = await supabase.from("learning_profiles").select("*").eq("user_id", userId).maybeSingle();
    if (error) throw error;
    return data;
  },
});

export async function saveLearningProfile(userId: string, input: LearningProfileInput) {
  const { data, error } = await supabase.from("learning_profiles").upsert({ ...input, user_id: userId, updated_at: new Date().toISOString() }).select().single();
  if (error) throw error;
  return data;
}

export async function patchLearningProfile(userId: string, patch: LearningProfilePatch) {
  const { data, error } = await supabase.from("learning_profiles").update({ ...patch, updated_at: new Date().toISOString() }).eq("user_id", userId).select().single();
  if (error) throw error;
  return data;
}
