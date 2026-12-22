import {
  type AdjustmentAdvice,
  type AreaDefinition,
  type AreaProgress,
  type AreaStatus,
  type CalendarCheck,
  type CalendarWeek,
  type FlashcardRating,
  type FlashcardState,
  type OfficialSubject,
  type ReviewStage,
  type SimulacroRecord,
} from '../types/study';

export const DEFAULT_EXAM_DATE = '2027-06-12';
export const PLAN_START_DATE = '2026-12-21';

export function areaIdToDocId(areaId: string): string {
  return areaId.replace(/\./g, '_');
}

export function weekNumberToId(weekNumber: number): string {
  return `W${String(weekNumber).padStart(2, '0')}`;
}

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayIso(): string {
  return toIsoDate(new Date());
}

export function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return toIsoDate(dt);
}

export function diffDaysIso(fromIso: string, toIso: string): number {
  const [y1, m1, d1] = fromIso.split('-').map(Number);
  const [y2, m2, d2] = toIso.split('-').map(Number);
  const dt1 = Date.UTC(y1, m1 - 1, d1);
  const dt2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((dt2 - dt1) / (1000 * 60 * 60 * 24));
}

export function formatShortDateEs(isoDate: string): string {
  if (!isoDate) return '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  return `${d}-${months[(m - 1) % 12]}-${y}`;
}

export function computeNextFlashcardReview(
  currentStage: ReviewStage | undefined,
  rating: FlashcardRating,
  baseDate = todayIso(),
): { stage: ReviewStage; dueDate: string } {
  const stages: ReviewStage[] = [1, 3, 7, 14];
  let nextStage: ReviewStage = 1;

  if (rating === 'dificil') {
    nextStage = 1;
  } else if (rating === 'bien') {
    const idx = currentStage ? stages.indexOf(currentStage) : -1;
    nextStage = stages[Math.min(stages.length - 1, Math.max(0, idx + 1))];
  } else {
    const idx = currentStage ? stages.indexOf(currentStage) : 0;
    nextStage = stages[Math.min(stages.length - 1, Math.max(1, idx + 2))];
  }

  return {
    stage: nextStage,
    dueDate: addDaysIso(baseDate, nextStage),
  };
}

export function getStatusLabel(status: AreaStatus): string {
  if (status === 'dominada') return 'Dominada';
  if (status === 'en_curso') return 'En curso';
  return 'Pendiente';
}

export function getCurrentPlanWeek(weeks: CalendarWeek[], nowIso = todayIso()): CalendarWeek {
  const daysSinceStart = diffDaysIso(PLAN_START_DATE, nowIso);
  if (daysSinceStart < 0) {
    return weeks[0];
  }
  const index = Math.floor(daysSinceStart / 7);
  if (index >= weeks.length) {
    return weeks[weeks.length - 1];
  }
  return weeks[index];
}

export function getTodayDaySlot(date = new Date()): {
  slot: 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
  label: string;
} {
  const d = date.getDay();
  const map = [
    { slot: 'sun' as const, label: 'Domingo (descanso)' },
    { slot: 'mon' as const, label: 'Lunes · STEM' },
    { slot: 'tue' as const, label: 'Martes · STEM' },
    { slot: 'wed' as const, label: 'Miércoles · STEM' },
    { slot: 'thu' as const, label: 'Jueves · STEM' },
    { slot: 'fri' as const, label: 'Viernes · Comunicación, Inglés e Historia' },
    { slot: 'sat' as const, label: 'Sábado · Repaso y simulacro' },
  ];
  return map[d];
}

export function buildEmptyAreaProgress(areaId: string, ownerId = ''): AreaProgress {
  return {
    ownerId,
    areaId,
    status: 'pendiente',
    startDate: '',
    lastReviewDate: '',
    nextReviewDate: '',
    confidence: 0,
    practiceCorrect: 0,
    practiceTotal: 0,
    completedCriteria: [],
    notes: '',
  };
}

export function computeAdjustmentAdvice(
  areas: AreaDefinition[],
  areaProgress: Record<string, AreaProgress>,
  flashcardState: Record<string, FlashcardState>,
  weeks: CalendarWeek[],
  calendarChecks: Record<number, CalendarCheck>,
  simulacros: SimulacroRecord[],
  subjects: OfficialSubject[],
): AdjustmentAdvice[] {
  const advice: AdjustmentAdvice[] = [];
  const today = todayIso();

  // 1. Regla de confianza 1–2
  for (const area of areas) {
    const p = areaProgress[area.id];
    if (p && p.confidence >= 1 && p.confidence <= 2) {
      advice.push({
        id: `low-conf-${area.id}`,
        severity: 'warn',
        title: `Refuerza ${area.id} ${area.shortName} (confianza ${p.confidence}/5)`,
        description:
          'Regla de ajuste: cambia a tutoriales paso a paso (Khan Academy o JulioProfe) y repite el parcial del bloque.',
        actionLabel: 'Abrir área',
        targetAreaId: area.id,
        targetView: 'areas',
      });
    }
  }

  // 2. Repasos vencidos
  const dueCards = Object.values(flashcardState).filter((f) => f.dueDate <= today);
  if (dueCards.length > 0) {
    const firstArea = dueCards[0].areaId;
    advice.push({
      id: 'due-flashcards',
      severity: 'info',
      title: `Tienes ${dueCards.length} tarjeta${dueCards.length === 1 ? '' : 's'} lista${dueCards.length === 1 ? '' : 's'} para repaso espaciado`,
      description:
        'Dedica los primeros 10 minutos de tu sesión a repasar las tarjetas vencidas antes de iniciar tema nuevo.',
      actionLabel: 'Repasar ahora',
      targetAreaId: firstArea,
      targetView: 'areas',
    });
  }

  // 3. Reasignación de horas tras Diagnóstico (2-ene) o simulacro completo
  const diag = simulacros.find((s) => s.type === 'diagnostico' || s.type === 'completo');
  if (diag) {
    const strong: string[] = [];
    const weak: string[] = [];
    for (const sub of subjects) {
      const score = diag.scoresBySubject[sub.key];
      if (typeof score === 'number') {
        const pct = (score / sub.itemCount) * 100;
        if (pct > 70) strong.push(`${sub.shortLabel} (${Math.round(pct)}%)`);
        if (pct < 50) weak.push(`${sub.shortLabel} (${Math.round(pct)}%)`);
      }
    }
    if (strong.length > 0 && weak.length > 0) {
      advice.push({
        id: 'reallocate-diag',
        severity: 'mastery',
        title: 'Reasignación de horas sugerida según tu último simulacro',
        description: `Tras ${diag.title}: mueve bloques de estudio desde ${strong.join(', ')} (>70%) hacia ${weak.join(', ')} (<50%).`,
        actionLabel: 'Ver simulacros',
        targetView: 'simulacros',
      });
    }
  }

  // 4. Regla de atraso > 2 días en la semana actual o previas
  const currentWeek = getCurrentPlanWeek(weeks, today);
  let missedSessions = 0;
  for (const w of weeks) {
    if (w.weekNumber < currentWeek.weekNumber) {
      const check = calendarChecks[w.weekNumber];
      const doneCount = (check?.completedSlots?.length || 0) + (check?.saturdayDone ? 1 : 0);
      const expected = w.availableDays.length;
      if (doneCount < expected) {
        missedSessions += expected - doneCount;
      }
    }
  }
  if (missedSessions > 2) {
    advice.push({
      id: 'lag-warning',
      severity: 'warn',
      title: `Atraso detectado (${missedSessions} sesiones pendientes)`,
      description:
        'No dupliques horas. Recorta 30% de los ejercicios del área atrasada y recupera el ritmo usando primero los 11 bloques de holgura (semanas 21–23).',
      actionLabel: 'Ajustar calendario',
      targetView: 'calendario',
    });
  }

  return advice;
}

export function generateTrackingCsv(
  areas: AreaDefinition[],
  areaProgress: Record<string, AreaProgress>,
): string {
  const header = [
    'ID',
    'Área',
    'Horas',
    'Estado',
    'Fecha inicio',
    'Último repaso',
    'Próx. repaso',
    'Confianza (1-5)',
    'Puntaje práctica',
    'Notas',
  ];
  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const rows = areas.map((area) => {
    const p = areaProgress[area.id] || buildEmptyAreaProgress(area.id);
    const score = p.practiceTotal > 0 ? `${p.practiceCorrect}/${p.practiceTotal}` : '';
    return [
      area.id,
      area.name,
      area.hours,
      getStatusLabel(p.status),
      p.startDate,
      p.lastReviewDate,
      p.nextReviewDate,
      p.confidence > 0 ? p.confidence : '',
      score,
      p.notes.replace(/\n/g, ' '),
    ]
      .map(escapeCsv)
      .join(',');
  });
  return [header.map(escapeCsv).join(','), ...rows].join('\n');
}

export function generateUpdatePrompt(
  areas: AreaDefinition[],
  areaProgress: Record<string, AreaProgress>,
  selectedAreaId?: string,
): string {
  const target = areas.find((a) => a.id === selectedAreaId) || areas[0];
  const tp = areaProgress[target.id] || buildEmptyAreaProgress(target.id);
  const conf = tp.confidence > 0 ? tp.confidence : '[1-5]';
  const score = tp.practiceTotal > 0 ? `${tp.practiceCorrect}/${tp.practiceTotal}` : '[X/Y]';
  const tableLines = areas.map((area) => {
    const p = areaProgress[area.id] || buildEmptyAreaProgress(area.id);
    const ps = p.practiceTotal > 0 ? `${p.practiceCorrect}/${p.practiceTotal}` : '-';
    return `${area.id} | ${area.shortName} | ${area.hours}h | ${getStatusLabel(p.status)} | ${p.startDate || '-'} | ${p.lastReviewDate || '-'} | ${p.nextReviewDate || '-'} | ${p.confidence || '-'}/5 | ${ps}`;
  });
  return `Coach, terminé mi sesión del área ${target.id}. Mi confianza es ${conf} y mi puntaje en los ejercicios de la guía fue ${score}. Esta es mi tabla de seguimiento actual:\n\nID | Área | Horas | Estado | Inicio | Último repaso | Próx. repaso | Confianza | Puntaje\n${tableLines.join('\n')}\n\nActualiza mi plan, dime cuándo es mi próximo repaso y qué hacer en la siguiente sesión.`;
}

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
