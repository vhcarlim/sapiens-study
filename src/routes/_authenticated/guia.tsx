import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpenCheck, Check, CheckCircle2, ChevronDown, Circle, RefreshCw, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { PageSkeleton } from "@/components/PageTransition";
import { LearningInterview } from "@/components/LearningInterview";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { GUIDE_LESSONS, recommendLessons, type GuideAction, type GuideLesson } from "@/lib/active-study-guide";
import { answersFromProfile, learningProfileInput, learningProfileQuery, saveLearningProfile } from "@/lib/learning-profile";
import { openQuickLog } from "@/lib/quick-log";

const TITLE = "Guia de estudo ativo — Sapiens Study";
const DESC = "Mini-aulas personalizadas de recordação ativa, revisão espaçada, questões e constância para transformar estudo em aprendizado.";

export const Route = createFileRoute("/_authenticated/guia")({
  head: () => ({ meta: [
    { title: TITLE },
    { name: "description", content: DESC },
    { property: "og:title", content: TITLE },
    { property: "og:description", content: DESC },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: StudyGuidePage,
});

function StudyGuidePage() {
  const { user } = Route.useRouteContext();
  const profileQuery = useQuery(learningProfileQuery(user.id));
  const qc = useQueryClient();
  const [interview, setInterview] = useState(false);
  const [savingLesson, setSavingLesson] = useState<string | null>(null);
  const profile = profileQuery.data ?? null;
  const answers = useMemo(() => answersFromProfile(profile), [profile]);
  const ordered = useMemo(() => recommendLessons(answers), [answers]);
  const completed = useMemo(() => new Set(profile?.completed_lessons ?? []), [profile]);

  async function toggleLesson(id: string) {
    if (!profile || savingLesson) return;
    const next = completed.has(id) ? [...completed].filter((item) => item !== id) : [...completed, id];
    setSavingLesson(id);
    try {
      await saveLearningProfile(user.id, { ...learningProfileInput(profile), completed_lessons: next });
      await qc.invalidateQueries({ queryKey: ["learning-profile", user.id] });
      toast.success(completed.has(id) ? "Lição reaberta." : "Lição concluída. Seu progresso foi salvo.");
    } catch {
      toast.error("Não foi possível salvar a lição. Tente novamente.");
    } finally {
      setSavingLesson(null);
    }
  }

  if (profileQuery.isPending) return <PageSkeleton />;
  if (profileQuery.isError) return <section className="border p-6"><h1 className="text-xl font-semibold">Não foi possível carregar seu guia</h1><p className="mt-2 text-sm text-muted-foreground">Suas respostas continuam salvas. Tente carregar novamente.</p><Button className="mt-4" variant="outline" onClick={() => void profileQuery.refetch()}><RefreshCw className="size-4" /> Tentar novamente</Button></section>;

  return <div className="space-y-8">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="max-w-3xl"><p className="font-mono text-xs text-track-accent">APRENDER A APRENDER</p><h1 className="mt-1 text-3xl font-bold">Guia de estudo ativo</h1><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Mini-aulas curtas para transformar leitura em recuperação, prática e memória. Recomendações por regras transparentes, sem usar IA.</p></div>
      <Button variant="outline" onClick={() => setInterview(true)}><Settings2 className="size-4" /> Refazer entrevista</Button>
    </header>

    <section aria-label="Recomendações do perfil" className="border-l-2 border-track-accent bg-secondary/40 p-5">
      <h2 className="font-semibold">Seu ponto de partida</h2>
      <p className="mt-1 text-sm text-muted-foreground">{profile?.interview_status === "completed" && profile.experience ? "As três primeiras lições foram priorizadas pelas suas respostas. As demais continuam disponíveis logo abaixo." : "Você ainda não concluiu a entrevista. Mostramos uma trilha introdutória; responda quando quiser para personalizar a ordem."}</p>
      {profile?.interview_status !== "completed" && <Button className="mt-3" size="sm" onClick={() => setInterview(true)}>Personalizar meu guia</Button>}
    </section>

    <section aria-label="Mini-aulas" className="space-y-4">
      <div><h2 className="text-xl font-semibold">Sua trilha de aprendizagem</h2><p className="mt-1 text-sm text-muted-foreground">Abra uma lição, faça o exercício e marque como concluída quando praticar.</p></div>
      <div className="space-y-3">{ordered.map((id, index) => <LessonCard key={id} lesson={GUIDE_LESSONS[id]} priority={index < 3} position={index + 1} done={completed.has(id)} saving={savingLesson === id} canSave={!!profile} onToggle={() => void toggleLesson(id)} />)}</div>
    </section>

    {interview && <LearningInterview key={profile?.updated_at ?? "new"} userId={user.id} profile={profile} onClose={() => setInterview(false)} />}
  </div>;
}

function LessonCard({ lesson, priority, position, done, saving, canSave, onToggle }: { lesson: GuideLesson; priority: boolean; position: number; done: boolean; saving: boolean; canSave: boolean; onToggle: () => void }) {
  return <details className={cn("group interactive-card border bg-card", priority && "border-track-accent/60")} open={priority && position === 1}>
    <summary className="flex cursor-pointer list-none items-start gap-3 p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-5">
      <span className="mt-0.5 font-mono text-sm text-track-accent">{String(position).padStart(2, "0")}</span>
      <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2"><span className="font-semibold">{lesson.title}</span>{priority && <Badge variant="secondary">Recomendada</Badge>}{done && <Badge variant="outline" className="border-track-accent text-track-accent"><Check className="size-3" /> Concluída</Badge>}</span><span className="mt-1 block text-sm text-muted-foreground">{lesson.subtitle}</span></span>
      <ChevronDown className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
    </summary>
    <div className="space-y-5 border-t px-4 py-5 sm:px-5">
      <div className="max-w-3xl space-y-3">{lesson.explanation.map((paragraph) => <p key={paragraph} className="text-sm leading-relaxed text-muted-foreground">{paragraph}</p>)}</div>
      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-lg bg-secondary/50 p-4"><h3 className="text-sm font-semibold">Exemplo concreto</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{lesson.example}</p></section>
        <section className="rounded-lg border border-dashed p-4"><h3 className="text-sm font-semibold">Pequeno exercício</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{lesson.exercise}</p></section>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t pt-4">
        {lesson.actions.map((action) => <GuideActionButton key={action.label} action={action} />)}
        <Button className="ml-auto" size="sm" variant={done ? "ghost" : "default"} disabled={!canSave || saving} onClick={onToggle}>{done ? <Circle className="size-4" /> : <CheckCircle2 className="size-4" />}{saving ? "Salvando…" : done ? "Marcar como não concluída" : "Marcar como concluída"}</Button>
      </div>
    </div>
  </details>;
}

function GuideActionButton({ action }: { action: GuideAction }) {
  if (action.kind === "quick-log") return <Button size="sm" variant="outline" onClick={openQuickLog}><BookOpenCheck className="size-4" />{action.label}</Button>;
  return <Button size="sm" variant="outline" asChild><Link to={action.to}>{action.label}</Link></Button>;
}
