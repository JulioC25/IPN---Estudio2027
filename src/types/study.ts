export type AreaStatus = 'pendiente' | 'en_curso' | 'dominada';

export type ReviewStage = 1 | 3 | 7 | 14;

export type FlashcardRating = 'dificil' | 'bien' | 'facil';

export type SimulacroType = 'diagnostico' | 'parcial' | 'completo' | 'mini';

export type SubjectKey =
  | 'matematicas'
  | 'competencia_escrita'
  | 'competencia_lectora'
  | 'quimica'
  | 'fisica'
  | 'historia'
  | 'ingles'
  | 'biologia';

export type AppView = 'inicio' | 'areas' | 'calendario' | 'simulacros' | 'guia';

export type AreaTab = 'resumen' | 'tarjetas' | 'quiz' | 'seguimiento';

export type AreaGroupKey =
  | 'A01'
  | 'A02'
  | 'A03a'
  | 'A03b'
  | 'A03c'
  | 'A04'
  | 'A05'
  | 'A06'
  | 'A07';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface OfficialSubject {
  key: SubjectKey;
  label: string;
  shortLabel: string;
  itemCount: number;
  contentSummary: string;
  areaIds: string[];
  accentGroup: 'ipn' | 'study' | 'mastery';
}

export interface MasteryCriterion {
  id: string;
  label: string;
}

export interface SubtopicItem {
  title: string;
  detail?: string;
  highWeight?: boolean;
}

export interface AreaDefinition {
  id: string; // ID inmutable: A01.1, A01.2, ..., A07
  docId: string; // ID seguro para Firestore: A01_1, A01_2, ..., A07
  groupKey: AreaGroupKey;
  groupTitle: string;
  subjectKey: SubjectKey;
  name: string;
  shortName: string;
  temarioPage: string;
  rcPages: string;
  estimatedItems: string;
  hours: number;
  prerequisite: string;
  subtopics: SubtopicItem[];
  criteria: MasteryCriterion[];
  formulasAndErrors?: string[];
  summaryNote?: string;
}

export interface FlashcardItem {
  id: string;
  areaId: string;
  prompt: string;
  hint?: string;
  answer: string;
  formula?: string;
}

export interface QuizQuestion {
  id: string;
  areaId: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  topic: string;
}

export interface CalendarWeek {
  weekNumber: number;
  startDate: string; // ISO YYYY-MM-DD (lunes)
  startLabel: string; // ej. "21-dic"
  stemPlan: string;
  fridayPlan: string;
  saturdayMilestone: string;
  milestoneType: 'repaso' | 'diagnostico' | 'parcial' | 'simulacro' | 'simulacro_opcional' | 'descanso';
  areaIds: string[];
  isHolidayWeek?: boolean;
  isBufferWeek?: boolean;
  isFinalWeek?: boolean;
  availableDays: DaySlot[];
  dayNotes?: Partial<Record<DaySlot, string>>;
}

export type DaySlot = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat';

export interface AdminMilestone {
  id: string;
  when: string;
  what: string;
  note: string;
}

export interface UserProfile {
  ownerId: string;
  displayName: string;
  email: string;
  targetExamDate: string;
  dailyGoalMinutes: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AreaProgress {
  ownerId: string;
  areaId: string;
  status: AreaStatus;
  startDate: string;
  lastReviewDate: string;
  nextReviewDate: string;
  confidence: number; // 0 = sin calificar, 1..5
  practiceCorrect: number;
  practiceTotal: number;
  completedCriteria: string[];
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FlashcardState {
  ownerId: string;
  areaId: string;
  stage: ReviewStage;
  dueDate: string;
  lastRating: FlashcardRating;
  reviewCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CalendarCheck {
  ownerId: string;
  weekNumber: number;
  completedSlots: DaySlot[];
  saturdayDone: boolean;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SimulacroRecord {
  id: string;
  ownerId: string;
  type: SimulacroType;
  title: string;
  date: string;
  durationMinutes: number;
  totalItems: number;
  totalCorrect: number;
  scoresBySubject: Partial<Record<SubjectKey, number>>;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminMilestoneState {
  ownerId: string;
  done: boolean;
  note: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserStudyData {
  profile: UserProfile | null;
  areaProgress: Record<string, AreaProgress>; // clave = area.id (ej. "A01.1")
  flashcardState: Record<string, FlashcardState>; // clave = card.id
  calendarChecks: Record<number, CalendarCheck>; // clave = weekNumber
  simulacros: SimulacroRecord[];
  adminMilestones: Record<string, AdminMilestoneState>;
}

export interface AdjustmentAdvice {
  id: string;
  severity: 'info' | 'warn' | 'mastery';
  title: string;
  description: string;
  actionLabel?: string;
  targetAreaId?: string;
  targetView?: AppView;
}
