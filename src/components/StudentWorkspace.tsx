import { useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, ChevronRight, FileCode2, Search } from 'lucide-react';
import { SUBJECT_COVER_ASSETS } from '../lib/covers';
import type { Chapter, Subject, Workbook } from '../types';
import { WorkbookStage } from './WorkbookStage';

interface StudentWorkspaceProps {
  subjects: Subject[];
  chapters: Chapter[];
  workbooks: Workbook[];
  loading: boolean;
  selectedSubjectId: string | null;
  selectedWorkbookId: string | null;
  onSelectSubject: (subjectId: string | null) => void;
  onSelectWorkbook: (workbookId: string | null) => void;
}

export function StudentWorkspace({
  subjects,
  chapters,
  workbooks,
  loading,
  selectedSubjectId,
  selectedWorkbookId,
  onSelectSubject,
  onSelectWorkbook,
}: StudentWorkspaceProps) {
  const [searchQuery, setSearchQuery] = useState('');

  // Only select a subject when the student explicitly clicked one
  const activeSubject = useMemo(
    () => (selectedSubjectId ? subjects.find((s) => s.id === selectedSubjectId) || null : null),
    [subjects, selectedSubjectId]
  );

  const subjectChapters = useMemo(() => {
    if (!activeSubject) return [];
    return chapters
      .filter((c) => c.subjectId === activeSubject.id)
      .sort((a, b) => a.unitNumber - b.unitNumber);
  }, [chapters, activeSubject]);

  const subjectWorkbooks = useMemo(() => {
    if (!activeSubject) return [];
    const q = searchQuery.trim().toLowerCase();
    return workbooks.filter((w) => {
      if (w.subjectId !== activeSubject.id) return false;
      if (!q) return true;
      return (
        w.title.toLowerCase().includes(q) ||
        w.description.toLowerCase().includes(q) ||
        w.fileName.toLowerCase().includes(q)
      );
    });
  }, [workbooks, activeSubject, searchQuery]);

  // Only show an uploaded HTML workbook once the student explicitly selected a topic/workbook
  const activeWorkbook = useMemo(() => {
    if (!activeSubject || !selectedWorkbookId) return null;
    return (
      workbooks.find(
        (w) => w.id === selectedWorkbookId && w.subjectId === activeSubject.id
      ) || null
    );
  }, [activeSubject, workbooks, selectedWorkbookId]);

  const activeChapter = useMemo(() => {
    if (!activeWorkbook) return null;
    return subjectChapters.find((c) => c.id === activeWorkbook.chapterId) || null;
  }, [activeWorkbook, subjectChapters]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-52 bg-white border border-slate-200 rounded-xl animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (subjects.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
        <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-4">
          <BookOpen className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-semibold font-display text-slate-900 mb-2">
          No published subjects yet
        </h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
          Your lecturer has not published any interactive workbooks yet. If you are the course
          lecturer, switch to Lecturer Mode and sign in to create subjects and upload HTML
          workbooks.
        </p>
      </div>
    );
  }

  // STEP 1: Initial Student View — Subject Catalog ONLY (no HTML workbook content shown)
  if (!activeSubject) {
    return (
      <section id="subjects-section" aria-labelledby="student-subjects-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-4 mb-4">
          <div>
            <h2
              id="student-subjects-heading"
              className="text-xl font-semibold font-display text-slate-900"
            >
              Select a Subject
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Click a subject card to view its syllabus topics and choose an interactive workbook.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {subjects.length} {subjects.length === 1 ? 'Subject' : 'Subjects'} Available
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {subjects.map((subject) => {
            const unitCount = chapters.filter((c) => c.subjectId === subject.id).length;
            const wbCount = workbooks.filter((w) => w.subjectId === subject.id).length;
            const cover = SUBJECT_COVER_ASSETS[subject.coverKey] || SUBJECT_COVER_ASSETS.minimal;

            return (
              <button
                key={subject.id}
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  onSelectSubject(subject.id);
                }}
                className="text-left bg-white rounded-xl overflow-hidden transition-all cursor-pointer border border-slate-200 hover:border-blue-700 hover:shadow-sm"
              >
                <div className={`relative h-40 bg-gradient-to-br ${cover.fallbackClass} overflow-hidden`}>
                  {cover.imageUrl ? (
                    <img
                      src={cover.imageUrl}
                      alt={subject.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div
                      className="w-full h-full opacity-50"
                      style={{
                        backgroundImage:
                          'radial-gradient(circle at 1px 1px, rgba(148,163,184,0.35) 1px, transparent 0)',
                        backgroundSize: '18px 18px',
                      }}
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/10 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-white/95 font-mono tabular-nums">
                    <span className="font-semibold tracking-wide">{subject.code}</span>
                    {subject.term && <span>{subject.term}</span>}
                  </div>
                </div>

                <div className="p-5">
                  <h3 className="text-base font-semibold font-display text-slate-900 mb-1.5 line-clamp-1">
                    {subject.title}
                  </h3>
                  <p className="text-sm text-slate-600 line-clamp-2 min-h-[2.5rem] mb-4">
                    {subject.description || 'Interactive syllabus modules and exercises.'}
                  </p>
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-500 font-mono tabular-nums">
                    <span>
                      {unitCount} {unitCount === 1 ? 'Topic' : 'Topics'} · {wbCount}{' '}
                      {wbCount === 1 ? 'Workbook' : 'Workbooks'}
                    </span>
                    <span className="inline-flex items-center gap-1 font-sans font-semibold text-blue-700">
                      View Topics
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  // STEP 2 & 3: Selected Subject View -> Syllabus Topics on Left, Stage on Right (only shows HTML after clicking a topic/workbook)
  return (
    <section
      id="stage-section"
      aria-labelledby="syllabus-stage-heading"
      className="space-y-4"
    >
      {/* Breadcrumb & Back to Subjects Bar */}
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              onSelectWorkbook(null);
              onSelectSubject(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All Subjects
          </button>
          <span className="text-xs font-mono text-slate-400">/</span>
          <span className="text-xs font-mono font-semibold text-blue-700">
            {activeSubject.code}
          </span>
          <span className="text-sm font-semibold font-display text-slate-900 truncate">
            {activeSubject.title}
          </span>
        </div>

        {activeWorkbook && (
          <button
            type="button"
            onClick={() => onSelectWorkbook(null)}
            className="text-xs font-medium text-slate-600 hover:text-slate-900 underline underline-offset-4 cursor-pointer whitespace-nowrap"
          >
            Close Workbook
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Syllabus Topics Column */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5">
          <div className="mb-4">
            <div className="text-xs font-mono text-slate-500 mb-1">
              {activeSubject.code} {activeSubject.term ? `· ${activeSubject.term}` : ''}
            </div>
            <h3
              id="syllabus-stage-heading"
              className="text-lg font-semibold font-display text-slate-900"
            >
              Syllabus Topics
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Instructor: {activeSubject.ownerName}
            </p>
          </div>

          <div className="relative mb-4">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter topics or workbooks..."
              aria-label="Filter workbooks in selected subject"
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-700 outline-none transition-colors"
            />
          </div>

          {subjectChapters.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center border-t border-slate-100">
              No syllabus topics published for this subject yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {subjectChapters.map((chapter) => {
                const unitWorkbooks = subjectWorkbooks.filter(
                  (w) => w.chapterId === chapter.id
                );

                return (
                  <div key={chapter.id} className="py-4 first:pt-1 last:pb-1">
                    <div className="flex items-baseline justify-between gap-2 mb-1">
                      <h4 className="text-sm font-semibold font-display text-slate-900">
                        {String(chapter.unitNumber).padStart(2, '0')}. {chapter.title}
                      </h4>
                    </div>
                    {chapter.summary && (
                      <p className="text-xs text-slate-500 leading-relaxed mb-2.5">
                        {chapter.summary}
                      </p>
                    )}

                    {unitWorkbooks.length === 0 ? (
                      <p className="text-xs text-slate-400 italic">
                        {searchQuery.trim()
                          ? 'No matching workbooks in this topic'
                          : 'No workbooks uploaded in this topic'}
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {unitWorkbooks.map((wb) => {
                          const isWbSelected = activeWorkbook?.id === wb.id;
                          return (
                            <li key={wb.id}>
                              <button
                                type="button"
                                onClick={() => onSelectWorkbook(wb.id)}
                                className={`w-full text-left px-3 py-2.5 rounded-lg border text-sm transition-colors flex items-start gap-2.5 cursor-pointer ${
                                  isWbSelected
                                    ? 'bg-blue-50/80 border-blue-700 text-blue-950'
                                    : 'bg-slate-50/70 border-slate-200/80 text-slate-700 hover:bg-slate-100/80'
                                }`}
                              >
                                <FileCode2
                                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                                    isWbSelected ? 'text-blue-700' : 'text-slate-400'
                                  }`}
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="font-medium truncate">{wb.title}</div>
                                  <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                                    {wb.estimatedMinutes} min · {wb.fileName}
                                  </div>
                                </div>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </aside>

        {/* Right Interactive Stage — ONLY renders HTML when a topic/workbook is clicked */}
        <div className="lg:col-span-8">
          <WorkbookStage
            subject={activeSubject}
            chapter={activeChapter}
            workbook={activeWorkbook}
          />
        </div>
      </div>
    </section>
  );
}
