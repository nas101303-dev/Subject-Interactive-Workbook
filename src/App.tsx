import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import { type AuthErrorState } from './components/AuthDiagnosticNotice';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { LecturerWorkspace } from './components/LecturerWorkspace';
import { RoleGuideSection } from './components/RoleGuideSection';
import { StudentWorkspace } from './components/StudentWorkspace';
import { WelcomePage } from './components/WelcomePage';
import { auth, googleProvider } from './lib/firebase';
import { fetchCurriculumData, syncSignedInUser } from './lib/firestoreApi';
import type { AppMode, Chapter, Subject, Workbook } from './types';

function WorkspaceApp() {
  const [mode, setMode] = useState<AppMode>('student');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<AuthErrorState | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLecturer, setIsLecturer] = useState(false);

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [workbooks, setWorkbooks] = useState<Workbook[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [selectedWorkbookId, setSelectedWorkbookId] = useState<string | null>(null);

  useEffect(() => {
    try {
      getRedirectResult(auth)
        .then((result) => {
          if (result?.user) {
            setMode('lecturer');
          }
        })
        .catch((err) => {
          const code = (err as { code?: string })?.code || '';
          setAuthError({
            code,
            message: err instanceof Error ? err.message : 'Redirect sign-in failed.',
          });
        });
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      setAuthError({
        code,
        message: err instanceof Error ? err.message : 'Unable to check redirect sign-in.',
      });
    }

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setIsLecturer(false);
        setAuthReady(true);
        return;
      }
      try {
        const roleState = await syncSignedInUser(nextUser);
        setIsAdmin(roleState.isAdmin);
        setIsLecturer(roleState.isLecturer);
      } catch (err) {
        setAuthError({
          code: '',
          message: err instanceof Error ? err.message : 'Unable to verify account role.',
        });
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, []);

  const loadCurriculum = useCallback(async () => {
    if (!authReady) return;
    setDataLoading(true);
    setDataError(null);
    try {
      const data = await fetchCurriculumData(isLecturer);
      setSubjects(data.subjects);
      setChapters(data.chapters);
      setWorkbooks(data.workbooks);
    } catch (err) {
      let msg = err instanceof Error ? err.message : 'Unable to load subjects from database.';
      try {
        const parsed = JSON.parse(msg) as { error?: string };
        if (parsed.error) msg = parsed.error;
      } catch {
        // plain string
      }
      setDataError(msg);
    } finally {
      setDataLoading(false);
    }
  }, [authReady, isLecturer]);

  useEffect(() => {
    void loadCurriculum();
  }, [loadCurriculum]);

  const handleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setMode('lecturer');
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      setAuthError({
        code,
        message: err instanceof Error ? err.message : 'Sign-in was cancelled or failed.',
      });
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRedirectSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithRedirect(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      setAuthError({
        code,
        message: err instanceof Error ? err.message : 'Redirect sign-in failed.',
      });
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signOut(auth);
      setMode('student');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAuthAction = () => {
    if (user) {
      void handleSignOut();
    } else {
      void handleSignIn();
    }
  };

  const handleNavigateSection = (target: 'welcome' | 'subjects' | 'studio' | 'guide') => {
    if (target === 'welcome') {
      setMode('student');
      setSelectedSubjectId(null);
      setSelectedWorkbookId(null);
      requestAnimationFrame(() => {
        document.getElementById('welcome-section')?.scrollIntoView({ behavior: 'smooth' });
      });
      return;
    }
    if (target === 'studio') {
      setMode('lecturer');
      requestAnimationFrame(() => {
        document.getElementById('studio-section')?.scrollIntoView({ behavior: 'smooth' });
      });
      return;
    }
    if (target === 'subjects') {
      setMode('student');
      setSelectedSubjectId(null);
      setSelectedWorkbookId(null);
      requestAnimationFrame(() => {
        document.getElementById('subjects-section')?.scrollIntoView({ behavior: 'smooth' });
      });
      return;
    }
    document.getElementById('guide-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  // In Student Mode, strictly display published items even when previewed by a lecturer
  const studentSubjects = useMemo(
    () => subjects.filter((s) => s.visibility === 'public'),
    [subjects]
  );
  const studentSubjectIds = useMemo(
    () => new Set(studentSubjects.map((s) => s.id)),
    [studentSubjects]
  );
  const studentChapters = useMemo(
    () => chapters.filter((c) => c.visibility === 'public' && studentSubjectIds.has(c.subjectId)),
    [chapters, studentSubjectIds]
  );
  const studentChapterIds = useMemo(
    () => new Set(studentChapters.map((c) => c.id)),
    [studentChapters]
  );
  const studentWorkbooks = useMemo(
    () =>
      workbooks.filter(
        (w) =>
          w.visibility === 'public' &&
          studentSubjectIds.has(w.subjectId) &&
          studentChapterIds.has(w.chapterId)
      ),
    [workbooks, studentSubjectIds, studentChapterIds]
  );

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        mode={mode}
        user={user}
        onNavigateSection={handleNavigateSection}
        onAuthAction={handleAuthAction}
        authBusy={authBusy}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 py-8 space-y-10">
        {/* Welcome Page featuring Muhd Nasrullah bin Barom & Mode Switcher */}
        <WelcomePage
          mode={mode}
          userEmail={user?.email ?? null}
          isLecturer={isLecturer}
          authError={authError}
          onRetryRedirect={() => void handleRedirectSignIn()}
          subjectCount={studentSubjects.length}
          chapterCount={studentChapters.length}
          workbookCount={studentWorkbooks.length}
          onSelectMode={(nextMode) => {
            setMode(nextMode);
            if (nextMode === 'student') {
              setSelectedSubjectId(null);
              setSelectedWorkbookId(null);
            }
          }}
          onExploreSubjects={() => {
            setMode('student');
            setSelectedSubjectId(null);
            setSelectedWorkbookId(null);
            requestAnimationFrame(() => {
              document.getElementById('subjects-section')?.scrollIntoView({ behavior: 'smooth' });
            });
          }}
        />

        {dataError && (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 text-red-900 rounded-xl px-4 py-3 text-sm flex flex-wrap items-center justify-between gap-3"
          >
            <span>Could not load subjects: {dataError}</span>
            <button
              type="button"
              onClick={() => void loadCurriculum()}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg cursor-pointer whitespace-nowrap"
            >
              Retry
            </button>
          </div>
        )}

        {/* Active Mode Workspace */}
        {mode === 'student' ? (
          <StudentWorkspace
            subjects={studentSubjects}
            chapters={studentChapters}
            workbooks={studentWorkbooks}
            loading={dataLoading}
            selectedSubjectId={selectedSubjectId}
            selectedWorkbookId={selectedWorkbookId}
            onSelectSubject={(id) => {
              setSelectedSubjectId(id);
              setSelectedWorkbookId(null);
            }}
            onSelectWorkbook={(id) => setSelectedWorkbookId(id)}
          />
        ) : (
          <LecturerWorkspace
            user={user}
            authReady={authReady}
            authBusy={authBusy}
            authError={authError}
            isAdmin={isAdmin}
            isLecturer={isLecturer}
            subjects={subjects}
            chapters={chapters}
            workbooks={workbooks}
            loading={dataLoading}
            onSignIn={() => void handleSignIn()}
            onRetryRedirect={() => void handleRedirectSignIn()}
            onSignOut={() => void handleSignOut()}
            onSwitchToStudent={() => {
              setMode('student');
              setSelectedSubjectId(null);
              setSelectedWorkbookId(null);
            }}
            onRefreshData={loadCurriculum}
          />
        )}

        <RoleGuideSection />
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1440px] mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            Onshore Operation by Mr. Nasrullah · TVETMARA Kemaman — Diploma in Petroleum
            Engineering Technology (Onshore Operation)
          </span>
          <span>Student Read-Only Sandbox · Authenticated Lecturer Authoring</span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceApp />
    </ErrorBoundary>
  );
}
