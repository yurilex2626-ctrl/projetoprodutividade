import { useEffect, useMemo, useState } from 'react';
import { Activity, ArrowDownRight, ArrowUpRight, Check, CheckCircle2, Circle, Clock3, Filter, Flame, Pause, Pencil, Play, Plus, RotateCcw, Search, Target, Trash2, X } from 'lucide-react';

type Goal = { id: number; title: string; category: string; time: string; priority: 'Alta' | 'Média' | 'Baixa'; done: boolean; duration?: number; tags?: string[] };
type CompletionRecord = { goalId: number; title: string; date: string };
const HISTORY_KEY = 'klayver-productivity-completions';
const localDateKey = (date = new Date()) => { const y = date.getFullYear(); const m = String(date.getMonth() + 1).padStart(2, '0'); const d = String(date.getDate()).padStart(2, '0'); return `${y}-${m}-${d}`; };
const seed: Goal[] = [
  { id: 1, title: 'Planejar as prioridades da semana', category: 'Planejamento', time: '09:00', priority: 'Alta', done: true },
  { id: 2, title: 'Finalizar apresentação do projeto', category: 'Trabalho', time: '10:30', priority: 'Alta', done: false },
  { id: 3, title: 'Responder e organizar e-mails', category: 'Rotina', time: '13:00', priority: 'Média', done: false },
  { id: 4, title: 'Estudar por 45 minutos', category: 'Desenvolvimento', time: '15:00', priority: 'Média', done: false },
  { id: 5, title: 'Revisar resultados do dia', category: 'Planejamento', time: '17:30', priority: 'Baixa', done: false },
];
const filters = ['Todas', 'A fazer', 'Concluídas'];

const STORAGE_KEY = 'klayver-productivity-goals';

export default function App() {
  const [goals, setGoals] = useState<Goal[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) as Goal[] : seed;
    } catch { return seed; }
  });
  const [history, setHistory] = useState<CompletionRecord[]>(() => { try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]') as CompletionRecord[]; } catch { return []; } });
  const [filter, setFilter] = useState('Todas');
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<Goal['priority']>('Média');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [category, setCategory] = useState('Pessoal');
  const [time, setTime] = useState('');
  const [duration, setDuration] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [sortBy, setSortBy] = useState('time');
  const [liveTime, setLiveTime] = useState(() => new Date());
  const [focusMinutes, setFocusMinutes] = useState(25);
  const [breakMinutes, setBreakMinutes] = useState(5);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  useEffect(() => {
    const timer = window.setInterval(() => setLiveTime(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!timerRunning) return;
    const timer = window.setInterval(() => setSecondsLeft(value => {
      if (value <= 1) {
        setTimerRunning(false);
        setIsBreak(current => !current);
        return (isBreak ? focusMinutes : breakMinutes) * 60;
      }
      return value - 1;
    }), 1000);
    return () => window.clearInterval(timer);
  }, [timerRunning, isBreak, focusMinutes, breakMinutes]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(goals)); } catch { /* armazenamento indisponível */ }
  }, [goals]);
  useEffect(() => { try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history)); } catch { /* armazenamento indisponível */ } }, [history]);
  const done = goals.filter(g => g.done).length;
  const progress = goals.length ? Math.round(done / goals.length * 100) : 0;
  const visible = useMemo(() => goals.filter(g => (filter === 'Todas' || (filter === 'A fazer' ? !g.done : g.done)) && `${g.title} ${g.category} ${(g.tags || []).join(' ')}`.toLowerCase().includes(query.toLowerCase())).sort((a, b) => sortBy === 'priority' ? ['Alta', 'Média', 'Baixa'].indexOf(a.priority) - ['Alta', 'Média', 'Baixa'].indexOf(b.priority) : sortBy === 'duration' ? (a.duration || 0) - (b.duration || 0) : (a.time === 'Sem horário' ? '99:99' : a.time).localeCompare(b.time === 'Sem horário' ? '99:99' : b.time)), [goals, filter, query, sortBy]);
  const todayKey = localDateKey();
  const toggle = (id: number) => setGoals(items => items.map(g => {
    if (g.id !== id) return g;
    const completing = !g.done;
    setHistory(records => completing ? [...records.filter(r => !(r.goalId === id && r.date === todayKey)), { goalId: id, title: g.title, date: todayKey }] : records.filter(r => !(r.goalId === id && r.date === todayKey)));
    return { ...g, done: completing };
  }));
  const openNewGoal = () => { setEditingId(null); setTitle(''); setCategory('Pessoal'); setTime(''); setDuration(''); setTagsInput(''); setPriority('Média'); setShowForm(true); };
  const openEditGoal = (goal: Goal) => { setEditingId(goal.id); setTitle(goal.title); setCategory(goal.category); setTime(goal.time === 'Sem horário' ? '' : goal.time); setDuration(goal.duration ? String(goal.duration) : ''); setTagsInput((goal.tags || []).join(', ')); setPriority(goal.priority); setShowForm(true); };
  const saveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const details = { title: title.trim(), category: category.trim() || 'Pessoal', time: time || 'Sem horário', priority, duration: duration ? Number(duration) : undefined, tags: tagsInput.split(',').map(tag => tag.trim()).filter(Boolean) };
    if (editingId !== null) setGoals(items => items.map(g => g.id === editingId ? { ...g, ...details } : g));
    else setGoals(items => [...items, { id: Date.now(), ...details, done: false }]);
    setShowForm(false); setEditingId(null); setTitle(''); setCategory('Pessoal'); setTime(''); setDuration(''); setTagsInput('');
  };
  const date = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  const level = progress >= 80 ? 'Ritmo excelente' : progress >= 40 ? 'No caminho certo' : 'Hora de começar';
  const timerDisplay = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(secondsLeft % 60).padStart(2, '0')}`;
  const weekDays = Array.from({ length: 7 }, (_, index) => { const day = new Date(); day.setHours(0, 0, 0, 0); day.setDate(day.getDate() - ((day.getDay() + 6) % 7) + index); const key = localDateKey(day); return { key, label: new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(day).replace('.', ''), count: history.filter(record => record.date === key).length }; });
  const todayCompletions = history.filter(record => record.date === todayKey);
  const todayPending = goals.filter(goal => !goal.done);
  const resetTimer = (focus = focusMinutes, rest = breakMinutes) => { setTimerRunning(false); setIsBreak(false); setSecondsLeft(focus * 60); };

  return <main className="page"><aside className="sidebar"><a className="brand" href="#inicio"><span className="brand-mark"><Activity size={19}/></span><span>ritmo<span className="brand-dot">.</span></span></a><div className="nav-label">ESPAÇO DE TRABALHO</div><a className="nav-item active" href="#inicio"><Target size={17}/> Meu dia</a><div className="side-note"><div className="note-icon"><Flame size={18}/></div><strong>Um passo de cada vez.</strong><p>Consistência transforma planos em resultados.</p></div><div className="sidebar-foot"><span className="avatar">K</span><span><strong>Karlos H</strong><small>Seu espaço pessoal</small></span></div></aside>
  <section className="content" id="inicio"><header className="topbar"><span className="breadcrumb">Visão geral <span>/</span> Meu dia</span><div className="header-center-clock" aria-label="Horário atual"><strong>{new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(liveTime)}</strong><span>HORÁRIO LOCAL</span></div><span className="today-pill"><span className="live-dot"/>{date}</span></header>
  <div className="intro"><div><p className="greeting">SEU PAINEL DE PRODUTIVIDADE</p><h1>Bom dia, Karlos H<span className="wave">✳</span></h1><p className="subhead">Um dia bem planejado começa com uma prioridade de cada vez.</p></div><button className="primary-btn" onClick={openNewGoal}><Plus size={17}/> Nova meta</button></div>
  <div className="stats"><article className="stat-card progress-card"><div className="stat-top"><span>Progresso de hoje</span><span className="stat-icon green"><Target size={18}/></span></div><div className="progress-row"><strong>{progress}<small>%</small></strong><span className="trend"><ArrowUpRight size={14}/>{done} de {goals.length} concluídas</span></div><div className="progress-track"><span style={{ width: `${progress}%` }}/></div><div className="stat-foot"><span>{level}</span><span>{goals.length - done} metas restantes</span></div></article>
  <article className="stat-card"><div className="stat-top"><span>Metas planejadas</span><span className="stat-icon lavender"><Target size={18}/></span></div><div className="stat-number">{goals.length}<small> para hoje</small></div><div className="stat-foot"><span>Seu plano do dia</span><span className="quiet">Atualizado agora</span></div></article>
  <article className="stat-card"><div className="stat-top"><span>Metas concluídas</span><span className="stat-icon amber"><CheckCircle2 size={18}/></span></div><div className="stat-number">{done}<small> de {goals.length}</small></div><div className="stat-foot"><span className="completion"><ArrowUpRight size={14}/> Continue nesse ritmo</span><span className="quiet">Hoje</span></div></article></div>
  <section className="focus-panel"><div className="focus-heading"><span className="stat-icon green"><Clock3 size={18}/></span><div><h2>Tempo de foco</h2><p>{isBreak ? 'Pausa em andamento — respire e recarregue.' : 'Uma sessão de cada vez, sem distrações.'}</p></div><span className={`timer-state ${timerRunning ? 'running' : ''}`}>{timerRunning ? 'EM ANDAMENTO' : 'PRONTO'}</span></div><div className="focus-controls"><strong className="timer-display" aria-live="polite">{timerDisplay}</strong><div className="timer-buttons"><button className="primary-btn" onClick={() => setTimerRunning(value => !value)}>{timerRunning ? <Pause size={16}/> : <Play size={16}/>} {timerRunning ? 'Pausar' : 'Iniciar foco'}</button><button className="timer-reset" aria-label="Reiniciar sessão" title="Reiniciar sessão" onClick={() => resetTimer()}><RotateCcw size={16}/></button></div><div className="timer-settings"><label>Foco<select value={focusMinutes} onChange={e => { const value = Number(e.target.value); setFocusMinutes(value); if (!isBreak) resetTimer(value, breakMinutes); }}><option value={25}>25 min</option><option value={50}>50 min</option></select></label><label>Pausa<select value={breakMinutes} onChange={e => { const value = Number(e.target.value); setBreakMinutes(value); if (isBreak) setSecondsLeft(value * 60); }}><option value={5}>5 min</option><option value={10}>10 min</option><option value={15}>15 min</option></select></label></div></div></section>
  <section className="review-grid"><article className="history-panel"><div className="panel-heading"><div><h2>Seu ritmo nesta semana</h2><p>{weekDays.reduce((sum, day) => sum + day.count, 0)} metas concluídas desde segunda-feira</p></div><span className="stat-icon green"><Activity size={18}/></span></div><div className="week-chart">{weekDays.map(day => <div className="week-day" key={day.key}><span className="week-count">{day.count || '·'}</span><div className="week-bar-track"><span style={{ height: `${Math.max(day.count ? 16 : 4, Math.min(day.count * 22, 100))}%` }}/></div><span className="week-label">{day.label}</span></div>)}</div></article><article className="history-panel day-review"><div className="panel-heading"><div><h2>Revisão de hoje</h2><p>{todayCompletions.length} concluídas · {todayPending.length} pendentes</p></div><span className="stat-icon amber"><CheckCircle2 size={18}/></span></div><div className="review-lists"><div><strong>Feitas</strong>{todayCompletions.length ? todayCompletions.map((record, index) => <span className="review-item completed-item" key={`${record.date}-${record.goalId}-${index}`}><Check size={13}/>{record.title}</span>) : <span className="review-empty">As conclusões de hoje aparecerão aqui.</span>}</div><div><strong>Para retomar</strong>{todayPending.length ? todayPending.map(goal => <span className="review-item" key={goal.id}><Circle size={12}/>{goal.title}</span>) : <span className="review-empty">Tudo concluído por hoje.</span>}</div></div></article></section>
  <div className="work-grid"><section className="goals-panel"><div className="panel-heading"><div><h2>Suas metas</h2><p>Transforme o que planejou em feito.</p></div><span className="count-badge">{goals.length}</span></div><div className="toolbar"><div className="tabs">{filters.map(item => <button key={item} className={filter === item ? 'tab selected' : 'tab'} onClick={() => setFilter(item)}>{item}{item === 'Concluídas' && <span>{done}</span>}</button>)}</div><label className="sort-control">Ordenar<select aria-label="Ordenar metas" value={sortBy} onChange={e => setSortBy(e.target.value)}><option value="time">Horário</option><option value="priority">Prioridade</option><option value="duration">Duração</option></select></label><label className="search"><Search size={15}/><input aria-label="Buscar metas" placeholder="Buscar meta" value={query} onChange={e => setQuery(e.target.value)}/></label></div>
  <div className="goal-list">{visible.map(goal => <article className={`goal ${goal.done ? 'is-done' : ''}`} key={goal.id}><button className="check-btn" aria-label={goal.done ? 'Marcar como pendente' : 'Concluir meta'} onClick={() => toggle(goal.id)}>{goal.done ? <Check size={15}/> : <Circle size={19}/>}</button><div className="goal-main"><strong>{goal.title}</strong><div className="goal-meta"><span>{goal.category}</span><span className="meta-sep"/><span><Clock3 size={13}/>{goal.time}</span>{goal.duration && <><span className="meta-sep"/><span><Clock3 size={13}/>{goal.duration} min</span></>}{(goal.tags || []).map(tag => <span className="goal-tag" key={tag}>{tag}</span>)}</div></div><span className={`priority ${goal.priority.toLowerCase()}`}>{goal.priority}</span><div className="goal-actions"><button type="button" aria-label={`Editar ${goal.title}`} title="Editar meta" onClick={() => openEditGoal(goal)}><Pencil size={14}/></button><button type="button" aria-label={`Excluir ${goal.title}`} title="Excluir meta" onClick={() => setGoals(items => items.filter(item => item.id !== goal.id))}><Trash2 size={14}/></button></div></article>)}{visible.length === 0 && <div className="empty"><Filter size={19}/><strong>Nenhuma meta por aqui</strong><span>Tente outro filtro ou adicione uma meta ao seu dia.</span></div>}</div><button className="add-inline" onClick={openNewGoal}><Plus size={16}/> Adicionar uma meta</button></section>
  <aside className="insight-panel"><div className="insight-top"><span className="insight-symbol"><Activity size={18}/></span><span className="insight-tag">SEU RITMO</span></div><h3>{level}</h3><p>{progress >= 80 ? 'Você está construindo um dia muito produtivo. Mantenha esse foco!' : progress >= 40 ? 'Você já avançou bem. Siga no seu ritmo e finalize a próxima meta.' : 'Comece pela tarefa mais importante. Pequenos avanços contam.'}</p><div className="insight-divider"/><div className="insight-metric"><div><span>Conclusão do dia</span><strong>{progress}%</strong></div><div className="mini-track"><span style={{ width: `${progress}%` }}/></div></div><div className="focus-tip"><span className="tip-icon"><Flame size={16}/></span><span><strong>{goals.some(g => !g.done && g.priority === 'Alta') ? 'Próxima prioridade' : 'Dica de foco'}</strong><small>{goals.find(g => !g.done && g.priority === 'Alta')?.title ?? 'Escolha uma meta e dedique toda sua atenção a ela.'}</small></span></div></aside></div>
  <footer className="footer"><span>Seu progresso é feito de pequenas conquistas.</span><span><ArrowDownRight size={14}/> Um dia de cada vez</span></footer></section>
  {showForm && <div className="modal-backdrop" onClick={() => setShowForm(false)}><form className="modal" onSubmit={saveGoal} onClick={e => e.stopPropagation()}><button className="close" type="button" aria-label="Fechar" onClick={() => setShowForm(false)}><X size={18}/></button><span className="modal-icon"><Target size={20}/></span><h2>{editingId !== null ? 'Editar meta' : 'Adicionar meta'}</h2><p>Defina algo importante para realizar hoje.</p><label className="field-label" htmlFor="goal-title">Qual é a sua meta?</label><input id="goal-title" className="text-field" autoFocus placeholder="Ex.: concluir proposta do projeto" value={title} onChange={e => setTitle(e.target.value)} required/><label className="field-label" htmlFor="category">Categoria</label><input id="category" className="text-field" placeholder="Ex.: Trabalho" value={category} onChange={e => setCategory(e.target.value)}/><label className="field-label" htmlFor="goal-time">Horário (opcional)</label><input id="goal-time" type="time" className="text-field" value={time} onChange={e => setTime(e.target.value)}/><label className="field-label" htmlFor="goal-duration">Duração estimada (minutos)</label><input id="goal-duration" type="number" min="1" max="1440" className="text-field" placeholder="Ex.: 30" value={duration} onChange={e => setDuration(e.target.value)}/><label className="field-label" htmlFor="goal-tags">Etiquetas (separadas por vírgula)</label><input id="goal-tags" className="text-field" placeholder="Ex.: urgente, estudo" value={tagsInput} onChange={e => setTagsInput(e.target.value)}/><label className="field-label" htmlFor="priority">Prioridade</label><select id="priority" className="text-field" value={priority} onChange={e => setPriority(e.target.value as Goal['priority'])}><option>Alta</option><option>Média</option><option>Baixa</option></select><div className="modal-actions"><button className="cancel-btn" type="button" onClick={() => setShowForm(false)}>Cancelar</button><button className="primary-btn" type="submit">{editingId !== null ? <Check size={16}/> : <Plus size={16}/>} {editingId !== null ? 'Salvar alterações' : 'Adicionar meta'}</button></div></form></div>}</main>;
}
