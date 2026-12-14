import { StudyLink, studyLabel } from "@/components/StudyLink";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { ClientOnly, Link } from "@tanstack/react-router";
import { ArrowRight, ChevronDown, Eye, Flag, Focus, Leaf, Maximize2, Minimize2, Minus, Moon, Plus, RotateCcw, Settings2, Sun, Trees, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CompetencyRoadmap } from "./CompetencyRoadmap";
import { CITADEL_STAGES, DEFAULT_CITY_PREFERENCES, cityGoals, parseCityPreferences, previewCity, type CityGoal, type CityPreferences, type CityPreview, type CityState, type CityDistrict } from "@/lib/contexts/progression";

const CityCanvas = lazy(() => import("./CityCanvas"));
const SHORTCUTS: [CityDistrict, string][] = [["geral", "Geral"], ["cidadela", "Cidadela"], ["materias", "Matérias"], ["arena", "Arena"], ["revisoes", "Jardim"], ["farol", "Farol"]];
const MODES: [CityPreview, string][] = [["today", "Hoje"], ["next", "Próximos marcos"], ["horizon", "Horizonte completo"]];

function GoalAction({ goal }: { goal: CityGoal }) {
  if (goal.action === "arena") return <Button asChild size="sm"><StudyLink skill={goal.skillId} topic={goal.topic}>{studyLabel("Estudar agora")} <ArrowRight className="size-4" /></StudyLink></Button>;
  const to = goal.action === "review" ? "/review" : goal.action === "skills" ? "/skills" : "/plano";
  return <Button asChild size="sm"><Link to={to}>{goal.action === "review" ? "Fazer revisão" : goal.action === "skills" ? "Adicionar matérias" : "Abrir plano"}<ArrowRight className="size-4" /></Link></Button>;
}

export function CityCard({ state, storageKey, global = false }: { state: CityState; storageKey: string | null; global?: boolean }) {
  const [open, setOpen] = useState(true);
  const [full, setFull] = useState(false);
  const [visible, setVisible] = useState(false);
  const [target, setTarget] = useState<CityDistrict>("geral");
  const [towerId, setTowerId] = useState("");
  const [zoom, setZoom] = useState(1);
  const [night, setNight] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [mode, setMode] = useState<CityPreview>("today");
  const [customize, setCustomize] = useState(false);
  const [prefs, setPrefs] = useState<CityPreferences>({ ...DEFAULT_CITY_PREFERENCES });
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const expandButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!storageKey) return;
    try { setPrefs(parseCityPreferences(localStorage.getItem(storageKey))); } catch { setPrefs({ ...DEFAULT_CITY_PREFERENCES }); }
    setLoadedKey(storageKey);
  }, [storageKey]);
  useEffect(() => {
    if (!storageKey || loadedKey !== storageKey) return;
    try { localStorage.setItem(storageKey, JSON.stringify(prefs)); } catch { /* private/storage-full browsers still work */ }
  }, [storageKey, loadedKey, prefs]);
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setNight(root.classList.contains("dark")); sync();
    const mo = new MutationObserver(sync); mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const motion = () => setReduced(mq.matches); motion(); mq.addEventListener("change", motion);
    return () => { mo.disconnect(); mq.removeEventListener("change", motion); };
  }, []);
  useEffect(() => {
    if (!open || visible) return;
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setVisible(true); io.disconnect(); } }, { rootMargin: "200px" });
    if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, [open, visible]);
  useEffect(() => {
    if (!full) return;
    const old = document.body.style.overflow; document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFull(false);
      if (e.key === "Tab" && box.current) {
        const controls = Array.from(box.current.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],input,[role="combobox"], [role="switch"]'));
        const first = controls[0], last = controls[controls.length - 1];
        if (e.shiftKey && document.activeElement === first && last) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last && first) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener("keydown", k);
    return () => { document.body.style.overflow = old; window.removeEventListener("keydown", k); expandButton.current?.focus(); };
  }, [full]);

  const scene = useMemo(() => previewCity(state, mode), [state, mode]);
  const goals = useMemo(() => cityGoals(state), [state]);
  const tower = state.towers.find((t) => t.id === towerId) ?? [...state.towers].sort((a, b) => a.mastery - b.mastery)[0];
  const shownGoals = target === "geral" ? goals : target === "materias" && tower ? cityGoals({ ...state, towers: [tower] }).filter((g) => g.district === "materias") : goals.filter((g) => g.district === target);
  const select = (d: CityDistrict, id?: string) => { setTarget(d); if (id) setTowerId(id); };
  const change = <K extends keyof CityPreferences>(key: K, value: CityPreferences[K]) => setPrefs((p) => ({ ...p, [key]: value }));
  const status = target === "cidadela" ? `${state.citadel.name} · nível ${state.citadel.level}` : target === "arena" ? `${state.arena.items} questões registradas · etapa ${state.arena.tier + 1}/4` : target === "revisoes" ? `${state.garden.reviewed} matérias revisadas · ${state.garden.overdue} pedindo atenção` : target === "farol" ? state.lighthouse.days == null ? "Defina a data da prova na edição da trilha." : state.lighthouse.days < 0 ? "A data da prova já passou." : `Faltam ${state.lighthouse.days} dias para a prova.` : target === "materias" ? `${state.towers.length} torres · domínio medido nas revisões` : `${state.citadel.name} · ${state.towers.length} matérias · ${state.arena.items} questões`;

  return <section className="border-y border-border py-5" aria-label="Cidade Sapiens">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Button variant="ghost" className="h-auto min-w-0 justify-start px-0 text-left" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <Trees className="size-5 shrink-0 text-track-accent" /><span className="break-words font-serif text-xl">{prefs.name}</span><ChevronDown className={`size-4 shrink-0 transition-transform ${open ? "" : "-rotate-90"}`} />
      </Button>
      {open && <div className="flex gap-1">
        <Button size="sm" variant={customize ? "secondary" : "ghost"} onClick={() => setCustomize((v) => !v)} aria-expanded={customize}><Settings2 className="size-4" /> Personalizar</Button>
        <Button ref={expandButton} size="icon" variant="ghost" title="Tela cheia" aria-label="Abrir cidade em tela cheia" onClick={() => setFull(true)}><Maximize2 className="size-4" /></Button>
      </div>}
    </div>
    {open && <div ref={box} role={full ? "dialog" : undefined} aria-modal={full ? true : undefined} aria-label={full ? "Cidade Sapiens em tela cheia" : undefined} className={full ? "fixed inset-0 z-50 overflow-y-auto bg-background p-4 sm:p-6" : "mt-4"}>
      {full && <div className="mb-4 flex items-center justify-between"><h2 className="font-serif text-xl">{prefs.name}</h2><Button ref={closeButton} variant="secondary" size="sm" onClick={() => setFull(false)}><Minimize2 className="size-4" /> Sair</Button></div>}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex max-w-full flex-wrap gap-1" role="group" aria-label="Evolução da cidade">{MODES.map(([value, label]) => <Button key={value} size="sm" variant={mode === value ? "default" : "ghost"} aria-pressed={mode === value} onClick={() => setMode(value)}>{value !== "today" && <Eye className="size-3.5" />}{label}</Button>)}</div>
        <span className="font-mono text-xs text-muted-foreground">{mode === "today" ? "PROGRESSO REAL" : "PRÉVIA · SEM ALTERAR SEU PROGRESSO"}</span>
      </div>
      {customize && <div className="mb-4 grid gap-4 border-y border-border py-4 sm:grid-cols-2 lg:grid-cols-3">
        <div><Label htmlFor="city-name">Nome da sua cidade</Label><Input id="city-name" className="mt-2" maxLength={48} value={prefs.name} onChange={(e) => change("name", e.target.value)} onBlur={() => { if (!prefs.name.trim()) change("name", "Cidade Sapiens"); }} /></div>
        <div><Label>Identidade</Label><div className="mt-2 flex flex-wrap gap-1">{([["classic", "Clássica"], ["coastal", "Litorânea"], ["botanical", "Botânica"]] as const).map(([v, l]) => <Button key={v} size="sm" variant={prefs.style === v ? "secondary" : "ghost"} aria-pressed={prefs.style === v} onClick={() => change("style", v)}><span className={`size-3 rounded-full city-swatch-${v}`} />{l}</Button>)}</div></div>
        <div><Label>Vegetação</Label><div className="mt-2 flex gap-1"><Button size="sm" variant={prefs.greenery === "balanced" ? "secondary" : "ghost"} aria-pressed={prefs.greenery === "balanced"} onClick={() => change("greenery", "balanced")}><Leaf className="size-4" /> Equilibrada</Button><Button size="sm" variant={prefs.greenery === "lush" ? "secondary" : "ghost"} aria-pressed={prefs.greenery === "lush"} onClick={() => change("greenery", "lush")}><Trees className="size-4" /> Exuberante</Button></div></div>
        <div className="flex items-center justify-between gap-3"><Label htmlFor="city-labels">Nomes dos distritos</Label><Switch id="city-labels" checked={prefs.labels} onCheckedChange={(v) => change("labels", v)} /></div>
        <div className="flex items-center justify-between gap-3"><Label htmlFor="city-orbit">Passeio automático</Label><Switch id="city-orbit" checked={prefs.orbit && !reduced} disabled={reduced} onCheckedChange={(v) => change("orbit", v)} /></div>
        <div className="flex items-center justify-between gap-3"><Label htmlFor="city-particles">Partículas</Label><Switch id="city-particles" checked={prefs.particles && !reduced} disabled={reduced} onCheckedChange={(v) => change("particles", v)} /></div>
        <p className="text-xs text-muted-foreground sm:col-span-2">Aparência salva neste navegador, separada por trilha. A vegetação decorativa não altera o domínio.</p>
        <Button size="sm" variant="ghost" onClick={() => setPrefs({ ...DEFAULT_CITY_PREFERENCES })}><RotateCcw className="size-4" /> Restaurar aparência</Button>
      </div>}
      <div className={full ? "relative h-[55vh] min-h-[22rem] overflow-hidden rounded-lg" : "relative h-[25rem] overflow-hidden rounded-lg sm:h-[32rem]"}>
        <ClientOnly fallback={<div className="h-full animate-pulse bg-muted" />}>
          {visible && <Suspense fallback={<div className="grid h-full place-items-center text-sm text-muted-foreground">Erguendo a cidade…</div>}><CityCanvas state={scene} night={night} preferences={prefs} target={target} zoom={zoom} reduced={reduced} onSelect={select} /></Suspense>}
        </ClientOnly>
        {mode !== "today" && <div className="absolute left-3 top-3 rounded border border-border bg-background/90 px-3 py-2 text-sm"><span className="font-semibold">{mode === "next" ? "Seu próximo capítulo" : "Sua cidade no auge"}</span><p className="mt-1 text-xs text-muted-foreground">{mode === "next" ? "Um marco adiante em cada distrito" : "Nível 9+ · 500+ questões · domínio de 100%"}</p></div>}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex flex-wrap gap-1" role="group" aria-label="Distritos">{SHORTCUTS.map(([d, l]) => <Button key={d} size="sm" variant={target === d ? "secondary" : "ghost"} aria-pressed={target === d} onClick={() => select(d)}>{l}</Button>)}</div>
        <div className="flex gap-1">
          <Button size="icon" variant="ghost" title="Aproximar" aria-label="Aproximar" onClick={() => setZoom((z) => Math.min(2.5, z * 1.25))}><Plus className="size-4" /></Button>
          <Button size="icon" variant="ghost" title="Afastar" aria-label="Afastar" onClick={() => setZoom((z) => Math.max(0.6, z / 1.25))}><Minus className="size-4" /></Button>
          <Button size="icon" variant="ghost" title="Vista inicial" aria-label="Restaurar vista" onClick={() => { setTarget("geral"); setZoom(1); }}><Focus className="size-4" /></Button>
          <Button size="icon" variant="ghost" title={night ? "Dia" : "Noite"} aria-label={night ? "Dia" : "Noite"} onClick={() => setNight((v) => !v)}>{night ? <Sun className="size-4" /> : <Moon className="size-4" />}</Button>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{global ? "Panorama de todas as trilhas" : "Próximas obras"}</h3><p className="text-sm text-muted-foreground">{status}</p></div>
      {target === "materias" && tower && <div className="mt-3 flex flex-wrap items-center gap-3">
        <Select value={tower.id} onValueChange={setTowerId}><SelectTrigger className="w-full sm:w-72" aria-label="Torre da matéria"><SelectValue /></SelectTrigger><SelectContent>{state.towers.map((t) => <SelectItem key={t.id} value={t.id}>{t.name} · {t.mastery}%</SelectItem>)}</SelectContent></Select>
        <p className="text-sm">{tower.mastery}% → {Math.min(100, (Math.floor(tower.mastery / 20) + 1) * 20)}% de domínio{tower.needsReview ? " · revisão pendente" : ""}</p>
        {!global && tower.topic && <Button asChild size="sm" variant="outline"><StudyLink skill={tower.id} topic={tower.topic}>{studyLabel("Estudar esta matéria")} <ArrowRight className="size-4" /></StudyLink></Button>}
      </div>}
      {global ? <p className="mt-3 text-sm text-muted-foreground">Selecione “Esta trilha” para ver suas metas de construção e estudar as matérias dela.</p> : <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {shownGoals.map((goal) => <article key={goal.id} className="flex min-w-0 flex-col rounded-lg border border-border p-4">
          <div className="flex items-start justify-between gap-2"><h4 className="break-words font-semibold">{goal.title}</h4><Button size="icon" className="size-7 shrink-0" variant="ghost" title="Ver evolução desta construção" aria-label={`Ver evolução: ${goal.title}`} onClick={() => { setMode("next"); setTarget(goal.district); }}><Eye className="size-4" /></Button></div>
          <p className="mt-2 break-words text-sm text-muted-foreground">{goal.detail}</p>
          <p className="mt-3 flex items-start gap-2 text-sm text-track-accent"><Flag className="mt-0.5 size-4 shrink-0" />{goal.reward}</p>
          <Progress className="mt-3 h-1.5" value={goal.progress} aria-label={goal.reward} />
          <p className="mt-1 text-right font-mono text-xs text-muted-foreground">{goal.current}/{goal.goal} {goal.unit}</p>
          <div className="mt-auto pt-4"><GoalAction goal={goal} /></div>
        </article>)}
        {!shownGoals.length && <p className="py-3 text-sm text-muted-foreground">{target === "farol" ? "O brilho acompanha a data da prova; estudar não muda a contagem." : "Este distrito alcançou seus marcos atuais. Continue consolidando o conhecimento."}</p>}
      </div>}
      {target === "cidadela" && <ol className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5" aria-label="Etapas da cidadela">{CITADEL_STAGES.map((name, i) => <li key={name} className={`border-t-2 pt-2 text-sm ${i <= state.citadel.stage ? "border-track-accent" : "border-border text-muted-foreground"}`}><span className="block font-mono text-xs">NÍVEL {i * 2 + 1}{i === state.citadel.stage ? " · ATUAL" : ""}</span>{name}</li>)}</ol>}
      {!global && <CompetencyRoadmap state={state} onPreview={(id) => { setTowerId(id); setTarget("materias"); setMode("next"); box.current?.scrollIntoView({ behavior: reduced ? "instant" : "smooth", block: "start" }); }} />}
      {mode !== "today" && <div className="mt-4 flex items-start justify-between gap-3 border-t border-border pt-3"><p className="text-sm text-muted-foreground">Prévia dos marcos, não previsão de prazo: o domínio depende das revisões; questões contam após encerrar e registrar a sessão.</p><Button variant="ghost" size="icon" title="Voltar ao progresso real" aria-label="Voltar ao progresso real" onClick={() => setMode("today")}><X className="size-4" /></Button></div>}
    </div>}
  </section>;
}
