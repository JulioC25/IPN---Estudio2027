import { useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, Flag } from 'lucide-react';
import { CALENDAR_WEEKS } from '../data/planData';
import { DEFAULT_EXAM_DATE, getCurrentPlanWeek, todayIso } from '../lib/studyUtils';
import { type CalendarCheck, type DaySlot } from '../types/study';

interface CalendarViewProps {
  calendarChecks: Record<number, CalendarCheck>;
  targetExamDate: string;
  isSignedIn: boolean;
  onToggleDay: (weekNumber: number, slot: DaySlot) => Promise<void>;
  onUpdateExamDate: (newDate: string) => Promise<void>;
  onOpenArea: (areaId: string) => void;
  onRequireSignIn: () => void;
}

type WeekFilter = 'todas' | 'hitos' | 'refuerzo' | 'feriados';

const DAY_LABELS: { slot: DaySlot; short: string; full: string }[] = [
  { slot: 'mon', short: 'L', full: 'Lunes' },
  { slot: 'tue', short: 'M', full: 'Martes' },
  { slot: 'wed', short: 'Mi', full: 'Miércoles' },
  { slot: 'thu', short: 'J', full: 'Jueves' },
  { slot: 'fri', short: 'V', full: 'Viernes' },
  { slot: 'sat', short: 'Sáb', full: 'Sábado' },
];

export function CalendarView({
  calendarChecks,
  targetExamDate,
  isSignedIn,
  onToggleDay,
  onUpdateExamDate,
  onOpenArea,
  onRequireSignIn,
}: CalendarViewProps) {
  const [filter, setFilter] = useState<WeekFilter>('todas');
  const [dateInput, setDateInput] = useState(targetExamDate || DEFAULT_EXAM_DATE);
  const [dateSaved, setDateSaved] = useState(false);

  useEffect(() => {
    setDateInput(targetExamDate || DEFAULT_EXAM_DATE);
  }, [targetExamDate]);

  const currentWeek = getCurrentPlanWeek(CALENDAR_WEEKS, todayIso());

  const filteredWeeks = CALENDAR_WEEKS.filter((w) => {
    if (filter === 'hitos') return w.milestoneType !== 'repaso' && w.milestoneType !== 'descanso';
    if (filter === 'refuerzo') return Boolean(w.isBufferWeek);
    if (filter === 'feriados') return Boolean(w.isHolidayWeek);
    return true;
  });

  const totalSlots = CALENDAR_WEEKS.reduce((acc, w) => acc + w.availableDays.length, 0);
  const completedSlots = CALENDAR_WEEKS.reduce((acc, w) => {
    const ch = calendarChecks[w.weekNumber];
    if (!ch) return acc;
    const valid = ch.completedSlots.filter((s) => w.availableDays.includes(s)).length;
    const sat = w.availableDays.includes('sat') && ch.saturdayDone && !ch.completedSlots.includes('sat') ? 1 : 0;
    return acc + valid + sat;
  }, 0);

  const handleSaveExamDate = async () => {
    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateInput)) return;
    await onUpdateExamDate(dateInput);
    setDateSaved(true);
    window.setTimeout(() => setDateSaved(false), 2500);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#647084] mb-1">
            Calendario de 25 semanas · Inicia lunes 21-dic-2026
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1A1F2B]">
            Ruta semanal hasta el examen
          </h1>
          <p className="text-sm text-[#4E5869] mt-1 max-w-[65ch]">
            Lunes a jueves: STEM (1 h/día, primeros 10 min con tarjetas). Viernes: Comunicación, Inglés e Historia. Sábado: repaso y cada 4.º sábado parcial acumulativo. Domingo libre.
          </p>
        </div>

        <div className="bg-white border border-[#E2E6EC] rounded-xl px-4 py-3 flex flex-wrap items-center gap-3 shrink-0">
          <div>
            <label htmlFor="exam-date" className="block text-[11px] font-medium text-[#647084]">
              Fecha de examen (Documento B)
            </label>
            <input
              id="exam-date"
              type="date"
              value={dateInput}
              onChange={(e) => setDateInput(e.target.value)}
              className="mt-0.5 text-sm font-mono tabular-nums text-[#1A1F2B] bg-transparent outline-none"
            />
          </div>
          <button
            type="button"
            onClick={handleSaveExamDate}
            className="px-3 py-1.5 text-xs font-medium text-[#1D5B9E] bg-[#EDF4FB] hover:bg-[#DCEAF7] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {dateSaved ? 'Guardado' : 'Actualizar fecha'}
          </button>
        </div>
      </div>

      {/* Progreso de sesiones y filtros */}
      <div className="bg-white border border-[#E2E6EC] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <CalendarDays className="w-5 h-5 text-[#6C1D45] shrink-0" aria-hidden="true" />
          <div className="text-sm">
            <span className="font-semibold text-[#1A1F2B] font-mono tabular-nums">
              {completedSlots} / {totalSlots}
            </span>{' '}
            <span className="text-[#4E5869]">sesiones registradas ·</span>{' '}
            <span className="text-[#647084]">Semana actual: {currentWeek.weekNumber}</span>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F0F2F6] rounded-lg overflow-x-auto">
          {(
            [
              { id: 'todas', label: 'Todas (25)' },
              { id: 'hitos', label: 'Parciales y simulacros' },
              { id: 'refuerzo', label: 'Holgura (Sem. 21–23)' },
              { id: 'feriados', label: 'Feriados' },
            ] as { id: WeekFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab.id
                  ? 'bg-white text-[#1A1F2B] shadow-xs'
                  : 'text-[#4E5869] hover:text-[#1A1F2B]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tabla semanal interactiva */}
      <div className="bg-white border border-[#E2E6EC] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-[#E2E6EC] bg-[#F7F8FA] text-xs font-semibold text-[#4E5869]">
                <th className="py-3 px-4 w-20">Sem</th>
                <th className="py-3 px-3 w-24">Inicia</th>
                <th className="py-3 px-3">Lun–Jue (STEM)</th>
                <th className="py-3 px-3 w-40">Viernes</th>
                <th className="py-3 px-3 w-56">Hito del sábado</th>
                <th className="py-3 px-4 w-64">Check de sesiones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E6EC] text-sm">
              {filteredWeeks.map((week) => {
                const check = calendarChecks[week.weekNumber];
                const isCurrent = week.weekNumber === currentWeek.weekNumber;
                const doneCount = week.availableDays.filter((s) =>
                  s === 'sat'
                    ? Boolean(check?.saturdayDone || check?.completedSlots.includes('sat'))
                    : Boolean(check?.completedSlots.includes(s)),
                ).length;
                const allDone = doneCount === week.availableDays.length;

                return (
                  <tr
                    key={week.weekNumber}
                    className={
                      isCurrent
                        ? 'bg-[#F8EEF3]/50'
                        : allDone
                          ? 'bg-[#EBF7F5]/35'
                          : 'hover:bg-[#F7F8FA]/70'
                    }
                  >
                    <td className="py-3 px-4 font-mono tabular-nums font-semibold text-[#1A1F2B]">
                      <div className="flex items-center gap-1.5">
                        {allDone && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#0F766E] shrink-0" aria-hidden="true" />
                        )}
                        <span>{week.weekNumber}</span>
                        {isCurrent && (
                          <span className="text-[11px] font-sans font-semibold text-[#6C1D45]">
                            · Hoy
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-xs text-[#4E5869]">
                      {week.startLabel}
                    </td>
                    <td className="py-3 px-3 text-[#1A1F2B]">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className={week.isFinalWeek ? 'font-semibold' : ''}>
                          {week.stemPlan}
                        </span>
                        {week.areaIds.slice(0, 2).map((aid) => (
                          <button
                            key={aid}
                            type="button"
                            onClick={() => onOpenArea(aid)}
                            className="text-xs font-mono text-[#1D5B9E] hover:underline cursor-pointer"
                          >
                            Ir a {aid}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs text-[#4E5869]">
                      {week.fridayPlan}
                    </td>
                    <td className="py-3 px-3 text-xs">
                      <span
                        className={`inline-flex items-center gap-1.5 ${
                          week.milestoneType === 'diagnostico' || week.milestoneType === 'simulacro'
                            ? 'font-semibold text-[#6C1D45]'
                            : week.milestoneType === 'parcial'
                              ? 'font-semibold text-[#1D5B9E]'
                              : 'text-[#4E5869]'
                        }`}
                      >
                        {(week.milestoneType === 'diagnostico' ||
                          week.milestoneType === 'parcial' ||
                          week.milestoneType === 'simulacro') && (
                          <Flag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        )}
                        {week.saturdayMilestone}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        {DAY_LABELS.map(({ slot, short, full }) => {
                          const available = week.availableDays.includes(slot);
                          if (!available) {
                            return (
                              <span
                                key={slot}
                                title={week.dayNotes?.[slot] || 'No aplica'}
                                className="w-8 h-8 rounded-md border border-dashed border-[#E2E6EC] text-[11px] text-[#CBD2DC] flex items-center justify-center select-none"
                              >
                                —
                              </span>
                            );
                          }
                          const isDone =
                            slot === 'sat'
                              ? Boolean(check?.saturdayDone || check?.completedSlots.includes('sat'))
                              : Boolean(check?.completedSlots.includes(slot));

                          return (
                            <button
                              key={slot}
                              type="button"
                              title={`${full} · Sem ${week.weekNumber}`}
                              onClick={() => {
                                if (!isSignedIn) {
                                  onRequireSignIn();
                                  return;
                                }
                                onToggleDay(week.weekNumber, slot);
                              }}
                              className={`w-8 h-8 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                                isDone
                                  ? 'bg-[#0F766E] border-[#0F766E] text-white'
                                  : 'bg-[#F7F8FA] border-[#E2E6EC] text-[#4E5869] hover:border-[#6C1D45]'
                              }`}
                            >
                              {short}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Notas del PDF */}
      <div className="bg-white border border-[#E2E6EC] rounded-xl p-5 text-sm text-[#4E5869] flex flex-col sm:flex-row gap-4 justify-between">
        <p>
          <strong className="text-[#1A1F2B]">Holgura (~12%):</strong> Los 11 bloques de refuerzo de las semanas 21–23 son tu colchón. Si te atrasas, úsalos primero antes de duplicar horas.
        </p>
        <p>
          <strong className="text-[#1A1F2B]">Feriados excluidos:</strong> 24-dic, 25-dic, 1-ene y 2-abr no cuentan como sesión de estudio.
        </p>
      </div>
    </div>
  );
}
