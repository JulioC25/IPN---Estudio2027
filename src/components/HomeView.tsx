import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  Layers,
  Target,
} from 'lucide-react';
import {
  ADMIN_MILESTONES,
  CALENDAR_WEEKS,
  OFFICIAL_SUBJECTS,
  STUDY_AREAS,
  TOTAL_CONTENT_HOURS,
  TOTAL_EXAM_ITEMS,
} from '../data/planData';
import { FLASHCARDS } from '../data/flashcards';
import {
  computeAdjustmentAdvice,
  DEFAULT_EXAM_DATE,
  diffDaysIso,
  formatShortDateEs,
  getCurrentPlanWeek,
  getTodayDaySlot,
  todayIso,
} from '../lib/studyUtils';
import {
  type AppView,
  type AreaTab,
  type UserStudyData,
} from '../types/study';

interface HomeViewProps {
  data: UserStudyData;
  isSignedIn: boolean;
  onSignIn: () => void;
  onOpenArea: (areaId: string, tab?: AreaTab) => void;
  onNavigate: (view: AppView) => void;
}

export function HomeView({
  data,
  isSignedIn,
  onSignIn,
  onOpenArea,
  onNavigate,
}: HomeViewProps) {
  const today = todayIso();
  const targetExamDate = data.profile?.targetExamDate || DEFAULT_EXAM_DATE;
  const daysToExam = Math.max(0, diffDaysIso(today, targetExamDate));
  const currentWeek = getCurrentPlanWeek(CALENDAR_WEEKS, today);
  const todaySlot = getTodayDaySlot();

  // Métricas reales calculadas sobre las 14 unidades
  const dominatedAreas = STUDY_AREAS.filter(
    (a) => data.areaProgress[a.id]?.status === 'dominada',
  );
  const inProgressAreas = STUDY_AREAS.filter(
    (a) => data.areaProgress[a.id]?.status === 'en_curso',
  );
  const completedHours = STUDY_AREAS.reduce((acc, area) => {
    const status = data.areaProgress[area.id]?.status;
    if (status === 'dominada') return acc + area.hours;
    if (status === 'en_curso') return acc + area.hours * 0.4;
    return acc;
  }, 0);
  const globalPct = Math.min(100, Math.round((completedHours / TOTAL_CONTENT_HOURS) * 100));

  const dueFlashcards = Object.entries(data.flashcardState).filter(
    ([, st]) => st.dueDate <= today,
  );
  const nextMilestone = ADMIN_MILESTONES.find((m) => !data.adminMilestones[m.id]?.done);
  const lastSim = data.simulacros[0];

  const advice = computeAdjustmentAdvice(
    STUDY_AREAS,
    data.areaProgress,
    data.flashcardState,
    CALENDAR_WEEKS,
    data.calendarChecks,
    data.simulacros,
    OFFICIAL_SUBJECTS,
  );

  // Área sugerida para continuar hoy
  const recommendedAreaId =
    currentWeek.areaIds[0] ||
    inProgressAreas[0]?.id ||
    STUDY_AREAS.find((a) => data.areaProgress[a.id]?.status !== 'dominada')?.id ||
    'A01.1';
  const recommendedArea =
    STUDY_AREAS.find((a) => a.id === recommendedAreaId) || STUDY_AREAS[0];

  const sessionText =
    todaySlot.slot === 'fri'
      ? currentWeek.fridayPlan
      : todaySlot.slot === 'sat'
        ? currentWeek.saturdayMilestone
        : todaySlot.slot === 'sun'
          ? 'Día libre para descansar y consolidar memoria'
          : currentWeek.stemPlan;

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Aviso sutil de modo lectura cuando no hay sesión */}
      {!isSignedIn && (
        <div className="bg-[#EDF4FB] border border-[#C9DDF2] rounded-xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-[#1A1F2B]">
            Estás explorando el Plan Admisión IPN 2027 en modo vista previa. Inicia sesión con Google para guardar tu avance, repasos y simulacros en la nube.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-[#1D5B9E] hover:bg-[#174980] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sincronizar cuenta
          </button>
        </div>
      )}

      {/* Zona principal: Sesión de hoy + avance global */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-white border border-[#E2E6EC] rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-[#647084] mb-2">
              Plan de Estudios v2 · Área IyCFM · Guía Oficial IPN 2026
            </p>
            <h1 className="text-2xl sm:text-[32px] font-bold tracking-tight text-[#1A1F2B] leading-tight mb-3">
              Plan Admisión IPN 2027
            </h1>
            <p className="text-[15px] text-[#4E5869] leading-relaxed max-w-[65ch]">
              Semana <span className="font-mono tabular-nums font-medium text-[#1A1F2B]">{currentWeek.weekNumber}</span> de 25 (inicia {currentWeek.startLabel}) · {todaySlot.label}. Enfoque recomendado:{' '}
              <span className="font-medium text-[#1A1F2B]">{sessionText}</span>.
            </p>
          </div>

          <div className="pt-5 border-t border-[#E2E6EC] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs text-[#647084] mb-1">
                Próxima unidad · {recommendedArea.id} · {recommendedArea.hours} h · PDF págs. {recommendedArea.temarioPage}–{recommendedArea.rcPages.split('–')[1] || recommendedArea.rcPages}
              </p>
              <p className="text-base font-semibold text-[#1A1F2B] truncate">
                {recommendedArea.name}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onOpenArea(recommendedArea.id, 'tarjetas')}
                className="px-4 py-2 text-sm font-medium text-[#1D5B9E] bg-[#EDF4FB] hover:bg-[#DCEAF7] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Repasar tarjetas
              </button>
              <button
                type="button"
                onClick={() => onOpenArea(recommendedArea.id, 'resumen')}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#6C1D45] hover:bg-[#541536] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Continuar estudio
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Columna derecha: Cuenta regresiva y progreso global */}
        <div className="lg:col-span-4 bg-white border border-[#E2E6EC] rounded-xl p-6 flex flex-col justify-between gap-5">
          <div>
            <p className="text-xs font-medium text-[#647084] mb-1">
              Examen estimado ({formatShortDateEs(targetExamDate)})
            </p>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-4xl font-semibold text-[#6C1D45] tabular-nums">
                {daysToExam}
              </span>
              <span className="text-sm text-[#4E5869]">días restantes</span>
            </div>
            <p className="text-xs text-[#647084] mt-1">
              140 reactivos · 3 h máximo · ~77 s/reactivo
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#1A1F2B]">Avance del plan</span>
              <span className="font-mono tabular-nums text-[#4E5869]">
                {completedHours.toFixed(1)} / {TOTAL_CONTENT_HOURS} h ({globalPct}%)
              </span>
            </div>
            <div className="h-2.5 w-full bg-[#F0F2F6] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#6C1D45] transition-transform origin-left duration-200"
                style={{ transform: `scaleX(${Math.max(0.02, globalPct / 100)})` }}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#E2E6EC] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-[#647084]">Próximo hito del sábado</p>
              <p className="text-sm font-medium text-[#1A1F2B] truncate">
                {currentWeek.saturdayMilestone}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('calendario')}
              className="text-xs font-medium text-[#1D5B9E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ver calendario
            </button>
          </div>
        </div>
      </section>

      {/* Tira de 4 indicadores en fila completa */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E6EC] rounded-xl p-5">
          <div className="flex items-center gap-2 text-xs text-[#647084] mb-2">
            <CheckCircle2 className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
            <span>Áreas dominadas</span>
          </div>
          <p className="font-mono text-2xl font-semibold text-[#1A1F2B] tabular-nums">
            {dominatedAreas.length}
            <span className="text-base font-normal text-[#647084]"> / {STUDY_AREAS.length}</span>
          </p>
          <p className="text-xs text-[#647084] mt-1">
            {inProgressAreas.length} en curso
          </p>
        </div>

        <div className="bg-white border border-[#E2E6EC] rounded-xl p-5">
          <div className="flex items-center gap-2 text-xs text-[#647084] mb-2">
            <Layers className="w-4 h-4 text-[#1D5B9E]" aria-hidden="true" />
            <span>Repasos pendientes</span>
          </div>
          <p className="font-mono text-2xl font-semibold text-[#1A1F2B] tabular-nums">
            {dueFlashcards.length}
            <span className="text-base font-normal text-[#647084]"> / {FLASHCARDS.length}</span>
          </p>
          <p className="text-xs text-[#647084] mt-1">
            Tarjetas vencidas hoy
          </p>
        </div>

        <div className="bg-white border border-[#E2E6EC] rounded-xl p-5">
          <div className="flex items-center gap-2 text-xs text-[#647084] mb-2">
            <Target className="w-4 h-4 text-[#6C1D45]" aria-hidden="true" />
            <span>Último simulacro</span>
          </div>
          <p className="font-mono text-2xl font-semibold text-[#1A1F2B] tabular-nums">
            {lastSim ? `${lastSim.totalCorrect}/${lastSim.totalItems}` : '—'}
          </p>
          <p className="text-xs text-[#647084] mt-1 truncate">
            {lastSim
              ? `${Math.round((lastSim.totalCorrect / lastSim.totalItems) * 100)}% · ${lastSim.title}`
              : 'Diagnóstico programado: 2-ene'}
          </p>
        </div>

        <div className="bg-white border border-[#E2E6EC] rounded-xl p-5">
          <div className="flex items-center gap-2 text-xs text-[#647084] mb-2">
            <CalendarDays className="w-4 h-4 text-[#4E5869]" aria-hidden="true" />
            <span>Hito administrativo</span>
          </div>
          <p className="text-sm font-semibold text-[#1A1F2B] leading-snug line-clamp-2">
            {nextMilestone ? nextMilestone.what : 'Todos los hitos listos'}
          </p>
          <p className="text-xs text-[#647084] mt-1">
            {nextMilestone ? nextMilestone.when : 'Convocatoria cubierta'}
          </p>
        </div>
      </section>

      {/* Alertas dinámicas del motor de reglas (Sección 11) */}
      {advice.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-[#1A1F2B]">
            Recomendaciones según tu avance
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {advice.slice(0, 4).map((item) => {
              const isWarn = item.severity === 'warn';
              const isMastery = item.severity === 'mastery';
              return (
                <div
                  key={item.id}
                  className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                    isWarn
                      ? 'bg-[#FEF5E7] border-[#F3D9A6]'
                      : isMastery
                        ? 'bg-[#EBF7F5] border-[#BBE2DA]'
                        : 'bg-[#EDF4FB] border-[#C9DDF2]'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      {isWarn ? (
                        <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0" aria-hidden="true" />
                      ) : isMastery ? (
                        <CheckCircle2 className="w-4 h-4 text-[#0F766E] shrink-0" aria-hidden="true" />
                      ) : (
                        <Clock className="w-4 h-4 text-[#1D5B9E] shrink-0" aria-hidden="true" />
                      )}
                      <h3 className="text-sm font-semibold text-[#1A1F2B]">
                        {item.title}
                      </h3>
                    </div>
                    <p className="text-xs text-[#4E5869] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                  {item.actionLabel && (
                    <div>
                      <button
                        type="button"
                        onClick={() => {
                          if (item.targetAreaId) {
                            onOpenArea(item.targetAreaId, item.id === 'due-flashcards' ? 'tarjetas' : 'resumen');
                          } else if (item.targetView) {
                            onNavigate(item.targetView);
                          }
                        }}
                        className="text-xs font-semibold text-[#1A1F2B] hover:text-[#6C1D45] underline underline-offset-4 cursor-pointer"
                      >
                        {item.actionLabel}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Cuadrícula de materias oficiales estilo Khan Academy */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-[#1A1F2B]">
              Materias del examen oficial ({TOTAL_EXAM_ITEMS} reactivos)
            </h2>
            <p className="text-sm text-[#4E5869]">
              Distribución verificada en la Guía IPN 2026 (pág. 17 del PDF). Selecciona una materia para ir a sus áreas.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('areas')}
            className="text-sm font-medium text-[#6C1D45] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ver las 14 unidades
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {OFFICIAL_SUBJECTS.map((subject) => {
            const subAreas = STUDY_AREAS.filter((a) => subject.areaIds.includes(a.id));
            const totalHrs = subAreas.reduce((sum, a) => sum + a.hours, 0);
            const domCount = subAreas.filter(
              (a) => data.areaProgress[a.id]?.status === 'dominada',
            ).length;
            const progCount = subAreas.filter(
              (a) => data.areaProgress[a.id]?.status === 'en_curso',
            ).length;
            const pct = Math.round(((domCount + progCount * 0.4) / subAreas.length) * 100);
            const barColor =
              subject.accentGroup === 'ipn'
                ? 'bg-[#6C1D45]'
                : subject.accentGroup === 'study'
                  ? 'bg-[#1D5B9E]'
                  : 'bg-[#0F766E]';

            return (
              <button
                key={subject.key}
                type="button"
                onClick={() => onOpenArea(subAreas[0].id, 'resumen')}
                className="text-left bg-white border border-[#E2E6EC] hover:border-[#6C1D45]/40 rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors cursor-pointer group"
              >
                <div>
                  <p className="text-xs text-[#647084] font-mono tabular-nums mb-1.5">
                    {subject.itemCount} reactivos · {totalHrs} h
                  </p>
                  <h3 className="text-base font-semibold text-[#1A1F2B] group-hover:text-[#6C1D45] transition-colors mb-1.5">
                    {subject.label}
                  </h3>
                  <p className="text-xs text-[#4E5869] leading-relaxed line-clamp-2">
                    {subject.contentSummary}
                  </p>
                </div>

                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between text-xs text-[#647084]">
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      {subAreas.length} {subAreas.length === 1 ? 'unidad' : 'unidades'}
                    </span>
                    <span className="font-mono tabular-nums">
                      {domCount}/{subAreas.length} dominada{domCount === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-[#F0F2F6] rounded-full overflow-hidden">
                    <div
                      className={`h-full ${barColor} transition-transform origin-left duration-200`}
                      style={{ transform: `scaleX(${Math.max(0.03, pct / 100)})` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
