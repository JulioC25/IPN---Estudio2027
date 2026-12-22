import { useEffect, useMemo, useState } from 'react';
import {
  Copy,
  Download,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { OFFICIAL_SUBJECTS, STUDY_AREAS } from '../data/planData';
import {
  buildEmptyAreaProgress,
  formatShortDateEs,
  formatTimer,
  generateTrackingCsv,
  generateUpdatePrompt,
  getStatusLabel,
  todayIso,
} from '../lib/studyUtils';
import {
  type AreaProgress,
  type SimulacroRecord,
  type SimulacroType,
  type SubjectKey,
} from '../types/study';

interface SimulacrosViewProps {
  simulacros: SimulacroRecord[];
  areaProgress: Record<string, AreaProgress>;
  isSignedIn: boolean;
  onSaveSimulacro: (record: Omit<SimulacroRecord, 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onDeleteSimulacro: (simId: string) => Promise<void>;
  onOpenArea: (areaId: string) => void;
  onRequireSignIn: () => void;
}

const TIMER_PRESETS: { id: SimulacroType; label: string; minutes: number; items: number }[] = [
  { id: 'diagnostico', label: 'Diagnóstico (140 / 3 h)', minutes: 180, items: 140 },
  { id: 'completo', label: 'Completo (140 / 3 h)', minutes: 180, items: 140 },
  { id: 'parcial', label: 'Parcial (45 / 58 min)', minutes: 58, items: 45 },
  { id: 'mini', label: 'Mini (14 / 18 min)', minutes: 18, items: 14 },
];

export function SimulacrosView({
  simulacros,
  areaProgress,
  isSignedIn,
  onSaveSimulacro,
  onDeleteSimulacro,
  onOpenArea,
  onRequireSignIn,
}: SimulacrosViewProps) {
  // Cronómetro
  const [presetId, setPresetId] = useState<SimulacroType>('completo');
  const currentPreset = TIMER_PRESETS.find((p) => p.id === presetId) || TIMER_PRESETS[1];
  const [secondsLeft, setSecondsLeft] = useState(currentPreset.minutes * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const handleSelectPreset = (type: SimulacroType) => {
    const found = TIMER_PRESETS.find((p) => p.id === type);
    if (!found) return;
    setPresetId(type);
    setRunning(false);
    setSecondsLeft(found.minutes * 60);
  };

  // Formulario de nuevo registro
  const [showForm, setShowForm] = useState(false);
  const [simType, setSimType] = useState<SimulacroType>('diagnostico');
  const [simTitle, setSimTitle] = useState('Diagnóstico 2-ene (pares)');
  const [simDate, setSimDate] = useState(todayIso());
  const [simDuration, setSimDuration] = useState(180);
  const [simItems, setSimItems] = useState(140);
  const [scores, setScores] = useState<Partial<Record<SubjectKey, number>>>({});
  const [simNotes, setSimNotes] = useState('');
  const [savingSim, setSavingSim] = useState(false);

  // Filtros de la tabla de seguimiento (Sección 10)
  const [statusFilter, setStatusFilter] = useState<'todos' | 'pendiente' | 'en_curso' | 'dominada'>('todos');
  const [promptAreaId, setPromptAreaId] = useState('A01.1');
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);

  const computedTotalFromSubjects = useMemo(
    () =>
      Object.values(scores).reduce(
        (acc, val) => acc + (typeof val === 'number' && !Number.isNaN(val) ? val : 0),
        0,
      ),
    [scores],
  );

  const handleCreateSimulacro = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }
    setSavingSim(true);
    try {
      const id = `sim_${Date.now()}`;
      const totalItems = Math.max(1, Math.min(200, Math.round(simItems)));
      const totalCorrect = Math.min(totalItems, Math.max(0, Math.round(computedTotalFromSubjects)));
      await onSaveSimulacro({
        id,
        type: simType,
        title: simTitle.trim() || 'Simulacro IPN',
        date: simDate,
        durationMinutes: Math.max(1, Math.min(300, Math.round(simDuration))),
        totalItems,
        totalCorrect,
        scoresBySubject: scores,
        notes: simNotes,
      });
      setShowForm(false);
      setScores({});
      setSimNotes('');
    } finally {
      setSavingSim(false);
    }
  };

  const handleDownloadCsv = () => {
    const csv = generateTrackingCsv(STUDY_AREAS, areaProgress);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `seguimiento-ipn-2027-${todayIso()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyPrompt = async () => {
    const text = generateUpdatePrompt(STUDY_AREAS, areaProgress, promptAreaId);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsg('Prompt copiado al portapapeles.');
    } catch {
      setCopiedMsg('Selecciona y copia el texto manualmente.');
    }
    window.setTimeout(() => setCopiedMsg(null), 2500);
  };

  const filteredAreas = STUDY_AREAS.filter((area) => {
    const st = areaProgress[area.id]?.status || 'pendiente';
    if (statusFilter === 'todos') return true;
    return st === statusFilter;
  });

  const latestSim = simulacros[0];

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#647084] mb-1">
            Evaluación y seguimiento · Proporción oficial 37/20/20/17/17/10/10/9
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1A1F2B]">
            Simulacros y tabla de seguimiento
          </h1>
          <p className="text-sm text-[#4E5869] mt-1">
            Regla de oro del PDF: contesta siempre los 140 reactivos y trabaja únicamente con hojas blancas, lápiz, goma y sacapuntas.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!isSignedIn) {
              onRequireSignIn();
              return;
            }
            setShowForm((prev) => !prev);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#6C1D45] hover:bg-[#541536] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Registrar simulacro
        </button>
      </div>

      {/* Cronómetro de examen */}
      <section className="bg-white border border-[#E2E6EC] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-3">
          <p className="text-xs font-medium text-[#647084]">
            Cronómetro de práctica (~77 s por reactivo)
          </p>
          <div className="flex flex-wrap gap-1 p-1 bg-[#F0F2F6] rounded-lg w-fit">
            {TIMER_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectPreset(p.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  presetId === p.id
                    ? 'bg-white text-[#1A1F2B] shadow-xs'
                    : 'text-[#4E5869] hover:text-[#1A1F2B]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-[#647084]">
            Diagnóstico 2-ene: usa reactivos pares y deja los impares para práctica posterior. Sin calculadora.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="font-mono text-4xl sm:text-5xl font-semibold text-[#1A1F2B] tabular-nums min-w-[170px] text-left lg:text-right">
            {formatTimer(secondsLeft)}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRunning((prev) => !prev)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1D5B9E] hover:bg-[#174980] rounded-lg transition-colors cursor-pointer"
            >
              {running ? (
                <>
                  <Pause className="w-4 h-4" aria-hidden="true" />
                  Pausar
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" aria-hidden="true" />
                  Iniciar
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setSecondsLeft(currentPreset.minutes * 60);
              }}
              className="p-2 text-[#4E5869] hover:text-[#1A1F2B] bg-[#F0F2F6] hover:bg-[#E2E6EC] rounded-lg transition-colors cursor-pointer"
              aria-label="Reiniciar cronómetro"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Formulario desplegable de registro */}
      {showForm && (
        <form
          onSubmit={handleCreateSimulacro}
          className="bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-5"
        >
          <h2 className="text-lg font-semibold text-[#1A1F2B]">
            Nuevo registro de simulacro
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="sim-type" className="block text-xs font-medium text-[#4E5869] mb-1">
                Tipo
              </label>
              <select
                id="sim-type"
                value={simType}
                onChange={(e) => {
                  const t = e.target.value as SimulacroType;
                  setSimType(t);
                  const preset = TIMER_PRESETS.find((p) => p.id === t);
                  if (preset) {
                    setSimItems(preset.items);
                    setSimDuration(preset.minutes);
                  }
                }}
                className="w-full px-3 py-2 text-sm bg-[#F7F8FA] border border-[#E2E6EC] rounded-lg"
              >
                <option value="diagnostico">Diagnóstico</option>
                <option value="parcial">Parcial acumulativo</option>
                <option value="completo">Simulacro completo</option>
                <option value="mini">Mini simulacro</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="sim-title" className="block text-xs font-medium text-[#4E5869] mb-1">
                Título
              </label>
              <input
                id="sim-title"
                type="text"
                required
                maxLength={120}
                value={simTitle}
                onChange={(e) => setSimTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F7F8FA] border border-[#E2E6EC] rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="sim-date" className="block text-xs font-medium text-[#4E5869] mb-1">
                Fecha
              </label>
              <input
                id="sim-date"
                type="date"
                required
                value={simDate}
                onChange={(e) => setSimDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F7F8FA] border border-[#E2E6EC] rounded-lg"
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#4E5869] mb-2">
              Aciertos por materia (total calculado:{' '}
              <span className="font-mono font-semibold text-[#1A1F2B]">
                {computedTotalFromSubjects}/{simItems}
              </span>
              )
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {OFFICIAL_SUBJECTS.map((sub) => (
                <div key={sub.key}>
                  <label
                    htmlFor={`score-${sub.key}`}
                    className="block text-xs text-[#647084] mb-1"
                  >
                    {sub.shortLabel} (máx. {sub.itemCount})
                  </label>
                  <input
                    id={`score-${sub.key}`}
                    type="number"
                    min={0}
                    max={sub.itemCount}
                    value={scores[sub.key] ?? ''}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setScores((prev) => ({
                        ...prev,
                        [sub.key]: raw === '' ? undefined : Math.max(0, Math.min(sub.itemCount, Number(raw))),
                      }));
                    }}
                    placeholder="0"
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F7F8FA] border border-[#E2E6EC] rounded-lg"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="sim-notes" className="block text-xs font-medium text-[#4E5869] mb-1">
                Observaciones y áreas a reforzar
              </label>
              <input
                id="sim-notes"
                type="text"
                maxLength={1500}
                value={simNotes}
                onChange={(e) => setSimNotes(e.target.value)}
                placeholder="Ej. Faltó tiempo en Cálculo integral; mejorar pH en Química..."
                className="w-full px-3 py-2 text-sm bg-[#F7F8FA] border border-[#E2E6EC] rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="sim-items" className="block text-xs font-medium text-[#4E5869] mb-1">
                Total de reactivos del intento
              </label>
              <input
                id="sim-items"
                type="number"
                min={1}
                max={200}
                value={simItems}
                onChange={(e) => setSimItems(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F7F8FA] border border-[#E2E6EC] rounded-lg"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-sm font-medium text-[#4E5869] hover:text-[#1A1F2B] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={savingSim}
              className="px-4 py-2 text-sm font-medium text-white bg-[#6C1D45] hover:bg-[#541536] disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {savingSim ? 'Guardando...' : 'Guardar simulacro'}
            </button>
          </div>
        </form>
      )}

      {/* Desglose por materia del último simulacro + historial */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#1A1F2B]">
              Desempeño por materia
            </h2>
            {latestSim && (
              <span className="text-xs font-mono tabular-nums text-[#647084]">
                {latestSim.title} · {latestSim.totalCorrect}/{latestSim.totalItems}
              </span>
            )}
          </div>

          {!latestSim ? (
            <p className="text-sm text-[#4E5869] py-6">
              Aún no hay simulacros registrados. Realiza tu diagnóstico el 2 de enero (o cuando estés listo) y captura los aciertos para activar las recomendaciones automáticas de reasignación de horas (&gt;70% hacia &lt;50%).
            </p>
          ) : (
            <div className="space-y-3">
              {OFFICIAL_SUBJECTS.map((sub) => {
                const raw = latestSim.scoresBySubject[sub.key];
                const hasScore = typeof raw === 'number';
                const pct = hasScore ? Math.round((raw / sub.itemCount) * 100) : 0;
                const barClass =
                  !hasScore
                    ? 'bg-[#E2E6EC]'
                    : pct > 70
                      ? 'bg-[#0F766E]'
                      : pct < 50
                        ? 'bg-[#B45309]'
                        : 'bg-[#1D5B9E]';
                const noteLabel = !hasScore
                  ? 'Sin dato'
                  : pct > 70
                    ? 'Sólida (>70%)'
                    : pct < 50
                      ? 'Reforzar (<50%)'
                      : 'En progreso';

                return (
                  <div key={sub.key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#1A1F2B]">{sub.label}</span>
                      <span className="font-mono tabular-nums text-[#4E5869]">
                        {hasScore ? `${raw}/${sub.itemCount} (${pct}%)` : `—/${sub.itemCount}`} · {noteLabel}
                      </span>
                    </div>
                    <div className="h-2 w-full bg-[#F0F2F6] rounded-full overflow-hidden">
                      <div
                        className={`h-full ${barClass} origin-left transition-transform duration-200`}
                        style={{ transform: `scaleX(${Math.max(hasScore ? 0.02 : 0, pct / 100)})` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#1A1F2B]">
            Historial de simulacros ({simulacros.length})
          </h2>
          {simulacros.length === 0 ? (
            <p className="text-sm text-[#647084] py-4">
              Tus diagnósticos, parciales y simulacros completos aparecerán aquí.
            </p>
          ) : (
            <div className="divide-y divide-[#E2E6EC]">
              {simulacros.map((s) => (
                <div key={s.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#1A1F2B] truncate">{s.title}</p>
                    <p className="text-xs text-[#647084] font-mono tabular-nums mt-0.5">
                      {formatShortDateEs(s.date)} · {s.totalCorrect}/{s.totalItems} (
                      {Math.round((s.totalCorrect / s.totalItems) * 100)}%) · {s.durationMinutes} min
                    </p>
                    {s.notes && (
                      <p className="text-xs text-[#4E5869] mt-1">{s.notes}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteSimulacro(s.id)}
                    aria-label={`Eliminar ${s.title}`}
                    className="p-1.5 text-[#647084] hover:text-[#B45309] rounded-md hover:bg-[#FEF5E7] transition-colors shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Tabla de seguimiento completa (Sección 10 del PDF) */}
      <section className="bg-white border border-[#E2E6EC] rounded-xl overflow-hidden">
        <div className="p-5 border-b border-[#E2E6EC] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-[#1A1F2B]">
              Tabla de seguimiento (Sección 10 del plan)
            </h2>
            <p className="text-xs text-[#647084] mt-0.5">
              Estados: pendiente / en curso / dominada · Haz clic en cualquier área para editarla.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-[#F0F2F6] rounded-lg">
              {(['todos', 'pendiente', 'en_curso', 'dominada'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setStatusFilter(f)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                    statusFilter === f
                      ? 'bg-white text-[#1A1F2B] shadow-xs'
                      : 'text-[#4E5869] hover:text-[#1A1F2B]'
                  }`}
                >
                  {f === 'todos' ? 'Todas' : f === 'en_curso' ? 'En curso' : f === 'dominada' ? 'Dominadas' : 'Pendientes'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1D5B9E] bg-[#EDF4FB] hover:bg-[#DCEAF7] rounded-lg whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Exportar CSV
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-[#F7F8FA] border-b border-[#E2E6EC] text-xs font-semibold text-[#4E5869]">
                <th className="py-2.5 px-4">ID</th>
                <th className="py-2.5 px-3">Área</th>
                <th className="py-2.5 px-3 text-right">Horas</th>
                <th className="py-2.5 px-3">Estado</th>
                <th className="py-2.5 px-3">Inicio</th>
                <th className="py-2.5 px-3">Últ. repaso</th>
                <th className="py-2.5 px-3">Próx. repaso</th>
                <th className="py-2.5 px-3 text-center">Conf.</th>
                <th className="py-2.5 px-4 text-right">Puntaje</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E6EC] text-sm">
              {filteredAreas.map((area) => {
                const p = areaProgress[area.id] || buildEmptyAreaProgress(area.id);
                return (
                  <tr
                    key={area.id}
                    onClick={() => onOpenArea(area.id)}
                    className="hover:bg-[#F7F8FA] cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-4 font-mono text-xs font-semibold text-[#6C1D45]">
                      {area.id}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-[#1A1F2B]">{area.name}</td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-xs text-right text-[#4E5869]">
                      {area.hours}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-[#4E5869]">
                      <span
                        className={
                          p.status === 'dominada'
                            ? 'font-semibold text-[#0F766E]'
                            : p.status === 'en_curso'
                              ? 'font-semibold text-[#1D5B9E]'
                              : ''
                        }
                      >
                        {getStatusLabel(p.status)}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-xs text-[#647084]">
                      {p.startDate ? formatShortDateEs(p.startDate) : '—'}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-xs text-[#647084]">
                      {p.lastReviewDate ? formatShortDateEs(p.lastReviewDate) : '—'}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-xs text-[#647084]">
                      {p.nextReviewDate ? formatShortDateEs(p.nextReviewDate) : '—'}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-xs text-center text-[#1A1F2B]">
                      {p.confidence > 0 ? `${p.confidence}/5` : '—'}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-xs text-right text-[#1A1F2B]">
                      {p.practiceTotal > 0 ? `${p.practiceCorrect}/${p.practiceTotal}` : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Generador de Prompt de actualización (Sección 12 del PDF) */}
      <section className="bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#1A1F2B]">
              Prompt para actualizar tu plan (Sección 12)
            </h2>
            <p className="text-xs text-[#647084]">
              Genera el resumen listo para copiar con tu tabla actual y el área que acabas de estudiar.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <select
              value={promptAreaId}
              onChange={(e) => setPromptAreaId(e.target.value)}
              aria-label="Seleccionar área para el prompt"
              className="px-3 py-1.5 text-xs font-mono bg-[#F7F8FA] border border-[#E2E6EC] rounded-lg"
            >
              {STUDY_AREAS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.id}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#1D5B9E] hover:bg-[#174980] rounded-lg whitespace-nowrap cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              Copiar texto
            </button>
          </div>
        </div>
        <pre className="text-xs font-mono text-[#4E5869] bg-[#F7F8FA] border border-[#E2E6EC] rounded-lg p-4 overflow-x-auto leading-relaxed whitespace-pre-wrap">
          {generateUpdatePrompt(STUDY_AREAS, areaProgress, promptAreaId)}
        </pre>
        {copiedMsg && (
          <p className="text-xs font-medium text-[#0F766E]">{copiedMsg}</p>
        )}
      </section>
    </div>
  );
}
