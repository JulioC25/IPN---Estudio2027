import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  type AdminMilestoneState,
  type AreaProgress,
  type CalendarCheck,
  type DaySlot,
  type FlashcardRating,
  type FlashcardState,
  OperationType,
  type ReviewStage,
  type SimulacroRecord,
  type UserProfile,
  type UserStudyData,
} from '../types/study';
import { areaIdToDocId, DEFAULT_EXAM_DATE, weekNumberToId } from './studyUtils';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();

export async function signInWithGoogle(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function logOut(): Promise<void> {
  await signOut(auth);
}

function clampString(value: string, max: number): string {
  return value.trim().slice(0, max);
}

export function createEmptyUserData(): UserStudyData {
  return {
    profile: null,
    areaProgress: {},
    flashcardState: {},
    calendarChecks: {},
    simulacros: [],
    adminMilestones: {},
  };
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const fallbackName =
      user.displayName?.trim() ||
      (user.email ? user.email.split('@')[0] : 'Estudiante IPN');
    const payload = {
      ownerId: user.uid,
      displayName: clampString(fallbackName, 120) || 'Estudiante IPN',
      email: (user.email || '').slice(0, 160),
      targetExamDate: DEFAULT_EXAM_DATE,
      dailyGoalMinutes: 60,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return {
      ownerId: payload.ownerId,
      displayName: payload.displayName,
      email: payload.email,
      targetExamDate: payload.targetExamDate,
      dailyGoalMinutes: payload.dailyGoalMinutes,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserSettings(
  userId: string,
  updates: { targetExamDate: string; dailyGoalMinutes: number; displayName: string; email: string },
): Promise<void> {
  const path = `users/${userId}`;
  const ref = doc(db, 'users', userId);
  try {
    await updateDoc(ref, {
      displayName: clampString(updates.displayName, 120) || 'Estudiante IPN',
      email: updates.email.slice(0, 160),
      targetExamDate: updates.targetExamDate.slice(0, 10),
      dailyGoalMinutes: Math.max(15, Math.min(240, Math.round(updates.dailyGoalMinutes))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadAllUserStudyData(user: User): Promise<UserStudyData> {
  const uid = user.uid;
  const profile = await ensureUserProfile(user);

  const areaPath = `users/${uid}/areaProgress`;
  const flashPath = `users/${uid}/flashcardState`;
  const calPath = `users/${uid}/calendarChecks`;
  const simPath = `users/${uid}/simulacros`;
  const adminPath = `users/${uid}/adminMilestones`;

  const [areaSnap, flashSnap, calSnap, simSnap, adminSnap] = await Promise.all([
    getDocs(query(collection(db, areaPath), where('ownerId', '==', uid), limit(30))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, areaPath),
    ),
    getDocs(query(collection(db, flashPath), where('ownerId', '==', uid), limit(250))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, flashPath),
    ),
    getDocs(query(collection(db, calPath), where('ownerId', '==', uid), limit(40))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, calPath),
    ),
    getDocs(query(collection(db, simPath), where('ownerId', '==', uid), limit(60))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, simPath),
    ),
    getDocs(query(collection(db, adminPath), where('ownerId', '==', uid), limit(30))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, adminPath),
    ),
  ]);

  const areaProgress: Record<string, AreaProgress> = {};
  areaSnap.forEach((d) => {
    const data = d.data() as AreaProgress;
    areaProgress[data.areaId] = data;
  });

  const flashcardState: Record<string, FlashcardState> = {};
  flashSnap.forEach((d) => {
    flashcardState[d.id] = d.data() as FlashcardState;
  });

  const calendarChecks: Record<number, CalendarCheck> = {};
  calSnap.forEach((d) => {
    const data = d.data() as CalendarCheck;
    calendarChecks[data.weekNumber] = data;
  });

  const simulacros: SimulacroRecord[] = [];
  simSnap.forEach((d) => {
    const data = d.data() as Omit<SimulacroRecord, 'id'>;
    simulacros.push({ id: d.id, ...data });
  });
  simulacros.sort((a, b) => b.date.localeCompare(a.date));

  const adminMilestones: Record<string, AdminMilestoneState> = {};
  adminSnap.forEach((d) => {
    adminMilestones[d.id] = d.data() as AdminMilestoneState;
  });

  return {
    profile,
    areaProgress,
    flashcardState,
    calendarChecks,
    simulacros,
    adminMilestones,
  };
}

export async function saveAreaProgress(
  userId: string,
  progress: Omit<AreaProgress, 'createdAt' | 'updatedAt'>,
  isExisting: boolean,
): Promise<void> {
  const docId = areaIdToDocId(progress.areaId);
  const path = `users/${userId}/areaProgress/${docId}`;
  const ref = doc(db, 'users', userId, 'areaProgress', docId);

  const safeTotal = Math.max(0, Math.min(5000, Math.round(progress.practiceTotal)));
  const safeCorrect = Math.max(0, Math.min(safeTotal, Math.round(progress.practiceCorrect)));
  const safeConfidence = Math.max(0, Math.min(5, Math.round(progress.confidence)));
  const safeCriteria = progress.completedCriteria.slice(0, 15).map((c) => c.slice(0, 64));
  const safeNotes = progress.notes.slice(0, 2000);

  try {
    if (isExisting) {
      await updateDoc(ref, {
        status: progress.status,
        startDate: progress.startDate,
        lastReviewDate: progress.lastReviewDate,
        nextReviewDate: progress.nextReviewDate,
        confidence: safeConfidence,
        practiceCorrect: safeCorrect,
        practiceTotal: safeTotal,
        completedCriteria: safeCriteria,
        notes: safeNotes,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: userId,
        areaId: progress.areaId,
        status: progress.status,
        startDate: progress.startDate,
        lastReviewDate: progress.lastReviewDate,
        nextReviewDate: progress.nextReviewDate,
        confidence: safeConfidence,
        practiceCorrect: safeCorrect,
        practiceTotal: safeTotal,
        completedCriteria: safeCriteria,
        notes: safeNotes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function saveFlashcardState(
  userId: string,
  cardId: string,
  state: {
    areaId: string;
    stage: ReviewStage;
    dueDate: string;
    lastRating: FlashcardRating;
    reviewCount: number;
  },
  isExisting: boolean,
): Promise<void> {
  const path = `users/${userId}/flashcardState/${cardId}`;
  const ref = doc(db, 'users', userId, 'flashcardState', cardId);

  try {
    if (isExisting) {
      await updateDoc(ref, {
        stage: state.stage,
        dueDate: state.dueDate,
        lastRating: state.lastRating,
        reviewCount: Math.max(1, Math.min(10000, Math.round(state.reviewCount))),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: userId,
        areaId: state.areaId,
        stage: state.stage,
        dueDate: state.dueDate,
        lastRating: state.lastRating,
        reviewCount: Math.max(1, Math.min(10000, Math.round(state.reviewCount))),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function saveCalendarCheck(
  userId: string,
  check: {
    weekNumber: number;
    completedSlots: DaySlot[];
    saturdayDone: boolean;
    notes: string;
  },
  isExisting: boolean,
): Promise<void> {
  const weekId = weekNumberToId(check.weekNumber);
  const path = `users/${userId}/calendarChecks/${weekId}`;
  const ref = doc(db, 'users', userId, 'calendarChecks', weekId);

  const safeSlots = Array.from(new Set(check.completedSlots)).slice(0, 7);
  const safeNotes = check.notes.slice(0, 500);

  try {
    if (isExisting) {
      await updateDoc(ref, {
        completedSlots: safeSlots,
        saturdayDone: check.saturdayDone,
        notes: safeNotes,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: userId,
        weekNumber: check.weekNumber,
        completedSlots: safeSlots,
        saturdayDone: check.saturdayDone,
        notes: safeNotes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function saveSimulacroRecord(
  userId: string,
  record: Omit<SimulacroRecord, 'ownerId' | 'createdAt' | 'updatedAt'>,
  isExisting: boolean,
): Promise<void> {
  const path = `users/${userId}/simulacros/${record.id}`;
  const ref = doc(db, 'users', userId, 'simulacros', record.id);

  const safeTotal = Math.max(1, Math.min(200, Math.round(record.totalItems)));
  const safeCorrect = Math.max(0, Math.min(safeTotal, Math.round(record.totalCorrect)));
  const safeDuration = Math.max(1, Math.min(300, Math.round(record.durationMinutes)));
  const safeTitle = clampString(record.title, 120) || 'Simulacro IPN';
  const safeNotes = record.notes.slice(0, 1500);

  const cleanScores: Record<string, number> = {};
  const maxBySubject: Record<string, number> = {
    matematicas: 37,
    competencia_escrita: 20,
    competencia_lectora: 20,
    quimica: 17,
    fisica: 17,
    historia: 10,
    ingles: 10,
    biologia: 9,
  };
  for (const [k, v] of Object.entries(record.scoresBySubject)) {
    if (k in maxBySubject && typeof v === 'number' && !Number.isNaN(v)) {
      cleanScores[k] = Math.max(0, Math.min(maxBySubject[k], Math.round(v)));
    }
  }

  try {
    if (isExisting) {
      await updateDoc(ref, {
        type: record.type,
        title: safeTitle,
        date: record.date,
        durationMinutes: safeDuration,
        totalItems: safeTotal,
        totalCorrect: safeCorrect,
        scoresBySubject: cleanScores,
        notes: safeNotes,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: userId,
        type: record.type,
        title: safeTitle,
        date: record.date,
        durationMinutes: safeDuration,
        totalItems: safeTotal,
        totalCorrect: safeCorrect,
        scoresBySubject: cleanScores,
        notes: safeNotes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteSimulacroRecord(userId: string, simId: string): Promise<void> {
  const path = `users/${userId}/simulacros/${simId}`;
  const ref = doc(db, 'users', userId, 'simulacros', simId);
  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveAdminMilestoneState(
  userId: string,
  milestoneId: string,
  state: { done: boolean; note: string },
  isExisting: boolean,
): Promise<void> {
  const path = `users/${userId}/adminMilestones/${milestoneId}`;
  const ref = doc(db, 'users', userId, 'adminMilestones', milestoneId);
  try {
    if (isExisting) {
      await updateDoc(ref, {
        done: state.done,
        note: state.note.slice(0, 500),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: userId,
        done: state.done,
        note: state.note.slice(0, 500),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}
