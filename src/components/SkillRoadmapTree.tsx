import { StudyLink, studyLabel } from "@/components/StudyLink";
import { Link } from "@tanstack/react-router";
import { Check, Circle, Clock, Flag, Sparkles } from "lucide-react";
import type { RoadmapBlock, TopicStatus } from "@/lib/skill-roadmap";

const STATUS: Record<TopicStatus, { label: string; cls: string; Icon: typeof Check }> = {
  done: { label: "Dominado", cls: "bg-emerald-600 text-white", Icon: Check },
  learning: { label: "Em aprendizado", cls: "bg-violet-600 text-white", Icon: Sparkles },
  review: { label: "A revisar", cls: "bg-amber-500 text-black", Icon: Clock },
  pending: { label: "Pendente", cls: "bg-muted text-muted-foreground", Icon: Circle },
};

function Badge({ status }: { status: TopicStatus }) {
  const { cls, Icon, label } = STATUS[status];
  return <span className={`grid size-5 shrink-0 place-items-center rounded-full ${cls}`} title={label}><Icon className="size-3" aria-label={label} /></span>;
}

export function SkillRoadmapTree({ blocks }: { blocks: RoadmapBlock[] }) {
  if (!blocks.length) return <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">Adicione competências e importe os tópicos do edital para ver sua árvore.</p>;
  let n = 0;
  return (
    <section aria-label="Roadmap em árvore" className="rounded-xl border border-border bg-card/50 p-4 sm:p-6">
      <ul className="mb-6 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground" aria-label="Legenda">
        {(Object.keys(STATUS) as TopicStatus[]).map((s) => <li key={s} className="flex items-center gap-1.5"><Badge status={s} />{STATUS[s].label}</li>)}
        <li className="flex items-center gap-1.5"><Flag className="size-4 text-primary" />Próximo sugerido</li>
      </ul>
      <ol className="relative">
        <span aria-hidden className="absolute bottom-0 left-4 top-0 w-0.5 bg-primary/60 md:left-1/2 md:-translate-x-1/2" />
        {blocks.map((b) => (
          <li key={b.id} className="relative pb-8">
            <h3 className="relative z-10 ml-0 mr-auto w-fit rounded-md border-2 border-foreground bg-primary px-5 py-2 font-semibold text-primary-foreground md:mx-auto">{b.name}</h3>
            <ol className="mt-6 space-y-8">
              {b.skills.map((s) => {
                const left = n++ % 2 === 0;
                return (
                  <li key={s.id} className="relative pl-10 md:grid md:grid-cols-2 md:gap-10 md:pl-0">
                    <span aria-hidden className={`absolute left-4 top-6 h-0.5 w-6 bg-primary/60 md:w-10 ${left ? "md:left-auto md:right-1/2" : "md:left-1/2"}`} />
                    <div className={`min-w-0 ${left ? "" : "md:col-start-2"}`}>
                      <div className="relative z-10 rounded-md border-2 border-foreground px-4 py-3 shadow-[3px_3px_0_0_var(--color-foreground)]" style={{ background: `color-mix(in oklch, ${s.color} 30%, var(--color-card))` }}>
                        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                          <StudyLink skill={s.id} className="min-w-0 break-words text-left font-semibold hover:underline">{s.name}</StudyLink>
                          <span className="font-mono text-xs">{s.done}/{s.total} · {s.mastery}%</span>
                        </div>
                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-background/60"><div className="h-full bg-foreground/70" style={{ width: `${s.total ? (s.done / s.total) * 100 : 0}%` }} /></div>
                      </div>
                      {s.total > 0 && <div className="mt-3 space-y-3 border-l-2 border-dotted border-primary/70 pl-4">
                        {s.groups.map((g, gi) => (
                          <div key={gi} className={g.heading ? "rounded-md border border-border p-2" : ""}>
                            {g.heading && <p className="mb-2 text-center text-xs font-medium">{g.heading}</p>}
                            <ul className="flex flex-wrap gap-2">
                              {g.items.map((t, ti) => (
                                <li key={`${t.topic}-${ti}`} className="min-w-0 max-w-full">
                                  <StudyLink skill={s.id} topic={t.topic} title={`${STATUS[t.status].label}${t.sessions ? ` · ${t.sessions} sessões` : ""} — ${studyLabel("praticar na Arena", "registrar estudo")}`}
                                    className={`flex max-w-full items-center gap-2 rounded-md border-2 bg-card px-3 py-1.5 text-left text-xs transition hover:-translate-y-0.5 hover:border-primary hover:shadow-md focus-visible:outline-2 focus-visible:outline-ring ${t.next ? "border-primary ring-2 ring-primary/40" : "border-foreground/70"}`}>
                                    {t.next && <Flag className="size-3.5 shrink-0 text-primary" aria-label="Próximo sugerido" />}
                                    <span className="min-w-0 break-words">{t.label}</span><Badge status={t.status} />
                                  </StudyLink>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>}
                    </div>
                  </li>
                );
              })}
            </ol>
          </li>
        ))}
        <li className="relative z-10 ml-0 w-fit bg-card px-2 font-serif text-lg md:mx-auto">Dia da prova</li>
      </ol>
    </section>
  );
}
