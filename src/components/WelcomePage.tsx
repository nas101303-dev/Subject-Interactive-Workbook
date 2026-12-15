import { ArrowRight, BookOpen, GraduationCap, UserCheck } from 'lucide-react';
import { HERO_IMAGE_PATH } from '../lib/covers';
import type { AppMode } from '../types';
import { AuthDiagnosticNotice, type AuthErrorState } from './AuthDiagnosticNotice';

interface WelcomePageProps {
  mode: AppMode;
  userEmail: string | null;
  isLecturer: boolean;
  authError: AuthErrorState | null;
  onRetryRedirect: () => void;
  subjectCount: number;
  chapterCount: number;
  workbookCount: number;
  onSelectMode: (mode: AppMode) => void;
  onExploreSubjects: () => void;
}

export function WelcomePage({
  mode,
  userEmail,
  isLecturer,
  authError,
  onRetryRedirect,
  subjectCount,
  chapterCount,
  workbookCount,
  onSelectMode,
  onExploreSubjects,
}: WelcomePageProps) {
  return (
    <section
      id="welcome-section"
      aria-labelledby="welcome-heading"
      className="space-y-6"
    >
      {/* Main Welcome Hero Card */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 md:p-8 flex flex-col justify-between gap-6">
          <div>
            <p className="text-xs font-mono text-slate-500 mb-2">
              TVETMARA Kemaman · Diploma in Petroleum Engineering Technology (Onshore Operation)
            </p>
            <h1
              id="welcome-heading"
              className="text-3xl md:text-4xl font-bold font-display text-slate-900 tracking-tight [text-wrap:balance] max-w-2xl mb-3"
            >
              Onshore Operation by Mr. Nasrullah
            </h1>
            <p className="text-sm font-semibold text-blue-800 mb-3">
              Prepared by Muhd Nasrullah bin Barom · Onshore Petroleum Engineering Lecturer
            </p>
            <p className="text-sm md:text-base text-slate-600 leading-relaxed max-w-xl">
              Welcome to our interactive digital workbook portal for TVETMARA Kemaman trainees.
              This platform brings together hands-on onshore wellhead operations, surface
              production control, and separation process workbooks organized clearly by subject and
              syllabus topic. Select your subject, pick a topic, and practice at your own pace.
            </p>
          </div>

          <div className="space-y-4">
            {/* Two-Mode Workspace Switcher & Direct CTA */}
            <div className="flex flex-wrap items-center gap-3">
              <div
                role="tablist"
                aria-label="Workspace Mode"
                className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'student'}
                  onClick={() => onSelectMode('student')}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    mode === 'student'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <GraduationCap className="w-4 h-4" />
                  Student Mode
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'lecturer'}
                  onClick={() => onSelectMode('lecturer')}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    mode === 'lecturer'
                      ? 'bg-blue-700 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <BookOpen className="w-4 h-4" />
                  Lecturer Mode
                </button>
              </div>

              {mode === 'student' && (
                <button
                  type="button"
                  onClick={onExploreSubjects}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  Browse Subjects
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              {userEmail && (
                <span className="text-xs text-slate-500 font-mono">
                  Signed in: {userEmail} ({isLecturer ? 'Lecturer' : 'Student'})
                </span>
              )}
            </div>

            <AuthDiagnosticNotice error={authError} onRetryRedirect={onRetryRedirect} />

            {/* Tabular Curriculum Summary */}
            <div className="pt-4 border-t border-slate-100 grid grid-cols-3 gap-4 max-w-md">
              <div>
                <div className="text-lg font-semibold font-mono tabular-nums text-slate-900">
                  {subjectCount}
                </div>
                <div className="text-xs text-slate-500">Published Subjects</div>
              </div>
              <div>
                <div className="text-lg font-semibold font-mono tabular-nums text-slate-900">
                  {chapterCount}
                </div>
                <div className="text-xs text-slate-500">Syllabus Topics</div>
              </div>
              <div>
                <div className="text-lg font-semibold font-mono tabular-nums text-slate-900">
                  {workbookCount}
                </div>
                <div className="text-xs text-slate-500">Interactive Workbooks</div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 min-h-[240px] bg-gradient-to-br from-slate-800 via-slate-700 to-slate-900 relative overflow-hidden">
          <img
            src={HERO_IMAGE_PATH}
            alt="TVETMARA Kemaman onshore petroleum engineering training lab with wellhead manual and pipeline diagram"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover lg:h-full"
          />
        </div>
      </div>

      {/* Lecturer Introduction & 3-Step Student Guide */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 md:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-5 space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-slate-500">
            <UserCheck className="w-4 h-4 text-blue-700" />
            <span>Course Instructor Introduction</span>
          </div>
          <h2 className="text-xl font-semibold font-display text-slate-900">
            Muhd Nasrullah bin Barom
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Lecturer for the Diploma in Petroleum Engineering Technology (Onshore Operation) at
            TVETMARA Kemaman. These interactive workbooks are designed to reinforce practical
            field procedures, surface equipment isolation, and process troubleshooting before
            workshop and plant assessments.
          </p>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="text-xs font-mono text-blue-700 font-semibold mb-1">01. Subject</div>
            <div className="text-sm font-semibold text-slate-900 mb-1">Pick Your Course</div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Start by selecting an onshore petroleum engineering subject from the catalog below.
            </p>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="text-xs font-mono text-blue-700 font-semibold mb-1">02. Topic</div>
            <div className="text-sm font-semibold text-slate-900 mb-1">Select Syllabus Unit</div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Browse the unit syllabus and click any topic workbook to load its interactive view.
            </p>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="text-xs font-mono text-blue-700 font-semibold mb-1">03. Practice</div>
            <div className="text-sm font-semibold text-slate-900 mb-1">Run Simulation</div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Adjust parameters, test procedures, and answer concept checks directly in your
              browser.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
