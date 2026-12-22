/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AreasView } from './components/AreasView';
import { CalendarView } from './components/CalendarView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GuideView } from './components/GuideView';
import { HomeView } from './components/HomeView';
import { SimulacrosView } from './components/SimulacrosView';
import { TopBar } from './components/TopBar';
import {
  auth,
  createEmptyUserData,
  deleteSimulacroRecord,
  loadAllUserStudyData,
  logOut,
  saveAdminMilestoneState,
  saveAreaProgress,
  saveCalendarCheck,
  saveFlashcardState,
  saveSimulacroRecord,
  signInWithGoogle,
  updateUserSettings,
} from './lib/firebase';
import { DEFAULT_EXAM_DATE } from './lib/studyUtils';
import {
  type AppView,
  type AreaProgress,
  type AreaTab,
  type DaySlot,
  type FlashcardRating,
  type ReviewStage,
  type SimulacroRecord,
  type UserStudyData,
} from './types/study';

function StudyPlatform() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [userData, setUserData] = useState<UserStudyData>(createEmptyUserData());
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const [currentView, setCurrentView] = useState<AppView>('inicio');
  const [selectedAreaId, setSelectedAreaId] = useState<string>('A01.1');
  const [activeAreaTab, setActiveAreaTab] = useState<AreaTab>('resumen');

  const showBanner = useCallback((msg: string) => {
    setBannerMsg(msg);
    window.setTimeout(() => {
      setBannerMsg((prev) => (prev === msg ? null : prev));
    }, 3500);
  }, []);

  // Suscripción única a Firebase Auth y carga inicial de datos del usuario
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
      if (!nextUser) {
        setUserData(createEmptyUserData());
        return;
      }
      setDataLoading(true);
      try {
        const loaded = await loadAllUserStudyData(nextUser);
        setUserData(loaded);
      } catch (err) {
        console.error(err);
        showBanner('No se pudieron cargar tus datos de la nube. Intenta recargar.');
      } finally {
        setDataLoading(false);
      }
    });
    return unsubscribe;
  }, [showBanner]);

  const signInInFlightRef = useRef(false);

  const handleSignIn = async () => {
    if (signInInFlightRef.current) return;
    signInInFlightRef.current = true;
    try {
      await signInWithGoogle();
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        showBanner('Inicio de sesión cancelado. Vuelve a intentarlo cuando quieras guardar tu progreso.');
      } else if (code === 'auth/cancelled-popup-request') {
        // Otra ventana emergente reemplazó la anterior; no mostrar error.
      } else if (code === 'auth/popup-blocked') {
        showBanner('El navegador bloqueó la ventana de Google. Permite ventanas emergentes para este sitio e intenta de nuevo.');
      } else if (code === 'auth/unauthorized-domain') {
        console.error('Error al iniciar sesión:', err);
        showBanner('Este dominio no está autorizado para iniciar sesión en Firebase.');
      } else {
        console.error('Error al iniciar sesión:', err);
        showBanner('No se pudo completar el inicio de sesión con Google.');
      }
    } finally {
      signInInFlightRef.current = false;
    }
  };

  const handleSignOut = async () => {
    try {
      await logOut();
      showBanner('Sesión cerrada.');
    } catch (err) {
      console.error(err);
    }
  };

  const handleRequireSignIn = () => {
    showBanner('Inicia sesión con Google para guardar tus cambios en la nube.');
  };

  const handleOpenArea = (areaId: string, tab: AreaTab = 'resumen') => {
    setSelectedAreaId(areaId);
    setActiveAreaTab(tab);
    setCurrentView('areas');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (view: AppView) => {
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveAreaProgress = async (
    progress: Omit<AreaProgress, 'createdAt' | 'updatedAt'>,
  ) => {
    if (!user) return;
    const isExisting = Boolean(userData.areaProgress[progress.areaId]);
    const payload: AreaProgress = { ...progress, ownerId: user.uid };
    await saveAreaProgress(user.uid, payload, isExisting);
    setUserData((prev) => ({
      ...prev,
      areaProgress: {
        ...prev.areaProgress,
        [progress.areaId]: payload,
      },
    }));
  };

  const handleRateFlashcard = async (
    cardId: string,
    areaId: string,
    rating: FlashcardRating,
    nextStage: ReviewStage,
    dueDate: string,
  ) => {
    if (!user) return;
    const prevState = userData.flashcardState[cardId];
    const isExisting = Boolean(prevState);
    const reviewCount = (prevState?.reviewCount || 0) + 1;
    await saveFlashcardState(
      user.uid,
      cardId,
      { areaId, stage: nextStage, dueDate, lastRating: rating, reviewCount },
      isExisting,
    );
    setUserData((prev) => ({
      ...prev,
      flashcardState: {
        ...prev.flashcardState,
        [cardId]: {
          ownerId: user.uid,
          areaId,
          stage: nextStage,
          dueDate,
          lastRating: rating,
          reviewCount,
        },
      },
    }));
  };

  const handleToggleCalendarDay = async (weekNumber: number, slot: DaySlot) => {
    if (!user) return;
    const existing = userData.calendarChecks[weekNumber];
    const isExisting = Boolean(existing);
    const currentSlots = existing?.completedSlots || [];
    const hasSlot = currentSlots.includes(slot);
    const nextSlots = hasSlot
      ? currentSlots.filter((s) => s !== slot)
      : [...currentSlots, slot];
    const nextSatDone = slot === 'sat' ? !hasSlot : Boolean(existing?.saturdayDone);

    await saveCalendarCheck(
      user.uid,
      {
        weekNumber,
        completedSlots: nextSlots,
        saturdayDone: nextSatDone,
        notes: existing?.notes || '',
      },
      isExisting,
    );
    setUserData((prev) => ({
      ...prev,
      calendarChecks: {
        ...prev.calendarChecks,
        [weekNumber]: {
          ownerId: user.uid,
          weekNumber,
          completedSlots: nextSlots,
          saturdayDone: nextSatDone,
          notes: existing?.notes || '',
        },
      },
    }));
  };

  const handleUpdateExamDate = async (newDate: string) => {
    if (!user || !userData.profile) return;
    await updateUserSettings(user.uid, {
      displayName: userData.profile.displayName,
      email: userData.profile.email,
      targetExamDate: newDate,
      dailyGoalMinutes: userData.profile.dailyGoalMinutes,
    });
    setUserData((prev) =>
      prev.profile
        ? {
            ...prev,
            profile: { ...prev.profile, targetExamDate: newDate },
          }
        : prev,
    );
    showBanner('Fecha estimada del examen actualizada.');
  };

  const handleSaveSimulacro = async (
    record: Omit<SimulacroRecord, 'ownerId' | 'createdAt' | 'updatedAt'>,
  ) => {
    if (!user) return;
    const isExisting = userData.simulacros.some((s) => s.id === record.id);
    await saveSimulacroRecord(user.uid, record, isExisting);
    const saved: SimulacroRecord = { ...record, ownerId: user.uid };
    setUserData((prev) => {
      const nextList = [saved, ...prev.simulacros.filter((s) => s.id !== record.id)];
      nextList.sort((a, b) => b.date.localeCompare(a.date));
      return { ...prev, simulacros: nextList };
    });
    showBanner('Simulacro guardado en tu cuenta.');
  };

  const handleDeleteSimulacro = async (simId: string) => {
    if (!user) return;
    await deleteSimulacroRecord(user.uid, simId);
    setUserData((prev) => ({
      ...prev,
      simulacros: prev.simulacros.filter((s) => s.id !== simId),
    }));
    showBanner('Registro eliminado.');
  };

  const handleToggleAdminMilestone = async (milestoneId: string) => {
    if (!user) return;
    const existing = userData.adminMilestones[milestoneId];
    const nextDone = !existing?.done;
    await saveAdminMilestoneState(
      user.uid,
      milestoneId,
      { done: nextDone, note: existing?.note || '' },
      Boolean(existing),
    );
    setUserData((prev) => ({
      ...prev,
      adminMilestones: {
        ...prev.adminMilestones,
        [milestoneId]: {
          ownerId: user.uid,
          done: nextDone,
          note: existing?.note || '',
        },
      },
    }));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#1A1F2B]">
      <TopBar
        currentView={currentView}
        onNavigate={handleNavigate}
        user={user}
        authLoading={authLoading}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      {bannerMsg && (
        <div
          role="status"
          className="bg-[#1A1F2B] text-white text-sm text-center px-4 py-2.5"
        >
          {bannerMsg}
        </div>
      )}

      <main className="flex-1">
        {dataLoading ? (
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16 text-center text-sm text-[#647084]">
            Sincronizando tu progreso en la nube...
          </div>
        ) : (
          <>
            {currentView === 'inicio' && (
              <HomeView
                data={userData}
                isSignedIn={Boolean(user)}
                onSignIn={handleSignIn}
                onOpenArea={handleOpenArea}
                onNavigate={handleNavigate}
              />
            )}

            {currentView === 'areas' && (
              <AreasView
                selectedAreaId={selectedAreaId}
                activeTab={activeAreaTab}
                areaProgress={userData.areaProgress}
                flashcardState={userData.flashcardState}
                isSignedIn={Boolean(user)}
                onSelectArea={setSelectedAreaId}
                onChangeTab={setActiveAreaTab}
                onSaveAreaProgress={handleSaveAreaProgress}
                onRateFlashcard={handleRateFlashcard}
                onRequireSignIn={handleRequireSignIn}
              />
            )}

            {currentView === 'calendario' && (
              <CalendarView
                calendarChecks={userData.calendarChecks}
                targetExamDate={userData.profile?.targetExamDate || DEFAULT_EXAM_DATE}
                isSignedIn={Boolean(user)}
                onToggleDay={handleToggleCalendarDay}
                onUpdateExamDate={handleUpdateExamDate}
                onOpenArea={(areaId) => handleOpenArea(areaId, 'resumen')}
                onRequireSignIn={handleRequireSignIn}
              />
            )}

            {currentView === 'simulacros' && (
              <SimulacrosView
                simulacros={userData.simulacros}
                areaProgress={userData.areaProgress}
                isSignedIn={Boolean(user)}
                onSaveSimulacro={handleSaveSimulacro}
                onDeleteSimulacro={handleDeleteSimulacro}
                onOpenArea={(areaId) => handleOpenArea(areaId, 'seguimiento')}
                onRequireSignIn={handleRequireSignIn}
              />
            )}

            {currentView === 'guia' && (
              <GuideView
                adminMilestones={userData.adminMilestones}
                isSignedIn={Boolean(user)}
                onToggleMilestone={handleToggleAdminMilestone}
                onOpenArea={(areaId) => handleOpenArea(areaId, 'resumen')}
                onRequireSignIn={handleRequireSignIn}
              />
            )}
          </>
        )}
      </main>

      <footer className="border-t border-[#E2E6EC] bg-white mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#647084]">
          <span>Plan Admisión IPN 2027 · Área IyCFM · Basado en Guía IPN 2026</span>
          <span>140 reactivos · 3 h · 97 h de estudio estructurado</span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StudyPlatform />
    </ErrorBoundary>
  );
}
