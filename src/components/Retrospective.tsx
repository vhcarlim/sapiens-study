import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Award, BookOpen, CalendarDays, Download, Flame, Loader2, Sparkles, Trophy } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { buildRecap, recapPeriod, type Recap, type RecapPeriod } from '@/lib/contexts/progression';
import { recapQuery } from '@/lib/retrospective-data';
import { fmtMinutes } from '@/lib/data';
import { studyDay } from '@/lib/study-day';
import { toast } from 'sonner';

const number = (n: number) => n.toLocaleString('pt-BR');
const months = Array.from({ length: 12 }, (_, i) => new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' }).format(new Date(`2026-${String(i + 1).padStart(2, '0')}-01T12:00:00Z`)));

export function Retrospective({ userId, trackId, scopeName, now }: { userId: string; trackId: string | null; scopeName: string; now: Date }) {
  const [open, setOpen] = useState(false);
  return <Dialog open={open} onOpenChange={setOpen}>
    <Button variant="outline" size="sm" disabled={!userId} onClick={() => setOpen(true)}><Sparkles className="size-4" /> Retrospectiva</Button>
    <DialogContent className="max-h-[92dvh] w-[calc(100%-1rem)] max-w-3xl overflow-y-auto rounded-2xl p-4 sm:p-7">
      <DialogHeader className="pr-6 text-left">
        <DialogTitle className="flex items-center gap-2 font-serif text-2xl"><Sparkles className="size-5 text-primary" /> Retrospectiva Sapiens</DialogTitle>
        <DialogDescription>Seu esforço merece ser reconhecido. {scopeName} · sem consumo de IA.</DialogDescription>
      </DialogHeader>
      {open && <RecapContent userId={userId} trackId={trackId} now={now} />}
    </DialogContent>
  </Dialog>;
}

function RecapContent({ userId, trackId, now }: { userId: string; trackId: string | null; now: Date }) {
  const today = studyDay(now);
  const [year, setYear] = useState(Number(today.slice(0, 4)));
  const [kind, setKind] = useState('month');
  const [month, setMonth] = useState(Number(today.slice(5, 7)));
  const [view, setView] = useState('card');
  const [slide, setSlide] = useState(0);
  const period = useMemo(() => recapPeriod(year, kind === 'year' ? null : month, now), [year, month, kind, now]);
  const query = useQuery(recapQuery(userId, trackId, period));
  const recap = useMemo(() => query.data ? buildRecap(query.data.acts, query.data.rounds, query.data.subjects, period) : null, [query.data, period]);
  const reset = () => setSlide(0);
  return <div className="space-y-5">
    <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-muted/40 p-3">
      <Tabs value={kind} onValueChange={v => { setKind(v); reset(); }}><TabsList aria-label="Tipo de retrospectiva"><TabsTrigger value="month">Mensal</TabsTrigger><TabsTrigger value="year">Anual</TabsTrigger></TabsList></Tabs>
      <label className="min-w-24 text-xs text-muted-foreground">Ano
        <select aria-label="Ano da retrospectiva" value={year} onChange={e => { setYear(Number(e.target.value)); reset(); }} className="mt-1 block w-24 rounded-md border bg-background px-3 py-2 text-sm text-foreground">
          {Array.from({ length: Number(today.slice(0, 4)) - 1999 }, (_, i) => Number(today.slice(0, 4)) - i).map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </label>
      {kind === 'month' && <label className="min-w-32 flex-1 text-xs text-muted-foreground">Mês
        <select aria-label="Mês da retrospectiva" value={period.month ?? month} onChange={e => { setMonth(Number(e.target.value)); reset(); }} className="mt-1 block w-full rounded-md border bg-background px-3 py-2 text-sm text-foreground">
          {months.map((m, i) => <option key={m} value={i + 1} disabled={period.year === Number(today.slice(0, 4)) && i + 1 > Number(today.slice(5, 7))}>{m}</option>)}
        </select>
      </label>}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><p className="font-semibold capitalize">{period.label}</p><p className="text-xs text-muted-foreground">{period.partial ? `Em andamento · parcial até ${period.until.split('-').reverse().join('/')}` : 'Período concluído'} · horário de São Paulo</p></div>
      <Tabs value={view} onValueChange={v => { setView(v); reset(); }}><TabsList aria-label="Visualização da retrospectiva"><TabsTrigger value="card">Visão rápida</TabsTrigger><TabsTrigger value="stories">Apresentação</TabsTrigger></TabsList></Tabs>
    </div>
    {query.isPending ? <div role="status" className="flex min-h-72 items-center justify-center gap-2 text-muted-foreground"><Loader2 className="size-5 animate-spin motion-reduce:animate-none" /> Reunindo suas conquistas…</div>
      : query.isError ? <div role="alert" className="rounded-xl border p-6"><p>Não foi possível reunir todos os registros. Nenhum total incompleto será exibido.</p><Button variant="outline" className="mt-3" onClick={() => void query.refetch()}>Tentar novamente</Button></div>
      : recap && <>
        {!recap.hasRecords ? <div className="rounded-2xl border border-dashed p-8 text-center"><BookOpen className="mx-auto mb-4 size-10 text-primary" /><h2 className="font-serif text-2xl">{recap.title}</h2><p className="mt-3 text-muted-foreground">Não há atividades aprovadas nem revisões neste período. Escolha outro mês ou ano para reencontrar suas conquistas.</p></div>
          : view === 'card' ? <SummaryCard recap={recap} /> : <Stories recap={recap} slide={slide} setSlide={setSlide} />}
        {recap.hasRecords && <RecapExport recap={recap} period={period} />}
        <p className="text-xs leading-relaxed text-muted-foreground">Somente atividades aprovadas e revisões concluídas. Questões contam apenas nos registros com material “Questões”. A sequência considera dias consecutivos com registros neste período, sem protetores. Não estimamos acertos ou domínio histórico.</p>
      </>}
  </div>;
}

function SummaryCard({ recap }: { recap: Recap }) {
  const metrics = [
    { label: 'tempo dedicado', value: fmtMinutes(recap.minutes), icon: BookOpen },
    { label: 'questões registradas', value: number(recap.questions), icon: Trophy },
    { label: 'dias de dedicação', value: number(recap.days), icon: CalendarDays },
    { label: 'XP conquistado', value: number(recap.xp), icon: Sparkles },
  ];
  return <section className="relative overflow-hidden rounded-2xl border bg-linear-to-br from-primary/15 via-card to-card p-5 sm:p-7" aria-label="Resumo da retrospectiva">
    <div className="pointer-events-none absolute -right-10 -top-10 size-52 rounded-full border border-primary/15" aria-hidden="true" />
    <p className="mb-3 font-mono text-xs tracking-widest text-primary">SAPIENS STUDY · SUA JORNADA</p>
    <h2 className="relative max-w-lg font-serif text-3xl leading-tight sm:text-4xl">{recap.title}</h2>
    <p className="mt-3 text-sm text-muted-foreground">Não é sobre correr mais que os outros. É sobre continuar construindo o seu caminho.</p>
    <div className="my-6 grid grid-cols-2 gap-3">{metrics.map(({ label, value, icon: Icon }) => <div key={label} className="min-w-0 rounded-xl border bg-background/70 p-4"><Icon className="mb-2 size-5 text-primary" /><p className="break-words font-mono text-2xl font-bold sm:text-3xl">{value}</p><p className="mt-1 text-xs text-muted-foreground">{label}</p></div>)}</div>
    <div className="flex flex-wrap gap-2"><span className="inline-flex items-center gap-2 rounded-full border bg-background/70 px-3 py-2 text-xs"><Flame className="size-4 text-primary" /> Melhor sequência: {recap.longestStreak} {recap.longestStreak === 1 ? 'dia' : 'dias'}</span><span className="inline-flex items-center gap-2 rounded-full border bg-background/70 px-3 py-2 text-xs"><Award className="size-4 text-primary" /> {recap.reviews} revisões · {recap.summaries} resumos</span></div>
    {recap.topSkills.length > 0 && <div className="mt-6 border-t pt-4"><h3 className="text-sm font-semibold">Competências que receberam sua dedicação</h3><ol className="mt-3 space-y-2">{recap.topSkills.slice(0, 3).map((s, i) => <li key={s.name} className="flex items-baseline justify-between gap-3 text-sm"><span className="min-w-0 break-words"><span className="mr-2 font-mono text-primary">0{i + 1}</span>{s.name}</span><span className="shrink-0 font-mono text-muted-foreground">{fmtMinutes(s.minutes)}</span></li>)}</ol><p className="mt-2 text-xs text-muted-foreground">Tempo das atividades vinculadas; uma atividade pode envolver várias competências.</p></div>}
  </section>;
}

function Stories({ recap, slide, setSlide }: { recap: Recap; slide: number; setSlide: (n: number) => void }) {
  const slides = [
    { icon: BookOpen, eyebrow: 'VOCÊ INVESTIU EM SI', value: fmtMinutes(recap.minutes), title: 'de tempo dedicado', detail: `${recap.activities} atividades aprovadas. Cada registro é uma parte do caminho que você construiu.` },
    { icon: Flame, eyebrow: 'O PODER DE CONTINUAR', value: number(recap.days), title: 'dias de dedicação', detail: `Sua maior sequência neste período foi de ${recap.longestStreak} ${recap.longestStreak === 1 ? 'dia' : 'dias'} consecutivos.` },
    { icon: Trophy, eyebrow: 'CONHECIMENTO EM MOVIMENTO', value: number(recap.questions), title: 'questões registradas', detail: `${recap.reviews} revisões concluídas e ${recap.summaries} resumos registrados. Aprender também é revisitar.` },
    { icon: Sparkles, eyebrow: 'SEU ESFORÇO TEM VALOR', value: `${number(recap.xp)} XP`, title: recap.title, detail: 'Essa conquista é sua. Não há comparação com outros estudantes: apenas reconhecimento do seu percurso.' },
  ];
  const current = slides[slide] ?? slides[0]!;
  const Icon = current.icon;
  return <section aria-label="Apresentação da retrospectiva" className="space-y-4" onKeyDown={e => { if (e.key === 'ArrowRight') { e.preventDefault(); setSlide(Math.min(slides.length - 1, slide + 1)); } if (e.key === 'ArrowLeft') { e.preventDefault(); setSlide(Math.max(0, slide - 1)); } }}>
    <div className="flex gap-2" aria-hidden="true">{slides.map((s, i) => <div key={s.eyebrow} className={`h-1 flex-1 rounded-full ${i <= slide ? 'bg-primary' : 'bg-muted'}`} />)}</div>
    <div key={slide} aria-live="polite" aria-atomic="true" className="flex min-h-80 flex-col items-center justify-center rounded-2xl border bg-linear-to-br from-primary/15 to-card p-6 text-center motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300">
      <Icon className="mb-5 size-12 text-primary" /><p className="font-mono text-xs tracking-widest text-primary">{current.eyebrow}</p><p className="my-4 break-words font-serif text-5xl sm:text-6xl">{current.value}</p><h2 className="font-serif text-2xl">{current.title}</h2><p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">{current.detail}</p>
    </div>
    <div className="flex items-center justify-between gap-2"><Button variant="outline" size="sm" disabled={slide === 0} onClick={() => setSlide(slide - 1)} aria-label="Slide anterior"><ArrowLeft className="size-4" /> Anterior</Button><p className="text-xs text-muted-foreground">{slide + 1} / {slides.length}</p><Button size="sm" disabled={slide === slides.length - 1} onClick={() => setSlide(slide + 1)} aria-label="Próximo slide">Próximo <ArrowRight className="size-4" /></Button></div>
    <p className="text-center text-xs text-muted-foreground">No seu ritmo: use os botões ou as setas do teclado.</p>
  </section>;
}

function RecapExport({ recap, period }: { recap: Recap; period: RecapPeriod }) {
  const [file, setFile] = useState<Blob | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    setFile(null); setFailed(false);
    const canvas = document.createElement('canvas');
    canvas.width = 1080; canvas.height = 1350;
    const ctx = canvas.getContext('2d');
    if (!ctx) { setFailed(true); return; }
    const styles = getComputedStyle(document.documentElement);
    ctx.fillStyle = styles.getPropertyValue('--background').trim(); ctx.fillRect(0, 0, 1080, 1350);
    ctx.strokeStyle = styles.getPropertyValue('--primary').trim(); ctx.lineWidth = 2;
    for (const r of [160, 200, 240]) { ctx.beginPath(); ctx.arc(1020, 50, r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = styles.getPropertyValue('--primary').trim(); ctx.font = '24px monospace'; ctx.fillText('SAPIENS STUDY / RETROSPECTIVA', 70, 105);
    ctx.fillStyle = styles.getPropertyValue('--foreground').trim(); ctx.font = 'bold 60px Georgia'; ctx.fillText('O seu esforço', 70, 225); ctx.fillText('merece ser celebrado.', 70, 300);
    ctx.font = '30px sans-serif'; ctx.fillText(`${period.label}${period.partial ? ` · até ${period.until.split('-').reverse().join('/')}` : ''}`, 70, 370);
    const metrics = [[fmtMinutes(recap.minutes), 'TEMPO DEDICADO'], [number(recap.questions), 'QUESTÕES REGISTRADAS'], [number(recap.days), 'DIAS DE DEDICAÇÃO'], [number(recap.xp), 'XP CONQUISTADO']];
    metrics.forEach(([value, label], i) => { const x = i % 2 === 0 ? 70 : 565, y = i < 2 ? 560 : 780; ctx.fillStyle = styles.getPropertyValue('--primary').trim(); ctx.font = 'bold 64px monospace'; ctx.fillText(value ?? '', x, y, 450); ctx.fillStyle = styles.getPropertyValue('--foreground').trim(); ctx.font = '21px sans-serif'; ctx.fillText(label ?? '', x, y + 52); });
    ctx.font = '28px sans-serif'; ctx.fillText(`Melhor sequência: ${recap.longestStreak} dias`, 70, 990); ctx.fillText(`${recap.reviews} revisões · ${recap.summaries} resumos`, 70, 1040);
    ctx.strokeStyle = styles.getPropertyValue('--primary').trim(); ctx.beginPath(); ctx.moveTo(70, 1130); ctx.lineTo(1010, 1130); ctx.stroke();
    ctx.font = '26px Georgia'; ctx.fillText('Cada dia conta. Continue construindo seu caminho.', 70, 1190);
    ctx.font = '20px sans-serif'; ctx.fillText('sapiens-study.lovable.app · conhecimento para todos', 70, 1260);
    try { canvas.toBlob(blob => { if (active) { setFile(blob); setFailed(!blob); } }, 'image/png'); } catch { setFailed(true); }
    return () => { active = false; };
  }, [recap, period]);
  const download = async () => {
    if (!file) return;
    const name = `sapiens-retrospectiva-${period.start.slice(0, period.month === null ? 4 : 7)}.png`;
    const image = new File([file], name, { type: 'image/png' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [image] })) {
      try { await navigator.share({ files: [image], title: 'Minha Retrospectiva Sapiens' }); return; } catch (error) { if ((error as DOMException).name === 'AbortError') return; }
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a'); a.href = url; a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    toast.success('Cartão pronto para salvar.');
  };
  return <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3"><p className="max-w-sm text-xs text-muted-foreground">Compartilhe só suas conquistas. O cartão não inclui nome, e-mail, trilha ou competências.</p><Button variant="outline" disabled={!file || failed} onClick={() => void download()}><Download className="size-4" /> {failed ? 'Imagem indisponível' : file ? 'Baixar cartão PNG' : 'Preparando cartão…'}</Button></div>;
}
