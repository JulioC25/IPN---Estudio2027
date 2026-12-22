import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Circle,
  ExternalLink,
  RotateCw,
  Save,
  Timer,
} from 'lucide-react';
import { PDF_PLAN_URL, SECONDS_PER_ITEM, STUDY_AREAS } from '../data/planData';
import { FLASHCARDS } from '../data/flashcards';
import { QUIZ_QUESTIONS } from '../data/quizzes';
import {
  addDaysIso,
  buildEmptyAreaProgress,
  computeNextFlashcardReview,
  formatShortDateEs,
  formatTimer,
  getStatusLabel,
  todayIso,
} from '../lib/studyUtils';
import {
  type AreaDefinition,
  type AreaProgress,
  type AreaStatus,
  type AreaTab,
  type FlashcardRating,
  type FlashcardState,
  type ReviewStage,
} from '../types/study';

interface AreasViewProps {
  selectedAreaId: string;
  activeTab: AreaTab;
  areaProgress: Record<string, AreaProgress>;
  flashcardState: Record<string, FlashcardState>;
  isSignedIn: boolean;
  onSelectArea: (areaId: string) => void;
  onChangeTab: (tab: AreaTab) => void;
  onSaveAreaProgress: (progress: Omit<AreaProgress, 'createdAt' | 'updatedAt'>) => Promise<void>;
  onRateFlashcard: (
    cardId: string,
    areaId: string,
    rating: FlashcardRating,
    nextStage: ReviewStage,
    dueDate: string,
  ) => Promise<void>;
  onRequireSignIn: () => void;
}

const AREA_GROUPS = Array.from(new Set(STUDY_AREAS.map((a) => a.groupKey)));

export function AreasView({
  selectedAreaId,
  activeTab,
  areaProgress,
  flashcardState,
  isSignedIn,
  onSelectArea,
  onChangeTab,
  onSaveAreaProgress,
  onRateFlashcard,
  onRequireSignIn,
}: AreasViewProps) {
  const area: AreaDefinition =
    STUDY_AREAS.find((a) => a.id === selectedAreaId) || STUDY_AREAS[0];
  const progress = areaProgress[area.id] || buildEmptyAreaProgress(area.id);

  // Estado local de tarjetas
  const areaCards = useMemo(
    () => FLASHCARDS.filter((c) => c.areaId === area.id),
    [area.id],
  );
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [cardFeedback, setCardFeedback] = useState<string | null>(null);

  // Estado local del quiz
  const areaQuestions = useMemo(
    () => QUIZ_QUESTIONS.filter((q) => q.areaId === area.id),
    [area.id],
  );
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answeredMap, setAnsweredMap] = useState<Record<string, number>>({});
  const [quizFinished, setQuizFinished] = useState(false);
  const [timerActive, setTimerActive] = useState(false);
  const [timeLeft, setTimeLeft] = useState(SECONDS_PER_ITEM);
  const [quizSavedMsg, setQuizSavedMsg] = useState<string | null>(null);

  // Estado local del formulario de seguimiento (para no escribir en Firestore por cada tecla)
  const [draftStatus, setDraftStatus] = useState<AreaStatus>(progress.status);
  const [draftConfidence, setDraftConfidence] = useState<number>(progress.confidence);
  const [draftStartDate, setDraftStartDate] = useState(progress.startDate);
  const [draftLastReview, setDraftLastReview] = useState(progress.lastReviewDate);
  const [draftNextReview, setDraftNextReview] = useState(progress.nextReviewDate);
  const [draftCorrect, setDraftCorrect] = useState(progress.practiceCorrect);
  const [draftTotal, setDraftTotal] = useState(progress.practiceTotal);
  const [draftNotes, setDraftNotes] = useState(progress.notes);
  const [savingForm, setSavingForm] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);

  // Sincronizar borradores al cambiar de área o al recibir datos de nube
  useEffect(() => {
    setDraftStatus(progress.status);
    setDraftConfidence(progress.confidence);
    setDraftStartDate(progress.startDate);
    setDraftLastReview(progress.lastReviewDate);
    setDraftNextReview(progress.nextReviewDate);
    setDraftCorrect(progress.practiceCorrect);
    setDraftTotal(progress.practiceTotal);
    setDraftNotes(progress.notes);
    setSaveToast(null);
  }, [area.id, progress]);

  // Reiniciar mazo y quiz al cambiar de área
  useEffect(() => {
    setCardIndex(0);
    setIsFlipped(false);
    setCardFeedback(null);
    setQuizIndex(0);
    setSelectedOption(null);
    setAnsweredMap({});
    setQuizFinished(false);
    setTimerActive(false);
    setTimeLeft(SECONDS_PER_ITEM);
    setQuizSavedMsg(null);
  }, [area.id]);

  // Cronómetro opcional 77 s por pregunta
  useEffect(() => {
    if (!timerActive || activeTab !== 'quiz' || quizFinished || selectedOption !== null) {
      return;
    }
    const id = window.setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerActive, activeTab, quizFinished, selectedOption]);

  // Tecla Espacio para voltear tarjeta
  useEffect(() => {
    if (activeTab !== 'tarjetas') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        setIsFlipped((f) => !f);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab]);

  const currentCard = areaCards[cardIndex] || areaCards[0];
  const currentCardState = currentCard ? flashcardState[currentCard.id] : undefined;
  const currentQuestion = areaQuestions[quizIndex] || areaQuestions[0];

  const handleToggleCriterion = async (criterionId: string) => {
    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }
    const exists = progress.completedCriteria.includes(criterionId);
    const updatedCriteria = exists
      ? progress.completedCriteria.filter((id) => id !== criterionId)
      : [...progress.completedCriteria, criterionId];
    const today = todayIso();
    const shouldStart = progress.status === 'pendiente' && updatedCriteria.length > 0;
    await onSaveAreaProgress({
      ...progress,
      areaId: area.id,
      status: shouldStart ? 'en_curso' : progress.status,
      startDate: progress.startDate || (updatedCriteria.length > 0 ? today : ''),
      completedCriteria: updatedCriteria,
    });
  };

  const handleRateCard = async (rating: FlashcardRating) => {
    if (!currentCard) return;
    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }
    const { stage, dueDate } = computeNextFlashcardReview(currentCardState?.stage, rating);
    await onRateFlashcard(currentCard.id, area.id, rating, stage, dueDate);

    const today = todayIso();
    await onSaveAreaProgress({
      ...progress,
      areaId: area.id,
      status: progress.status === 'pendiente' ? 'en_curso' : progress.status,
      startDate: progress.startDate || today,
      lastReviewDate: today,
      nextReviewDate:
        !progress.nextReviewDate || dueDate < progress.nextReviewDate
          ? dueDate
          : progress.nextReviewDate,
    });

    setCardFeedback(`Programada para repaso en ${stage} ${stage === 1 ? 'día' : 'días'} (${formatShortDateEs(dueDate)}).`);
    setIsFlipped(false);
    setCardIndex((prev) => (prev + 1) % areaCards.length);
  };

  const handleSelectOption = (idx: number) => {
    if (selectedOption !== null || !currentQuestion) return;
    setSelectedOption(idx);
    setAnsweredMap((prev) => ({ ...prev, [currentQuestion.id]: idx }));
  };

  const handleNextQuestion = () => {
    if (quizIndex + 1 >= areaQuestions.length) {
      setQuizFinished(true);
    } else {
      setQuizIndex((prev) => prev + 1);
      setSelectedOption(null);
      setTimeLeft(SECONDS_PER_ITEM);
    }
  };

  const quizCorrectCount = areaQuestions.reduce(
    (sum, q) => sum + (answeredMap[q.id] === q.correctIndex ? 1 : 0),
    0,
  );

  const handleSaveQuizScore = async () => {
    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }
    const today = todayIso();
    const newTotal = progress.practiceTotal + areaQuestions.length;
    const newCorrect = progress.practiceCorrect + quizCorrectCount;
    await onSaveAreaProgress({
      ...progress,
      areaId: area.id,
      status: progress.status === 'pendiente' ? 'en_curso' : progress.status,
      startDate: progress.startDate || today,
      lastReviewDate: today,
      nextReviewDate: progress.nextReviewDate || addDaysIso(today, 3),
      practiceCorrect: newCorrect,
      practiceTotal: newTotal,
    });
    setQuizSavedMsg(
      `Puntaje guardado (+${quizCorrectCount}/${areaQuestions.length}). Acumulado en ${area.id}: ${newCorrect}/${newTotal}.`,
    );
  };

  const handleSubmitTracking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }
    setSavingForm(true);
    setSaveToast(null);
    const safeTotal = Math.max(0, Math.round(draftTotal));
    const safeCorrect = Math.max(0, Math.min(safeTotal, Math.round(draftCorrect)));
    try {
      await onSaveAreaProgress({
        ...progress,
        areaId: area.id,
        status: draftStatus,
        confidence: draftConfidence,
        startDate: draftStartDate,
        lastReviewDate: draftLastReview,
        nextReviewDate: draftNextReview,
        practiceCorrect: safeCorrect,
        practiceTotal: safeTotal,
        notes: draftNotes,
      });
      setSaveToast('Cambios guardados en tu cuenta.');
    } finally {
      setSavingForm(false);
    }
  };

  const statusIcon = (status: AreaStatus) => {
    if (status === 'dominada') {
      return <CheckCircle2 className="w-4 h-4 text-[#0F766E] shrink-0" aria-hidden="true" />;
    }
    if (status === 'en_curso') {
      return <Clock className="w-4 h-4 text-[#1D5B9E] shrink-0" aria-hidden="true" />;
    }
    return <Circle className="w-4 h-4 text-[#CBD2DC] shrink-0" aria-hidden="true" />;
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar de unidades A01–A07 */}
        <aside className="lg:col-span-4 xl:col-span-3 bg-white border border-[#E2E6EC] rounded-xl overflow-hidden">
          <div className="px-4 py-3.5 border-b border-[#E2E6EC]">
            <h2 className="text-sm font-semibold text-[#1A1F2B]">
              Ruta de estudio (97 h)
            </h2>
            <p className="text-xs text-[#647084] mt-0.5">
              14 unidades inmutables · A01–A07
            </p>
          </div>
          <div className="divide-y divide-[#E2E6EC] max-h-[70vh] overflow-y-auto">
            {AREA_GROUPS.map((groupKey) => {
              const items = STUDY_AREAS.filter((a) => a.groupKey === groupKey);
              return (
                <div key={groupKey} className="p-2">
                  <p className="px-2 pt-1 pb-1.5 text-[11px] font-semibold text-[#647084]">
                    {items[0].groupTitle}
                  </p>
                  <div className="space-y-0.5">
                    {items.map((item) => {
                      const st = areaProgress[item.id]?.status || 'pendiente';
                      const conf = areaProgress[item.id]?.confidence || 0;
                      const active = item.id === area.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onSelectArea(item.id)}
                          className={`w-full text-left px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#F8EEF3] text-[#6C1D45]'
                              : 'text-[#1A1F2B] hover:bg-[#F7F8FA]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {statusIcon(st)}
                            <span className="text-xs font-mono font-medium shrink-0 tabular-nums">
                              {item.id}
                            </span>
                            <span className="text-xs font-medium truncate">
                              {item.shortName}
                            </span>
                          </div>
                          <span className="text-[11px] font-mono tabular-nums text-[#647084] shrink-0">
                            {conf > 0 && conf <= 2 ? '⚠ ' : ''}
                            {item.hours} h
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Escenario interactivo del área seleccionada */}
        <section className="lg:col-span-8 xl:col-span-9 space-y-5 min-w-0">
          {/* Encabezado de unidad */}
          <div className="bg-white border border-[#E2E6EC] rounded-xl p-6">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#647084] mb-2">
              <span className="font-mono font-semibold text-[#6C1D45]">{area.id}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{area.hours} h asignadas</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{area.estimatedItems} reactivos en la guía</span>
              <span aria-hidden="true">·</span>
              <span>
                PDF Temario pág. {area.temarioPage} / RC págs. {area.rcPages}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-[#1A1F2B] mb-1">
                  {area.name}
                </h1>
                <p className="text-sm text-[#4E5869] flex items-center gap-1.5">
                  {statusIcon(progress.status)}
                  <span>Estado: {getStatusLabel(progress.status)}</span>
                  {progress.confidence > 0 && (
                    <>
                      <span aria-hidden="true" className="text-[#CBD2DC]">·</span>
                      <span className="tabular-nums">Confianza {progress.confidence}/5</span>
                    </>
                  )}
                  {progress.nextReviewDate && (
                    <>
                      <span aria-hidden="true" className="text-[#CBD2DC]">·</span>
                      <span>Próx. repaso: {formatShortDateEs(progress.nextReviewDate)}</span>
                    </>
                  )}
                </p>
              </div>
              <a
                href={PDF_PLAN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#1D5B9E] bg-[#EDF4FB] hover:bg-[#DCEAF7] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                Abrir PDF del plan
              </a>
            </div>

            {/* Control segmentado de pestañas */}
            <div className="mt-6 flex items-center gap-1 p-1 bg-[#F0F2F6] rounded-lg overflow-x-auto">
              {(
                [
                  { id: 'resumen', label: 'Resumen y dominio' },
                  { id: 'tarjetas', label: `Tarjetas (${areaCards.length})` },
                  { id: 'quiz', label: `Quiz (${areaQuestions.length})` },
                  { id: 'seguimiento', label: 'Seguimiento' },
                ] as { id: AreaTab; label: string }[]
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onChangeTab(tab.id)}
                    className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-[#1A1F2B] shadow-xs'
                        : 'text-[#4E5869] hover:text-[#1A1F2B]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pestaña 1: Resumen, subtemas y checklist de dominio */}
          {activeTab === 'resumen' && (
            <div className="bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-7">
              {area.summaryNote && (
                <div className="bg-[#FEF5E7] border border-[#F3D9A6] rounded-lg px-4 py-3 text-sm text-[#1A1F2B] flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-[#B45309] mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{area.summaryNote}</span>
                </div>
              )}

              <div>
                <p className="text-xs font-medium text-[#647084] mb-1">Prerrequisito</p>
                <p className="text-sm text-[#1A1F2B]">{area.prerequisite}</p>
              </div>

              <div>
                <h2 className="text-base font-semibold text-[#1A1F2B] mb-3">
                  Subtemas del temario oficial
                </h2>
                <ul className="divide-y divide-[#E2E6EC] border border-[#E2E6EC] rounded-lg">
                  {area.subtopics.map((sub, idx) => (
                    <li
                      key={idx}
                      className="px-4 py-3 text-sm text-[#1A1F2B] flex items-start justify-between gap-4"
                    >
                      <span className={sub.highWeight ? 'font-semibold' : ''}>
                        {sub.title}
                      </span>
                      {sub.highWeight && (
                        <span className="text-xs font-medium text-[#6C1D45] whitespace-nowrap shrink-0">
                          Alta prioridad
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h2 className="text-base font-semibold text-[#1A1F2B]">
                    Criterios de dominio (checklist)
                  </h2>
                  <span className="text-xs font-mono tabular-nums text-[#4E5869]">
                    {progress.completedCriteria.length}/{area.criteria.length} completados
                  </span>
                </div>
                <div className="space-y-2">
                  {area.criteria.map((c) => {
                    const checked = progress.completedCriteria.includes(c.id);
                    return (
                      <label
                        key={c.id}
                        className={`flex items-start gap-3 p-3.5 rounded-lg border cursor-pointer transition-colors ${
                          checked
                            ? 'bg-[#EBF7F5] border-[#BBE2DA]'
                            : 'bg-[#F7F8FA] border-[#E2E6EC] hover:border-[#CBD2DC]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleCriterion(c.id)}
                          className="mt-0.5 w-4 h-4 accent-[#0F766E] rounded cursor-pointer"
                        />
                        <span
                          className={`text-sm leading-snug ${
                            checked ? 'text-[#0F766E] line-through' : 'text-[#1A1F2B]'
                          }`}
                        >
                          {c.label}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {area.formulasAndErrors && area.formulasAndErrors.length > 0 && (
                <div className="pt-5 border-t border-[#E2E6EC]">
                  <h2 className="text-base font-semibold text-[#1A1F2B] mb-3 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#1D5B9E]" aria-hidden="true" />
                    Fórmulas clave y errores frecuentes
                  </h2>
                  <ul className="space-y-2">
                    {area.formulasAndErrors.map((line, i) => (
                      <li
                        key={i}
                        className="text-sm text-[#4E5869] bg-[#F7F8FA] border border-[#E2E6EC] rounded-lg px-4 py-2.5 leading-relaxed"
                      >
                        {line}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Pestaña 2: Tarjetas didácticas con repaso espaciado */}
          {activeTab === 'tarjetas' && currentCard && (
            <div className="bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#647084]">
                <span>
                  Tarjeta{' '}
                  <strong className="font-mono tabular-nums text-[#1A1F2B]">
                    {cardIndex + 1} / {areaCards.length}
                  </strong>
                  {currentCardState && (
                    <>
                      {' '}· Etapa actual: Día {currentCardState.stage} · Próx.:{' '}
                      {formatShortDateEs(currentCardState.dueDate)}
                    </>
                  )}
                </span>
                <span>Pulsa la tarjeta o Espacio para voltear</span>
              </div>

              <div className="card-flip-scene">
                <button
                  type="button"
                  onClick={() => setIsFlipped((prev) => !prev)}
                  className="w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1D5B9E] rounded-xl"
                  aria-label="Voltear tarjeta de estudio"
                >
                  <div
                    className={`card-flip-inner relative w-full min-h-[260px] ${
                      isFlipped ? 'is-flipped' : ''
                    }`}
                  >
                    {/* Frente */}
                    <div className="card-flip-face absolute inset-0 bg-[#F7F8FA] border border-[#E2E6EC] rounded-xl p-7 flex flex-col justify-between">
                      <span className="text-xs font-medium text-[#6C1D45]">
                        Pregunta · {area.id} {area.shortName}
                      </span>
                      <p className="font-display text-xl sm:text-2xl font-semibold text-[#1A1F2B] leading-snug text-center my-4">
                        {currentCard.prompt}
                      </p>
                      <div className="flex items-center justify-between text-xs text-[#647084]">
                        <span>{currentCard.hint ? `Pista: ${currentCard.hint}` : 'Recuerda antes de ver'}</span>
                        <span className="inline-flex items-center gap-1 font-medium text-[#1D5B9E]">
                          <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                          Ver respuesta
                        </span>
                      </div>
                    </div>

                    {/* Reverso */}
                    <div className="card-flip-face card-flip-back absolute inset-0 bg-[#EDF4FB] border border-[#C9DDF2] rounded-xl p-7 flex flex-col justify-between">
                      <span className="text-xs font-medium text-[#1D5B9E]">
                        Respuesta verificada
                      </span>
                      <div className="space-y-4 my-3">
                        <p className="text-base sm:text-lg text-[#1A1F2B] leading-relaxed text-center">
                          {currentCard.answer}
                        </p>
                        {currentCard.formula && (
                          <p className="font-mono text-sm text-[#1A1F2B] bg-white border border-[#C9DDF2] rounded-lg px-4 py-2.5 text-center">
                            {currentCard.formula}
                          </p>
                        )}
                      </div>
                      <span className="text-xs text-[#4E5869] text-center">
                        Califica qué tanto recordaste para programar el siguiente repaso (Día 1, 3, 7 o 14).
                      </span>
                    </div>
                  </div>
                </button>
              </div>

              {/* Botones de calificación espaciada */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => handleRateCard('dificil')}
                  className="px-4 py-2.5 text-sm font-medium rounded-lg border border-[#F3D9A6] bg-[#FEF5E7] text-[#B45309] hover:bg-[#FCEAD0] transition-colors cursor-pointer"
                >
                  Difícil · Repasar Día 1
                </button>
                <button
                  type="button"
                  onClick={() => handleRateCard('bien')}
                  className="px-4 py-2.5 text-sm font-medium rounded-lg border border-[#C9DDF2] bg-[#EDF4FB] text-[#1D5B9E] hover:bg-[#DCEAF7] transition-colors cursor-pointer"
                >
                  Bien · Siguiente etapa
                </button>
                <button
                  type="button"
                  onClick={() => handleRateCard('facil')}
                  className="px-4 py-2.5 text-sm font-medium rounded-lg border border-[#BBE2DA] bg-[#EBF7F5] text-[#0F766E] hover:bg-[#D5EFEA] transition-colors cursor-pointer"
                >
                  Fácil · Saltar etapa
                </button>
              </div>

              {cardFeedback && (
                <p className="text-xs text-[#0F766E] font-medium text-center">
                  {cardFeedback}
                </p>
              )}

              <div className="pt-3 border-t border-[#E2E6EC] flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setIsFlipped(false);
                    setCardIndex((prev) => (prev - 1 + areaCards.length) % areaCards.length);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#4E5869] hover:text-[#1A1F2B] rounded-lg hover:bg-[#F7F8FA] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  Anterior
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsFlipped(false);
                    setCardIndex((prev) => (prev + 1) % areaCards.length);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#4E5869] hover:text-[#1A1F2B] rounded-lg hover:bg-[#F7F8FA] cursor-pointer"
                >
                  Siguiente
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {/* Pestaña 3: Quiz interactivo */}
          {activeTab === 'quiz' && currentQuestion && (
            <div className="bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-5">
              {!quizFinished ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-[#647084]">
                      Reactivo{' '}
                      <span className="font-mono tabular-nums font-semibold text-[#1A1F2B]">
                        {quizIndex + 1}/{areaQuestions.length}
                      </span>{' '}
                      · {currentQuestion.topic}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setTimerActive((prev) => !prev);
                        setTimeLeft(SECONDS_PER_ITEM);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                        timerActive
                          ? 'bg-[#F8EEF3] border-[#6C1D45]/30 text-[#6C1D45]'
                          : 'bg-[#F7F8FA] border-[#E2E6EC] text-[#4E5869]'
                      }`}
                    >
                      <Timer className="w-3.5 h-3.5" aria-hidden="true" />
                      {timerActive
                        ? `Ritmo examen: ${formatTimer(timeLeft)}`
                        : 'Activar cronómetro (77 s)'}
                    </button>
                  </div>

                  <p className="text-base sm:text-lg font-medium text-[#1A1F2B] leading-relaxed">
                    {currentQuestion.question}
                  </p>

                  <div className="space-y-2.5">
                    {currentQuestion.options.map((opt, idx) => {
                      const isChosen = selectedOption === idx;
                      const isCorrect = idx === currentQuestion.correctIndex;
                      const showResult = selectedOption !== null;
                      let style =
                        'bg-[#F7F8FA] border-[#E2E6EC] text-[#1A1F2B] hover:border-[#1D5B9E]/60';
                      if (showResult && isCorrect) {
                        style = 'bg-[#EBF7F5] border-[#0F766E] text-[#1A1F2B]';
                      } else if (showResult && isChosen && !isCorrect) {
                        style = 'bg-[#FEF5E7] border-[#B45309] text-[#1A1F2B]';
                      }

                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleSelectOption(idx)}
                          disabled={showResult}
                          className={`w-full text-left px-4 py-3 text-sm rounded-lg border transition-colors flex items-center justify-between gap-3 ${style} ${
                            showResult ? 'cursor-default' : 'cursor-pointer'
                          }`}
                        >
                          <span>
                            <span className="font-mono font-semibold mr-2.5">
                              {['A', 'B', 'C', 'D'][idx]}.
                            </span>
                            {opt}
                          </span>
                          {showResult && isCorrect && (
                            <span className="text-xs font-semibold text-[#0F766E] shrink-0">
                              Correcta
                            </span>
                          )}
                          {showResult && isChosen && !isCorrect && (
                            <span className="text-xs font-semibold text-[#B45309] shrink-0">
                              Tu respuesta
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {selectedOption !== null && (
                    <div className="bg-[#EDF4FB] border border-[#C9DDF2] rounded-lg p-4 space-y-3">
                      <p className="text-sm text-[#1A1F2B] leading-relaxed">
                        <strong>Explicación: </strong>
                        {currentQuestion.explanation}
                      </p>
                      <button
                        type="button"
                        onClick={handleNextQuestion}
                        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#6C1D45] hover:bg-[#541536] rounded-lg transition-colors cursor-pointer"
                      >
                        {quizIndex + 1 >= areaQuestions.length
                          ? 'Ver resultado final'
                          : 'Siguiente reactivo'}
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="py-4 text-center space-y-4">
                  <p className="text-xs font-medium text-[#647084]">
                    Práctica completada · {area.id} {area.name}
                  </p>
                  <p className="font-mono text-4xl font-semibold text-[#6C1D45] tabular-nums">
                    {quizCorrectCount} / {areaQuestions.length}
                  </p>
                  <p className="text-sm text-[#4E5869] max-w-md mx-auto">
                    {quizCorrectCount === areaQuestions.length
                      ? 'Excelente resultado. Continúa con los reactivos de la guía física en las páginas RC.'
                      : 'Repasa las explicaciones y refuerza en las páginas de ejercicios de tu Guía IPN 2026.'}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={handleSaveQuizScore}
                      className="px-4 py-2 text-sm font-medium text-white bg-[#6C1D45] hover:bg-[#541536] rounded-lg transition-colors cursor-pointer"
                    >
                      Guardar puntaje en seguimiento
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setQuizIndex(0);
                        setSelectedOption(null);
                        setAnsweredMap({});
                        setQuizFinished(false);
                        setTimeLeft(SECONDS_PER_ITEM);
                        setQuizSavedMsg(null);
                      }}
                      className="px-4 py-2 text-sm font-medium text-[#1D5B9E] bg-[#EDF4FB] hover:bg-[#DCEAF7] rounded-lg transition-colors cursor-pointer"
                    >
                      Reintentar quiz
                    </button>
                  </div>
                  {quizSavedMsg && (
                    <p className="text-xs font-medium text-[#0F766E] pt-1">
                      {quizSavedMsg}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Pestaña 4: Formulario de seguimiento individual */}
          {activeTab === 'seguimiento' && (
            <form
              onSubmit={handleSubmitTracking}
              className="bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="area-status"
                    className="block text-xs font-medium text-[#4E5869] mb-1.5"
                  >
                    Estado del área
                  </label>
                  <select
                    id="area-status"
                    value={draftStatus}
                    onChange={(e) => setDraftStatus(e.target.value as AreaStatus)}
                    className="w-full px-3 py-2 text-sm bg-[#F7F8FA] border border-[#E2E6EC] rounded-lg text-[#1A1F2B] focus-visible:outline-2 focus-visible:outline-[#1D5B9E]"
                  >
                    <option value="pendiente">Pendiente</option>
                    <option value="en_curso">En curso</option>
                    <option value="dominada">Dominada</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="area-confidence"
                    className="block text-xs font-medium text-[#4E5869] mb-1.5"
                  >
                    Confianza (1–5)
                  </label>
                  <div className="flex items-center gap-1.5" id="area-confidence">
                    {[1, 2, 3, 4, 5].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setDraftConfidence(num)}
                        className={`flex-1 py-2 text-sm font-mono font-semibold rounded-lg border transition-colors cursor-pointer ${
                          draftConfidence === num
                            ? num <= 2
                              ? 'bg-[#FEF5E7] border-[#B45309] text-[#B45309]'
                              : 'bg-[#F8EEF3] border-[#6C1D45] text-[#6C1D45]'
                            : 'bg-[#F7F8FA] border-[#E2E6EC] text-[#4E5869] hover:text-[#1A1F2B]'
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="area-start"
                    className="block text-xs font-medium text-[#4E5869] mb-1.5"
                  >
                    Fecha inicio
                  </label>
                  <input
                    id="area-start"
                    type="date"
                    value={draftStartDate}
                    onChange={(e) => setDraftStartDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#F7F8FA] border border-[#E2E6EC] rounded-lg text-[#1A1F2B] font-mono tabular-nums"
                  />
                </div>

                <div>
                  <label
                    htmlFor="area-last"
                    className="block text-xs font-medium text-[#4E5869] mb-1.5"
                  >
                    Último repaso
                  </label>
                  <input
                    id="area-last"
                    type="date"
                    value={draftLastReview}
                    onChange={(e) => setDraftLastReview(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#F7F8FA] border border-[#E2E6EC] rounded-lg text-[#1A1F2B] font-mono tabular-nums"
                  />
                </div>

                <div>
                  <label
                    htmlFor="area-next"
                    className="block text-xs font-medium text-[#4E5869] mb-1.5"
                  >
                    Próximo repaso
                  </label>
                  <input
                    id="area-next"
                    type="date"
                    value={draftNextReview}
                    onChange={(e) => setDraftNextReview(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#F7F8FA] border border-[#E2E6EC] rounded-lg text-[#1A1F2B] font-mono tabular-nums"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="area-correct"
                      className="block text-xs font-medium text-[#4E5869] mb-1.5"
                    >
                      Aciertos guía
                    </label>
                    <input
                      id="area-correct"
                      type="number"
                      min={0}
                      max={5000}
                      value={draftCorrect}
                      onChange={(e) => setDraftCorrect(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm bg-[#F7F8FA] border border-[#E2E6EC] rounded-lg text-[#1A1F2B] font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="area-total"
                      className="block text-xs font-medium text-[#4E5869] mb-1.5"
                    >
                      Total intentados
                    </label>
                    <input
                      id="area-total"
                      type="number"
                      min={0}
                      max={5000}
                      value={draftTotal}
                      onChange={(e) => setDraftTotal(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm bg-[#F7F8FA] border border-[#E2E6EC] rounded-lg text-[#1A1F2B] font-mono tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="area-notes"
                  className="block text-xs font-medium text-[#4E5869] mb-1.5"
                >
                  Notas y errores frecuentes (máx. 2,000 caracteres)
                </label>
                <textarea
                  id="area-notes"
                  rows={4}
                  maxLength={2000}
                  value={draftNotes}
                  onChange={(e) => setDraftNotes(e.target.value)}
                  placeholder="Anota los reactivos de la guía que te costaron trabajo, páginas pendientes o dudas por repasar..."
                  className="w-full px-3 py-2 text-sm bg-[#F7F8FA] border border-[#E2E6EC] rounded-lg text-[#1A1F2B] leading-relaxed"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E6EC]">
                <div className="text-xs text-[#0F766E] font-medium">
                  {saveToast || (draftConfidence >= 1 && draftConfidence <= 2
                    ? 'Sugerencia: con confianza 1–2 cambia a tutoriales paso a paso y repite el parcial.'
                    : '')}
                </div>
                <button
                  type="submit"
                  disabled={savingForm}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#6C1D45] hover:bg-[#541536] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  <Save className="w-4 h-4" aria-hidden="true" />
                  {savingForm ? 'Guardando...' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
