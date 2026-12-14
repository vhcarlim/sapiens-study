import { StudyLink, studyLabel } from "@/components/StudyLink";
import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, ChevronDown, Route, Search, TowerControl } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { competencyRoadmap, type CityState } from "@/lib/contexts/progression";

export function CompetencyRoadmap({ state, onPreview }: { state: CityState; onPreview: (id: string) => void }) {
  const [open, setOpen] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "review" | "mastered">("all");
  const roadmap = useMemo(() => competencyRoadmap(state), [state]);
  const rows = roadmap.filter((r) => r.name.toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR")) && (filter === "all" || (filter === "review" ? r.needsReview : r.mastery >= 100)));

  return <section className="mt-6 border-t border-border pt-5" aria-label="Roteiro por competências">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Button variant="ghost" className="h-auto min-w-0 px-0 text-left" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="competency-roadmap">
        <Route className="size-5 shrink-0 text-track-accent" /><h3 className="break-words font-serif text-xl">Roteiro por competências</h3><ChevronDown className={`size-4 shrink-0 transition-transform ${open ? "" : "-rotate-90"}`} />
      </Button>
      <span className="text-sm text-muted-foreground">{roadmap.filter((r) => r.mastery >= 100).length}/{roadmap.length} no marco de 100%</span>
    </div>
    {open && <div id="competency-roadmap" className="mt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1" role="group" aria-label="Filtrar competências">{([["all", "Todas"], ["review", "Revisão pendente"], ["mastered", "Marco de 100%"]] as const).map(([value, label]) => <Button key={value} variant={filter === value ? "secondary" : "ghost"} size="sm" aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</Button>)}</div>
        <div className="relative w-full sm:w-64"><Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" /><Input className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar competência" aria-label="Buscar competência no roteiro" /></div>
      </div>
      <ol className="mt-4 divide-y divide-border">
        {rows.map((row, index) => <li key={row.id} className="min-w-0 py-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1"><div className="flex items-start gap-3"><span className="shrink-0 font-mono text-sm text-track-accent">{String(index + 1).padStart(2, "0")}</span><div className="min-w-0"><h4 className="break-words font-semibold">{row.name}</h4><p className="mt-1 text-sm text-muted-foreground">{row.needsReview ? "Prioridade: recuperar retenção" : row.mastery >= 100 ? "Manter o conhecimento vivo" : row.mastery === 0 ? "Começar pelos tópicos do edital" : "Praticar e consolidar na revisão"}</p></div></div></div>
            <span className="font-mono text-sm text-track-accent">{row.mastery}%{row.nextMilestone != null ? ` → ${row.nextMilestone}%` : " · marco alcançado"}</span>
          </div>
          <ol className="my-4 grid grid-cols-5 gap-2" aria-label={`Marcos de domínio: ${row.name}`}>
            {row.milestones.map((milestone) => <li key={milestone.goal} className={`border-t-2 pt-2 ${milestone.reached ? "border-track-accent text-track-accent" : milestone.goal === row.nextMilestone ? "border-primary text-foreground" : "border-border text-muted-foreground"}`}><span className="flex items-center gap-1 font-mono text-xs">{milestone.reached && <Check className="size-3 shrink-0" aria-label="Alcançado" />}{milestone.goal}%</span><span className="mt-1 block text-xs">{milestone.reached ? "Alcançado" : milestone.goal === row.nextMilestone ? "Próximo" : "Adiante"}</span></li>)}
          </ol>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm">{row.action === "review" ? <Link to="/review">Revisar <ArrowRight className="size-4" /></Link> : <StudyLink skill={row.id} topic={row.topic}>{studyLabel("Estudar")} <ArrowRight className="size-4" /></StudyLink>}</Button>
            <Button variant="outline" size="sm" onClick={() => onPreview(row.id)}><TowerControl className="size-4" />Ver próxima torre</Button>
          </div>
          {row.topics.length > 0 && <details className="mt-4 group"><summary className="flex cursor-pointer list-none items-center gap-2 text-sm text-muted-foreground"><ChevronDown className="size-4 transition-transform group-open:rotate-180" />{row.topics.length} tópicos do edital</summary><ul className="mt-2 space-y-1 border-l border-border pl-3">{row.topics.map((topic, n) => <li key={`${topic}-${n}`}><Button asChild size="sm" variant="ghost" className="h-auto w-full justify-between whitespace-normal py-2 text-left"><StudyLink skill={row.id} topic={topic}><span className="min-w-0 break-words">{topic}</span><ArrowRight className="size-4 shrink-0" /></StudyLink></Button></li>)}</ul></details>}
        </li>)}
      </ol>
      {!rows.length && <p className="py-5 text-sm text-muted-foreground">{!roadmap.length ? "Adicione competências para iniciar seu roteiro." : "Nenhuma competência neste filtro."}</p>}
      {!roadmap.length && <Button asChild size="sm"><Link to="/skills">Adicionar competências <ArrowRight className="size-4" /></Link></Button>}
      <p className="mt-3 text-xs text-muted-foreground">Marcos acompanham o domínio avaliado nas revisões, não a conclusão individual dos tópicos. Não há bloqueios nem prazo estimado.</p>
    </div>}
  </section>;
}