/**
 * Funções ligadas ou escondidas no site.
 *
 * Por enquanto a IA só lê o edital (competências, tópicos e blocos).
 * O resto fica escondido, mas o código continua aqui para voltar depois:
 * basta trocar o valor para `true` e garantir que existe um backend para ele.
 */
export const FEATURES = {
  /** Arena de questões (geração por IA, banco e RAG). */
  arena: false,
  /** Página de administração do banco de questões. */
  questionBank: false,
  /** Arguição: revisão ativa conversando com a IA. */
  reviewChat: false,
  /** Ler gabarito/prova com IA e discutir questões em Provas. */
  examAI: false,
  /** Comentário da IA sobre o plano de estudos. */
  planComments: false,
  /** Organizar resumo com IA no registro de atividade. */
  summaryAI: false,
  /** Colar texto e importar atividades com IA. */
  pasteImportAI: false,
  /** Painel de chave própria de IA, escolha de modelo e uso de tokens. */
  aiSettings: false,
  /** Materiais de apoio (documentos para a Arena). */
  documentMaterials: false,
  /** Importar edital a partir de um link (precisa de servidor). */
  syllabusUrlImport: false,
} as const;
