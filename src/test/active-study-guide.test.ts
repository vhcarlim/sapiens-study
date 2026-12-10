import { describe, expect, it } from "vitest";
import { EMPTY_ANSWERS, recommendLessons, recommendedLessons, type GuideAnswers } from "@/lib/active-study-guide";
import { interviewInput, learningProfileInput, shouldOfferFirstInterview, type LearningProfile } from "@/lib/learning-profile";

const answers = (patch: Partial<GuideAnswers>): GuideAnswers => ({ ...EMPTY_ANSWERS, ...patch });

describe("guia de estudo ativo", () => {
  it("prioriza recordação e revisão para quem não conhece os métodos e esquece o conteúdo", () => {
    const result = recommendLessons(answers({ experience: "beginning", activeRecall: 0, spacedReview: 0, challenges: ["forgetting", "passive_reading"] }));
    expect(new Set(result.slice(0, 2))).toEqual(new Set(["spaced-review", "active-recall"]));
    expect(result).toHaveLength(5);
  });

  it("prioriza análise de erros para quem já domina os métodos, mas erra questões", () => {
    const result = recommendedLessons(answers({ experience: "established", activeRecall: 3, spacedReview: 3, challenges: ["questions"] }));
    expect(result[0]?.id).toBe("questions-errors");
  });

  it("prioriza constância quando essa é a dificuldade escolhida", () => {
    expect(recommendLessons(answers({ experience: "regular", challenges: ["consistency"] }))[0]).toBe("consistency");
  });

  it("prioriza o ciclo completo para quem não sabe por onde começar", () => {
    expect(recommendLessons(answers({ experience: "beginning", challenges: ["organization"] }))[0]).toBe("study-cycle");
  });

  it("mantém todas as lições disponíveis, sem duplicações", () => {
    const result = recommendLessons(EMPTY_ANSWERS);
    expect(new Set(result).size).toBe(5);
    expect(result).toHaveLength(5);
  });

  it("refazer a entrevista preserva as lições concluídas", () => {
    const existing = { completed_lessons: ["active-recall", "spaced-review"] } as LearningProfile;
    const input = interviewInput(answers({ experience: "regular", activeRecall: 2, spacedReview: 1, challenges: ["questions"] }), existing);
    expect(input.completed_lessons).toEqual(["active-recall", "spaced-review"]);
    expect(input.interview_status).toBe("completed");
  });

  it("perfil sem entrevista recebe recomendações sem respostas inventadas", () => {
    const input = learningProfileInput(null);
    expect(input.experience).toBeNull();
    expect(input.active_recall).toBeNull();
    expect(input.spaced_review).toBeNull();
    expect(input.challenges).toEqual([]);
  });

  it("oferece a entrevista apenas a uma conta nova que ainda não fechou o diálogo", () => {
    expect(shouldOfferFirstInterview(null, false)).toBe(true);
    expect(shouldOfferFirstInterview(null, true)).toBe(false);
    expect(shouldOfferFirstInterview(undefined, false)).toBe(false);
    expect(shouldOfferFirstInterview({ interview_status: "skipped" } as LearningProfile, false)).toBe(false);
    expect(shouldOfferFirstInterview({ interview_status: "completed" } as LearningProfile, false)).toBe(false);
  });

  it("pular preserva eventual progresso e nunca exige respostas", () => {
    const input = { ...learningProfileInput({ completed_lessons: ["study-cycle"] } as LearningProfile), interview_status: "skipped" };
    expect(input.completed_lessons).toEqual(["study-cycle"]);
    expect(input.experience).toBeNull();
    expect(input.interview_status).toBe("skipped");
  });
});
