import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, BookOpenCheck, Check, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  CHALLENGE_OPTIONS,
  EXPERIENCE_OPTIONS,
  METHOD_LEVELS,
  REVIEW_LEVELS,
  recommendedLessons,
  type Challenge,
  type GuideAnswers,
  type MethodLevel,
} from "@/lib/active-study-guide";
import { answersFromProfile, interviewInput, learningProfileQuery, saveLearningProfile, type LearningProfile } from "@/lib/learning-profile";

type Props = {
  userId: string;
  profile: LearningProfile | null;
  firstRun?: boolean;
  onClose: () => void;
  onCompleted?: () => void;
};

export function LearningInterview({ userId, profile, firstRun = false, onClose, onCompleted }: Props) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<GuideAnswers>(() => answersFromProfile(profile));
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  const navigate = useNavigate();

  const canContinue = step === 0 ? answers.experience !== null
    : step === 1 ? answers.activeRecall !== null
      : step === 2 ? answers.spacedReview !== null
        : step === 3 ? answers.challenges.length > 0 : true;

  async function skip() {
    if (!firstRun || busy) return;
    setBusy(true);
    try {
      await saveLearningProfile(userId, {
        interview_status: "skipped",
        experience: profile?.experience ?? null,
        active_recall: profile?.active_recall ?? null,
        spaced_review: profile?.spaced_review ?? null,
        challenges: profile?.challenges ?? [],
        completed_lessons: profile?.completed_lessons ?? [],
      });
      await qc.invalidateQueries({ queryKey: ["learning-profile", userId] });
      onClose();
    } catch {
      toast.error("Não foi possível salvar sua escolha. Tente novamente.");
      setBusy(false);
    }
  }

  async function finish() {
    if (busy) return;
    setBusy(true);
    try {
      await saveLearningProfile(userId, interviewInput(answers, profile));
      await qc.invalidateQueries({ queryKey: ["learning-profile", userId] });
      toast.success("Seu guia de estudo ativo está pronto.");
      (onCompleted ?? onClose)();
      await navigate({ to: "/guia" });
    } catch {
      toast.error("Não foi possível salvar a entrevista. Suas respostas continuam aqui; tente novamente.");
      setBusy(false);
    }
  }

  function requestClose() {
    if (busy) return;
    if (firstRun) void skip(); else onClose();
  }

  function toggleChallenge(value: Challenge) {
    setAnswers((current) => ({
      ...current,
      challenges: current.challenges.includes(value) ? current.challenges.filter((item) => item !== value) : [...current.challenges, value],
    }));
  }

  return <Dialog open onOpenChange={(open) => { if (!open) requestClose(); }}>
    <DialogContent className="flex max-h-[92vh] flex-col overflow-hidden sm:max-w-2xl" aria-describedby="learning-interview-description">
      <DialogHeader className="shrink-0 pr-8">
        <div className="mb-2 flex items-center gap-2 font-mono text-xs text-primary"><Sparkles className="size-4" /> ENTREVISTA DE ESTUDO · {step + 1}/5</div>
        <DialogTitle className="text-xl leading-tight sm:text-2xl">Vamos adaptar o Sapiens ao seu jeito de aprender</DialogTitle>
        <DialogDescription id="learning-interview-description">Perguntas rápidas, sem IA. Suas respostas personalizam apenas o Guia de estudo ativo.</DialogDescription>
      </DialogHeader>
      <div className="h-1 shrink-0 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-label="Progresso da entrevista" aria-valuemin={0} aria-valuemax={100} aria-valuenow={(step + 1) * 20}>
        <div className="h-full bg-primary transition-[width] duration-300" style={{ width: `${(step + 1) * 20}%` }} />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto py-2 pr-1">
        {step === 0 && <Question title="Como está sua experiência de estudo?" hint="Escolha a opção mais próxima do seu momento atual.">
          {EXPERIENCE_OPTIONS.map((option) => <Choice key={option.value} selected={answers.experience === option.value} onClick={() => setAnswers({ ...answers, experience: option.value })} label={option.label} description={option.description} />)}
        </Question>}
        {step === 1 && <Question title="Como você usa a recordação ativa?" hint="É tentar explicar ou lembrar o conteúdo antes de consultar o material.">
          {METHOD_LEVELS.map((option) => <Choice key={option.value} selected={answers.activeRecall === option.value} onClick={() => setAnswers({ ...answers, activeRecall: option.value })} label={option.label} />)}
        </Question>}
        {step === 2 && <Question title="Como são suas revisões?" hint="Revisão espaçada é reencontrar o conteúdo após um intervalo, recuperando-o antes de reler.">
          {REVIEW_LEVELS.map((option) => <Choice key={option.value} selected={answers.spacedReview === option.value} onClick={() => setAnswers({ ...answers, spacedReview: option.value })} label={option.label} />)}
        </Question>}
        {step === 3 && <Question title="O que mais atrapalha seu aprendizado?" hint="Você pode escolher mais de uma dificuldade.">
          <div className="grid gap-2 sm:grid-cols-2">{CHALLENGE_OPTIONS.map((option) => <Choice key={option.value} selected={answers.challenges.includes(option.value)} onClick={() => toggleChallenge(option.value)} label={option.label} />)}</div>
        </Question>}
        {step === 4 && <InterviewSummary answers={answers} />}
      </div>

      <DialogFooter className="shrink-0 flex-col gap-2 border-t pt-4 sm:flex-row sm:items-center sm:justify-between sm:space-x-0">
        <div>{step > 0 && <Button type="button" variant="ghost" disabled={busy} onClick={() => setStep(step - 1)}><ArrowLeft className="size-4" /> Voltar</Button>}</div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button type="button" variant="ghost" disabled={busy} onClick={requestClose}>{firstRun ? "Pular entrevista" : "Cancelar"}</Button>
          {step < 4 ? <Button type="button" disabled={!canContinue || busy} onClick={() => setStep(step + 1)}>Continuar <ArrowRight className="size-4" /></Button>
            : <Button type="button" disabled={busy} onClick={() => void finish()}>{busy ? <Loader2 className="size-4 animate-spin" /> : <BookOpenCheck className="size-4" />}{busy ? "Salvando…" : "Concluir e ver meu guia"}</Button>}
        </div>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}

function Question({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return <fieldset><legend className="text-lg font-semibold">{title}</legend><p className="mb-4 mt-1 text-sm text-muted-foreground">{hint}</p><div className="space-y-2">{children}</div></fieldset>;
}

function Choice({ selected, onClick, label, description }: { selected: boolean; onClick: () => void; label: string; description?: string }) {
  return <button type="button" aria-pressed={selected} onClick={onClick} className={cn("interactive-card flex w-full items-start gap-3 rounded-lg border bg-card p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", selected && "border-primary bg-primary/10")}>
    <span className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border", selected && "border-primary bg-primary text-primary-foreground")}>{selected && <Check className="size-3" />}</span>
    <span><span className="block text-sm font-medium">{label}</span>{description && <span className="mt-1 block text-xs text-muted-foreground">{description}</span>}</span>
  </button>;
}

function InterviewSummary({ answers }: { answers: GuideAnswers }) {
  const experience = EXPERIENCE_OPTIONS.find((option) => option.value === answers.experience)?.label;
  const challenges = CHALLENGE_OPTIONS.filter((option) => answers.challenges.includes(option.value)).map((option) => option.label);
  const lessons = recommendedLessons(answers);
  return <section aria-label="Resumo personalizado" className="space-y-4">
    <div><h3 className="text-lg font-semibold">Seu ponto de partida</h3><p className="mt-1 text-sm text-muted-foreground">Você poderá refazer esta entrevista em Configurações.</p></div>
    <dl className="grid gap-3 rounded-lg border bg-card p-4 text-sm sm:grid-cols-2"><div><dt className="text-xs text-muted-foreground">Experiência</dt><dd className="mt-1 font-medium">{experience}</dd></div><div><dt className="text-xs text-muted-foreground">Dificuldades escolhidas</dt><dd className="mt-1 font-medium">{challenges.join(" · ")}</dd></div></dl>
    <div className="border-l-2 border-primary bg-secondary/40 p-4"><h4 className="text-sm font-semibold">Seu guia começará por:</h4><ol className="mt-3 space-y-2">{lessons.map((lesson, index) => <li key={lesson.id} className="flex gap-3 text-sm"><span className="font-mono text-primary">{index + 1}.</span><span><b>{lesson.title}</b><span className="block text-xs text-muted-foreground">{lesson.subtitle}</span></span></li>)}</ol></div>
  </section>;
}

export function LearningOnboardingGate({ userId }: { userId: string }) {
  const profile = useQuery(learningProfileQuery(userId));
  const [closed, setClosed] = useState(false);
  if (closed || profile.isPending || profile.isError || profile.data) return null;
  return <LearningInterview userId={userId} profile={null} firstRun onClose={() => setClosed(true)} />;
}
