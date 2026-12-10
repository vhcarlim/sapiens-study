export const EXPERIENCE_OPTIONS = [
  { value: "beginning", label: "Estou começando", description: "Quero construir uma forma de estudar que funcione." },
  { value: "regular", label: "Estudo com alguma regularidade", description: "Já tenho prática, mas quero aproveitar melhor o tempo." },
  { value: "established", label: "Tenho uma rotina consolidada", description: "Quero refinar meu método e eliminar pontos cegos." },
] as const;
export type Experience = (typeof EXPERIENCE_OPTIONS)[number]["value"];

export const METHOD_LEVELS = [
  { value: 0, label: "Não conheço" },
  { value: 1, label: "Conheço, mas quase não uso" },
  { value: 2, label: "Uso às vezes" },
  { value: 3, label: "Uso com frequência" },
] as const;
export type MethodLevel = (typeof METHOD_LEVELS)[number]["value"];

export const REVIEW_LEVELS = [
  { value: 0, label: "Não conheço" },
  { value: 1, label: "Reviso quando dá" },
  { value: 2, label: "Tenho revisões ocasionais" },
  { value: 3, label: "Sigo uma rotina de revisões" },
] as const;

export const CHALLENGE_OPTIONS = [
  { value: "forgetting", label: "Esquecer o conteúdo" },
  { value: "consistency", label: "Manter constância" },
  { value: "passive_reading", label: "Transformar leitura em aprendizado" },
  { value: "questions", label: "Errar questões" },
  { value: "organization", label: "Saber por onde começar" },
] as const;
export type Challenge = (typeof CHALLENGE_OPTIONS)[number]["value"];

export type GuideAnswers = {
  experience: Experience | null;
  activeRecall: MethodLevel | null;
  spacedReview: MethodLevel | null;
  challenges: Challenge[];
};

export const EMPTY_ANSWERS: GuideAnswers = { experience: null, activeRecall: null, spacedReview: null, challenges: [] };

export type GuideAction =
  | { kind: "link"; label: string; to: "/review" | "/arena" | "/caderno" | "/plano" }
  | { kind: "quick-log"; label: string };

export type LessonId = "study-cycle" | "active-recall" | "spaced-review" | "questions-errors" | "consistency";
export type GuideLesson = {
  id: LessonId;
  title: string;
  subtitle: string;
  explanation: string[];
  example: string;
  exercise: string;
  actions: GuideAction[];
};

export const LESSON_ORDER: LessonId[] = ["study-cycle", "active-recall", "spaced-review", "questions-errors", "consistency"];

export const GUIDE_LESSONS: Record<LessonId, GuideLesson> = {
  "study-cycle": {
    id: "study-cycle",
    title: "Seu ciclo de estudo ativo",
    subtitle: "Um caminho simples para sair da leitura passiva.",
    explanation: [
      "Estudar não termina quando você fecha o material. Um ciclo eficiente alterna cinco movimentos: entender o essencial, tentar recuperar sem consultar, praticar com questões, revisar depois de um intervalo e registrar o que aprendeu.",
      "Você não precisa aplicar tudo em uma única sessão. Escolha um tópico pequeno e complete um ciclo curto; a constância vale mais que uma sessão perfeita.",
    ],
    example: "Em vez de reler um capítulo inteiro, estude um conceito, explique-o em voz alta, responda a duas questões e anote a dúvida que permaneceu.",
    exercise: "Escolha um tópico do seu edital e escreva quatro etapas: entender, explicar sem olhar, responder questões e revisar. Reserve um lugar para registrar o aprendizado.",
    actions: [{ kind: "link", label: "Ver meu plano", to: "/plano" }, { kind: "quick-log", label: "Registrar uma atividade" }],
  },
  "active-recall": {
    id: "active-recall",
    title: "Recordação ativa",
    subtitle: "Tente lembrar antes de consultar a resposta.",
    explanation: [
      "Recordação ativa é o esforço de recuperar uma informação da memória. Reler pode dar uma sensação agradável de familiaridade, mas explicar sem olhar revela o que realmente está disponível na sua memória.",
      "Depois de tentar, confira a fonte e corrija os pontos omitidos ou confundidos. O erro percebido durante essa comparação vira uma pista precisa para a próxima revisão.",
    ],
    example: "Ao estudar princípios constitucionais, feche o texto e explique cada princípio com suas palavras. Só então abra a lei e compare.",
    exercise: "Escolha um conceito estudado hoje. Escreva três frases sem consultar o material: o que é, para que serve e qual erro comum ele evita. Depois confira e complete.",
    actions: [{ kind: "quick-log", label: "Registrar o que aprendi" }, { kind: "link", label: "Praticar na Arguição", to: "/review" }],
  },
  "spaced-review": {
    id: "spaced-review",
    title: "Revisão espaçada",
    subtitle: "Reencontre o conteúdo antes que ele desapareça.",
    explanation: [
      "Revisar em intervalos crescentes cria novos esforços de recuperação. O objetivo não é repetir a leitura todos os dias, mas voltar ao conteúdo depois de algum tempo e tentar reconstruí-lo.",
      "Uma revisão boa começa sem a resposta visível. Se o conteúdo estiver difícil, encurte o intervalo; se estiver fácil, deixe mais tempo até a próxima recuperação.",
    ],
    example: "Depois de aprender um tópico hoje, volte a ele amanhã com uma pergunta aberta. Nas próximas revisões, aumente o intervalo conforme conseguir explicar com segurança.",
    exercise: "Pegue um resumo antigo e, antes de lê-lo, escreva tudo o que ainda lembra em dois minutos. Marque as lacunas e transforme-as no foco da revisão.",
    actions: [{ kind: "link", label: "Abrir minhas revisões", to: "/review" }],
  },
  "questions-errors": {
    id: "questions-errors",
    title: "Questões e análise de erros",
    subtitle: "Cada alternativa contém algo para aprender.",
    explanation: [
      "Questões não servem apenas para medir acertos. Ao responder, comprometa-se com uma alternativa antes de ver o gabarito e tente justificar por que as outras não resolvem o enunciado.",
      "Depois, classifique o erro: faltou conhecimento, interpretação, atenção ou memória? Registre a regra ou a pegadinha aprendida para transformar um erro pontual em material de revisão.",
    ],
    example: "Se errou uma questão de licitações, não memorize apenas a letra correta. Explique qual prazo ou condição torna cada alternativa verdadeira ou falsa.",
    exercise: "Resolva uma questão sem consulta. Antes do gabarito, escreva uma razão para eliminar duas alternativas. Ao final, registre uma frase que evitaria o mesmo erro.",
    actions: [{ kind: "link", label: "Praticar na Arena", to: "/arena" }, { kind: "link", label: "Abrir meu Caderno", to: "/caderno" }],
  },
  consistency: {
    id: "consistency",
    title: "Constância possível",
    subtitle: "Uma rotina sustentável vale mais que um plano impossível.",
    explanation: [
      "Comece com blocos que caibam na sua realidade. Uma sessão curta e concluída cria um ponto de apoio para o dia seguinte; uma meta exagerada pode transformar cada imprevisto em sensação de fracasso.",
      "Tenha também uma versão mínima do estudo para dias difíceis: recuperar um resumo ou responder uma questão mantém o contato sem fingir que todo dia terá o mesmo rendimento.",
    ],
    example: "Se só houver 20 minutos, use 12 para recuperar um tópico, 6 para uma questão e 2 para anotar o aprendizado. Isso conta como estudo real.",
    exercise: "Defina sua versão mínima de hoje: um tópico, um bloco de tempo e uma evidência de aprendizado. Ao terminar, registre o que foi feito sem comparar com um dia ideal.",
    actions: [{ kind: "link", label: "Ajustar meu plano", to: "/plano" }, { kind: "quick-log", label: "Registrar meu estudo" }],
  },
};

/** Stable, explainable recommendation order. No model calls or private text involved. */
export function recommendLessons(answers: GuideAnswers): LessonId[] {
  const has = (challenge: Challenge) => answers.challenges.includes(challenge);
  const scores: Record<LessonId, number> = {
    "study-cycle": 4 + (has("organization") ? 7 : 0) + (answers.experience === "beginning" ? 2 : 0),
    "active-recall": 4 + (answers.activeRecall == null ? 0 : (3 - answers.activeRecall) * 2) + (has("passive_reading") ? 6 : 0),
    "spaced-review": 4 + (answers.spacedReview == null ? 0 : (3 - answers.spacedReview) * 2) + (has("forgetting") ? 6 : 0),
    "questions-errors": 3 + (has("questions") ? 7 : 0) + (answers.activeRecall === 0 ? 1 : 0),
    consistency: 3 + (has("consistency") ? 7 : 0) + (answers.experience === "beginning" ? 2 : answers.experience === "regular" ? 1 : 0),
  };
  return [...LESSON_ORDER].sort((a, b) => scores[b] - scores[a] || LESSON_ORDER.indexOf(a) - LESSON_ORDER.indexOf(b));
}

export function recommendedLessons(answers: GuideAnswers): GuideLesson[] {
  return recommendLessons(answers).slice(0, 3).map((id) => GUIDE_LESSONS[id]);
}

export function isChallenge(value: string): value is Challenge {
  return CHALLENGE_OPTIONS.some((option) => option.value === value);
}
