import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  BookPlus,
  CheckCircle2,
  Eye,
  EyeOff,
  FileCode2,
  FolderPlus,
  Lock,
  Pencil,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import {
  inspectWorkbookHtmlMedia,
  replaceLocalVideoInHtml,
} from '../lib/htmlMediaInspector';
import {
  createChapter,
  createSubject,
  createWorkbook,
  deleteChapterCascade,
  deleteSubjectCascade,
  deleteWorkbook,
  fetchStaffDirectory,
  grantLecturerAccess,
  revokeLecturerAccess,
  seedSampleCurriculum,
  updateChapter,
  updateSubject,
  updateWorkbook,
} from '../lib/firestoreApi';
import {
  PRIMARY_ADMIN_EMAIL,
  SCHEMA_LIMITS,
  type Chapter,
  type CoverKey,
  type LecturerGrant,
  type Subject,
  type UserProfile,
  type Visibility,
  type Workbook,
} from '../types';
import { AuthDiagnosticNotice, type AuthErrorState } from './AuthDiagnosticNotice';
import { ConfirmDialog } from './ConfirmDialog';
import { WorkbookStage } from './WorkbookStage';

interface LecturerWorkspaceProps {
  user: User | null;
  authReady: boolean;
  authBusy: boolean;
  authError: AuthErrorState | null;
  isAdmin: boolean;
  isLecturer: boolean;
  subjects: Subject[];
  chapters: Chapter[];
  workbooks: Workbook[];
  loading: boolean;
  onSignIn: () => void;
  onRetryRedirect: () => void;
  onSignOut: () => void;
  onSwitchToStudent: () => void;
  onRefreshData: () => Promise<void>;
}

type StudioTab = 'curriculum' | 'staff';

export function LecturerWorkspace({
  user,
  authReady,
  authBusy,
  authError,
  isAdmin,
  isLecturer,
  subjects,
  chapters,
  workbooks,
  loading,
  onSignIn,
  onRetryRedirect,
  onSignOut,
  onSwitchToStudent,
  onRefreshData,
}: LecturerWorkspaceProps) {
  const [studioTab, setStudioTab] = useState<StudioTab>('curriculum');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [previewWorkbookId, setPreviewWorkbookId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [busyAction, setBusyAction] = useState(false);

  // Subject Modal State
  const [subjectFormOpen, setSubjectFormOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [subjCode, setSubjCode] = useState('');
  const [subjTitle, setSubjTitle] = useState('');
  const [subjTerm, setSubjTerm] = useState('Session 2026');
  const [subjDesc, setSubjDesc] = useState('');
  const [subjCover, setSubjCover] = useState<CoverKey>('optics');
  const [subjVis, setSubjVis] = useState<Visibility>('public');

  // Chapter Modal State
  const [chapterFormOpen, setChapterFormOpen] = useState(false);
  const [editingChapter, setEditingChapter] = useState<Chapter | null>(null);
  const [chapUnit, setChapUnit] = useState(1);
  const [chapTitle, setChapTitle] = useState('');
  const [chapSummary, setChapSummary] = useState('');
  const [chapVis, setChapVis] = useState<Visibility>('public');

  // Workbook Upload Modal State
  const [wbFormOpen, setWbFormOpen] = useState(false);
  const [editingWorkbook, setEditingWorkbook] = useState<Workbook | null>(null);
  const [wbChapterId, setWbChapterId] = useState('');
  const [wbTitle, setWbTitle] = useState('');
  const [wbDesc, setWbDesc] = useState('');
  const [wbFileName, setWbFileName] = useState('');
  const [wbMinutes, setWbMinutes] = useState(15);
  const [wbHtml, setWbHtml] = useState('');
  const [wbVis, setWbVis] = useState<Visibility>('public');
  const [dragActive, setDragActive] = useState(false);
  const [videoFixUrl, setVideoFixUrl] = useState('');

  // Confirm Deletion Dialog State
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: 'subject' | 'chapter' | 'workbook';
    id: string;
    title: string;
    detail: string;
  } | null>(null);

  // Staff Directory State (Admin only)
  const [staffUsers, setStaffUsers] = useState<UserProfile[]>([]);
  const [staffLecturers, setStaffLecturers] = useState<LecturerGrant[]>([]);
  const [staffLoading, setStaffLoading] = useState(false);

  const activeSubject = useMemo(
    () => subjects.find((s) => s.id === selectedSubjectId) || subjects[0] || null,
    [subjects, selectedSubjectId]
  );

  const subjectChapters = useMemo(() => {
    if (!activeSubject) return [];
    return chapters
      .filter((c) => c.subjectId === activeSubject.id)
      .sort((a, b) => a.unitNumber - b.unitNumber);
  }, [chapters, activeSubject]);

  const previewWorkbook = useMemo(
    () => workbooks.find((w) => w.id === previewWorkbookId) || null,
    [workbooks, previewWorkbookId]
  );

  const previewChapter = useMemo(() => {
    if (!previewWorkbook) return null;
    return chapters.find((c) => c.id === previewWorkbook.chapterId) || null;
  }, [previewWorkbook, chapters]);

  const draftVideoIssues = useMemo(() => {
    if (!wbFormOpen || !wbHtml.trim()) return [];
    return inspectWorkbookHtmlMedia(wbHtml).diagnostics.filter(
      (d) =>
        d.kind === 'local_file' ||
        d.kind === 'blob_url' ||
        d.kind === 'insecure_http'
    );
  }, [wbFormOpen, wbHtml]);

  useEffect(() => {
    if (studioTab === 'staff' && isAdmin) {
      setStaffLoading(true);
      fetchStaffDirectory()
        .then((res) => {
          setStaffUsers(res.users);
          setStaffLecturers(res.lecturers);
        })
        .catch((err) => {
          setStatusMessage({
            type: 'error',
            text: err instanceof Error ? err.message : 'Unable to load staff directory.',
          });
        })
        .finally(() => setStaffLoading(false));
    }
  }, [studioTab, isAdmin]);

  if (!authReady) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
        <p className="text-sm text-slate-600">Verifying lecturer authentication...</p>
      </div>
    );
  }

  // Gate 1: Not signed in
  if (!user) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 max-w-xl mx-auto text-center">
        <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center mx-auto mb-4">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-2xl font-semibold font-display text-slate-900 mb-2">
          Lecturer Sign-In Required
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed mb-6">
          Sign in with your authorized Google account to add subjects, organize syllabus chapters,
          upload HTML interactive workbooks, or remove curriculum items.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            disabled={authBusy}
            onClick={onSignIn}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {authBusy ? 'Signing In...' : 'Sign In with Google'}
          </button>
          <button
            type="button"
            onClick={onSwitchToStudent}
            className="px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Continue as Student
          </button>
        </div>
        {authError && (
          <div className="mt-5">
            <AuthDiagnosticNotice error={authError} onRetryRedirect={onRetryRedirect} />
          </div>
        )}
      </div>
    );
  }

  // Gate 2: Signed in, but lacks Lecturer role
  if (!isLecturer) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 max-w-xl mx-auto">
        <div className="flex items-center gap-3 text-amber-700 mb-3">
          <ShieldCheck className="w-6 h-6 shrink-0" />
          <h2 className="text-xl font-semibold font-display text-slate-900">
            Lecturer Role Not Assigned
          </h2>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed mb-4">
          You are currently signed in as <span className="font-semibold text-slate-900">{user.email}</span>{' '}
          with Student access only. To unlock Lecturer upload and editing controls, ask the head
          lecturer ({PRIMARY_ADMIN_EMAIL}) to grant your account the Lecturer role in Staff Access.
        </p>
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs font-mono text-slate-600 mb-6 break-all">
          Account UID: {user.uid}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onSwitchToStudent}
            className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Open Student Mode
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Sign Out & Switch Account
          </button>
        </div>
      </div>
    );
  }

  // Helpers to open forms
  const openCreateSubject = () => {
    setEditingSubject(null);
    setSubjCode('');
    setSubjTitle('');
    setSubjTerm('Session 2026');
    setSubjDesc('');
    setSubjCover('optics');
    setSubjVis('public');
    setSubjectFormOpen(true);
  };

  const openEditSubject = (subject: Subject) => {
    setEditingSubject(subject);
    setSubjCode(subject.code);
    setSubjTitle(subject.title);
    setSubjTerm(subject.term);
    setSubjDesc(subject.description);
    setSubjCover(subject.coverKey);
    setSubjVis(subject.visibility);
    setSubjectFormOpen(true);
  };

  const openCreateChapter = () => {
    if (!activeSubject) return;
    const maxUnit = subjectChapters.reduce((m, c) => Math.max(m, c.unitNumber), 0);
    setEditingChapter(null);
    setChapUnit(maxUnit + 1);
    setChapTitle('');
    setChapSummary('');
    setChapVis('public');
    setChapterFormOpen(true);
  };

  const openEditChapter = (chapter: Chapter) => {
    setEditingChapter(chapter);
    setChapUnit(chapter.unitNumber);
    setChapTitle(chapter.title);
    setChapSummary(chapter.summary);
    setChapVis(chapter.visibility);
    setChapterFormOpen(true);
  };

  const openUploadWorkbook = (chapterId?: string) => {
    const defaultChapterId = chapterId || subjectChapters[0]?.id || '';
    setEditingWorkbook(null);
    setWbChapterId(defaultChapterId);
    setWbTitle('');
    setWbDesc('');
    setWbFileName('');
    setWbMinutes(15);
    setWbHtml('');
    setWbVis('public');
    setWbFormOpen(true);
  };

  const openEditWorkbook = (wb: Workbook) => {
    setEditingWorkbook(wb);
    setWbChapterId(wb.chapterId);
    setWbTitle(wb.title);
    setWbDesc(wb.description);
    setWbFileName(wb.fileName);
    setWbMinutes(wb.estimatedMinutes);
    setWbHtml(wb.htmlContent);
    setWbVis(wb.visibility);
    setWbFormOpen(true);
  };

  const handleHtmlFile = (file: File) => {
    if (!file.name.toLowerCase().endsWith('.html') && !file.name.toLowerCase().endsWith('.htm')) {
      setStatusMessage({
        type: 'error',
        text: 'Please upload a valid .html or .htm interactive workbook file.',
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      if (content.length > SCHEMA_LIMITS.HTML_CONTENT_MAX) {
        setStatusMessage({
          type: 'error',
          text: `The file "${file.name}" exceeds the 800 KB workbook limit (${Math.round(content.length / 1024)} KB).`,
        });
        return;
      }
      setWbHtml(content);
      setWbFileName(file.name.slice(0, SCHEMA_LIMITS.FILE_NAME_MAX));
      if (!wbTitle.trim()) {
        const titleMatch = content.match(/<title[^>]*>([^<]+)<\/title>/i);
        const extracted = titleMatch?.[1]?.trim() || file.name.replace(/\.(html|htm)$/i, '');
        setWbTitle(extracted.slice(0, SCHEMA_LIMITS.WORKBOOK_TITLE_MAX));
      }
      setStatusMessage(null);
    };
    reader.readAsText(file);
  };

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction(true);
    setStatusMessage(null);
    try {
      if (editingSubject) {
        await updateSubject(editingSubject.id, {
          code: subjCode,
          title: subjTitle,
          description: subjDesc,
          term: subjTerm,
          coverKey: subjCover,
          visibility: subjVis,
        });
        setStatusMessage({ type: 'success', text: `Updated subject "${subjCode.trim()}".` });
      } else {
        const newId = await createSubject({
          code: subjCode,
          title: subjTitle,
          description: subjDesc,
          term: subjTerm,
          coverKey: subjCover,
          visibility: subjVis,
          user,
        });
        setSelectedSubjectId(newId);
        setStatusMessage({ type: 'success', text: `Created subject "${subjCode.trim()}".` });
      }
      setSubjectFormOpen(false);
      await onRefreshData();
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not save subject.',
      });
    } finally {
      setBusyAction(false);
    }
  };

  const handleSaveChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSubject) return;
    setBusyAction(true);
    setStatusMessage(null);
    try {
      if (editingChapter) {
        await updateChapter(editingChapter.id, {
          unitNumber: chapUnit,
          title: chapTitle,
          summary: chapSummary,
          visibility: chapVis,
        });
        setStatusMessage({ type: 'success', text: `Updated Unit ${chapUnit}.` });
      } else {
        await createChapter({
          subjectId: activeSubject.id,
          unitNumber: chapUnit,
          title: chapTitle,
          summary: chapSummary,
          visibility: chapVis,
          user,
        });
        setStatusMessage({ type: 'success', text: `Added Unit ${chapUnit} to ${activeSubject.code}.` });
      }
      setChapterFormOpen(false);
      await onRefreshData();
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not save chapter.',
      });
    } finally {
      setBusyAction(false);
    }
  };

  const handleSaveWorkbook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSubject) return;
    setBusyAction(true);
    setStatusMessage(null);
    try {
      if (editingWorkbook) {
        await updateWorkbook(editingWorkbook.id, {
          title: wbTitle,
          description: wbDesc,
          fileName: wbFileName || 'workbook.html',
          estimatedMinutes: wbMinutes,
          htmlContent: wbHtml,
          visibility: wbVis,
        });
        setStatusMessage({ type: 'success', text: `Updated workbook "${wbTitle.trim()}".` });
      } else {
        const newId = await createWorkbook({
          subjectId: activeSubject.id,
          chapterId: wbChapterId,
          title: wbTitle,
          description: wbDesc,
          fileName: wbFileName || 'workbook.html',
          estimatedMinutes: wbMinutes,
          htmlContent: wbHtml,
          visibility: wbVis,
          user,
        });
        setPreviewWorkbookId(newId);
        setStatusMessage({ type: 'success', text: `Uploaded workbook "${wbTitle.trim()}".` });
      }
      setWbFormOpen(false);
      await onRefreshData();
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not save workbook.',
      });
    } finally {
      setBusyAction(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyAction(true);
    setStatusMessage(null);
    try {
      if (deleteTarget.kind === 'subject') {
        await deleteSubjectCascade(deleteTarget.id);
        if (selectedSubjectId === deleteTarget.id) setSelectedSubjectId(null);
        setPreviewWorkbookId(null);
      } else if (deleteTarget.kind === 'chapter') {
        await deleteChapterCascade(deleteTarget.id);
        setPreviewWorkbookId(null);
      } else {
        await deleteWorkbook(deleteTarget.id);
        if (previewWorkbookId === deleteTarget.id) setPreviewWorkbookId(null);
      }
      setStatusMessage({ type: 'success', text: `Deleted "${deleteTarget.title}".` });
      setDeleteTarget(null);
      await onRefreshData();
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Delete failed.',
      });
    } finally {
      setBusyAction(false);
    }
  };

  const handleSeedSamples = async () => {
    setBusyAction(true);
    setStatusMessage(null);
    try {
      await seedSampleCurriculum(user);
      await onRefreshData();
      setStatusMessage({
        type: 'success',
        text: 'Loaded sample PET 2013 & PET 2043 onshore subjects with interactive HTML workbooks.',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not load sample subjects.',
      });
    } finally {
      setBusyAction(false);
    }
  };

  const handleGrantRole = async (target: UserProfile) => {
    setBusyAction(true);
    try {
      await grantLecturerAccess(target, user.uid);
      const res = await fetchStaffDirectory();
      setStaffUsers(res.users);
      setStaffLecturers(res.lecturers);
      setStatusMessage({
        type: 'success',
        text: `Granted Lecturer access to ${target.email}.`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not update lecturer role.',
      });
    } finally {
      setBusyAction(false);
    }
  };

  const handleRevokeRole = async (targetUid: string, targetEmail: string) => {
    setBusyAction(true);
    try {
      await revokeLecturerAccess(targetUid);
      const res = await fetchStaffDirectory();
      setStaffUsers(res.users);
      setStaffLecturers(res.lecturers);
      setStatusMessage({
        type: 'success',
        text: `Revoked Lecturer access for ${targetEmail}.`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not revoke lecturer role.',
      });
    } finally {
      setBusyAction(false);
    }
  };

  return (
    <div id="studio-section" className="space-y-6">
      {/* Lecturer Studio Header & Sub-navigation */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-slate-500 mb-1">
            <span>{isAdmin ? 'Head Lecturer' : 'Authorized Lecturer'}</span>
            <span aria-hidden="true">·</span>
            <span>{user.email}</span>
          </div>
          <h2 className="text-xl font-semibold font-display text-slate-900">
            Curriculum & Workbook Studio
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setStudioTab('curriculum')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  studioTab === 'curriculum'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Subjects & Workbooks
              </button>
              <button
                type="button"
                onClick={() => setStudioTab('staff')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  studioTab === 'staff'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Staff Access
              </button>
            </div>
          )}

          {studioTab === 'curriculum' && (
            <button
              type="button"
              onClick={openCreateSubject}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <BookPlus className="w-4 h-4" />
              New Subject
            </button>
          )}
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className={`flex items-center justify-between gap-4 px-4 py-3 rounded-xl border text-sm ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {statusMessage.text}
          </span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="p-1 hover:opacity-70 cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* STAFF ACCESS TAB */}
      {studioTab === 'staff' && isAdmin ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="mb-5">
            <h3 className="text-lg font-semibold font-display text-slate-900">
              Lecturer Role Management
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Users who sign in with Google appear below. Grant or revoke Lecturer permissions to
              control who can upload or delete subjects and workbooks.
            </p>
          </div>

          {staffLoading ? (
            <p className="text-sm text-slate-500 py-6">Loading signed-in users...</p>
          ) : staffUsers.length === 0 ? (
            <p className="text-sm text-slate-500 py-6">No signed-in user accounts recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-mono text-slate-500">
                    <th className="py-3 pr-4 font-medium">Name</th>
                    <th className="py-3 pr-4 font-medium">Email</th>
                    <th className="py-3 pr-4 font-medium">Role</th>
                    <th className="py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {staffUsers.map((u) => {
                    const isPrimary = u.email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase();
                    const hasGrant = staffLecturers.some((l) => l.uid === u.uid) || isPrimary;
                    return (
                      <tr key={u.uid}>
                        <td className="py-3.5 pr-4 font-medium text-slate-900">{u.displayName}</td>
                        <td className="py-3.5 pr-4 text-slate-600 font-mono text-xs">{u.email}</td>
                        <td className="py-3.5 pr-4 text-xs font-medium">
                          {isPrimary
                            ? 'Primary Head Lecturer'
                            : hasGrant
                            ? 'Authorized Lecturer'
                            : 'Student'}
                        </td>
                        <td className="py-3.5 text-right">
                          {isPrimary ? (
                            <span className="text-xs text-slate-400">Owner Account</span>
                          ) : hasGrant ? (
                            <button
                              type="button"
                              disabled={busyAction}
                              onClick={() => handleRevokeRole(u.uid, u.email)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <UserMinus className="w-3.5 h-3.5" />
                              Revoke Lecturer
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busyAction}
                              onClick={() => handleGrantRole(u)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              Grant Lecturer
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* CURRICULUM & WORKBOOKS TAB */
        <>
          {loading ? (
            <div className="h-80 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ) : subjects.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
              <h3 className="text-lg font-semibold font-display text-slate-900 mb-2">
                Start your curriculum library
              </h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed mb-6">
                Create your first onshore petroleum subject to add syllabus chapters and upload
                interactive HTML workbooks, or load sample TVETMARA Kemaman modules to preview the
                stage right away.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={openCreateSubject}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <BookPlus className="w-4 h-4" />
                  Create First Subject
                </button>
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={handleSeedSamples}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  {busyAction ? 'Loading Samples...' : 'Load Sample Onshore Curriculum'}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Sidebar: Subjects List */}
              <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold font-display text-slate-900">
                    Subjects ({subjects.length})
                  </h3>
                  <button
                    type="button"
                    onClick={openCreateSubject}
                    className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer whitespace-nowrap"
                  >
                    + Add Subject
                  </button>
                </div>

                <div className="space-y-2">
                  {subjects.map((subj) => {
                    const isSelected = activeSubject?.id === subj.id;
                    const unitCount = chapters.filter((c) => c.subjectId === subj.id).length;
                    const wbCount = workbooks.filter((w) => w.subjectId === subj.id).length;

                    return (
                      <div
                        key={subj.id}
                        className={`rounded-lg border p-3.5 transition-colors ${
                          isSelected
                            ? 'bg-blue-50/70 border-blue-700'
                            : 'bg-slate-50/60 border-slate-200 hover:bg-slate-100/70'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSubjectId(subj.id);
                            setPreviewWorkbookId(null);
                          }}
                          className="w-full text-left cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs font-mono text-slate-500 mb-1">
                            <span className="font-semibold text-slate-700">{subj.code}</span>
                            <span className="inline-flex items-center gap-1">
                              {subj.visibility === 'public' ? (
                                <>
                                  <Eye className="w-3 h-3 text-emerald-700" />
                                  Published
                                </>
                              ) : (
                                <>
                                  <EyeOff className="w-3 h-3 text-slate-500" />
                                  Draft
                                </>
                              )}
                            </span>
                          </div>
                          <div className="text-sm font-semibold text-slate-900 line-clamp-1">
                            {subj.title}
                          </div>
                          <div className="text-xs text-slate-500 font-mono tabular-nums mt-1">
                            {unitCount} Units · {wbCount} Workbooks
                          </div>
                        </button>

                        <div className="flex items-center gap-3 mt-3 pt-2.5 border-t border-slate-200/70">
                          <button
                            type="button"
                            onClick={() => openEditSubject(subj)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                kind: 'subject',
                                id: subj.id,
                                title: `${subj.code} — ${subj.title}`,
                                detail: `This will permanently delete the subject along with ${unitCount} syllabus unit(s) and ${wbCount} interactive workbook(s).`,
                              })
                            }
                            className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-800 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </aside>

              {/* Right Column: Selected Subject Units, Workbooks & Preview */}
              {activeSubject && (
                <div className="lg:col-span-8 space-y-6">
                  <div className="bg-white border border-slate-200 rounded-xl p-6">
                    <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500 mb-1">
                          <span>{activeSubject.code}</span>
                          {activeSubject.term && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{activeSubject.term}</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>
                            {activeSubject.visibility === 'public' ? 'Visible to Students' : 'Draft Only'}
                          </span>
                        </div>
                        <h3 className="text-xl font-semibold font-display text-slate-900">
                          {activeSubject.title}
                        </h3>
                        {activeSubject.description && (
                          <p className="text-sm text-slate-600 mt-1">{activeSubject.description}</p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={openCreateChapter}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <FolderPlus className="w-3.5 h-3.5" />
                          Add Chapter / Unit
                        </button>
                        <button
                          type="button"
                          disabled={subjectChapters.length === 0}
                          onClick={() => openUploadWorkbook()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          Upload HTML Workbook
                        </button>
                      </div>
                    </div>

                    {/* Chapters & Workbooks List */}
                    <div className="pt-5">
                      {subjectChapters.length === 0 ? (
                        <div className="py-8 text-center">
                          <p className="text-sm text-slate-600 mb-4">
                            No syllabus units yet for {activeSubject.code}. Add a chapter or unit first
                            before uploading HTML workbooks.
                          </p>
                          <button
                            type="button"
                            onClick={openCreateChapter}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <FolderPlus className="w-4 h-4" />
                            Add First Unit
                          </button>
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-200">
                          {subjectChapters.map((chap) => {
                            const chapWorkbooks = workbooks.filter((w) => w.chapterId === chap.id);

                            return (
                              <div key={chap.id} className="py-5 first:pt-0 last:pb-0">
                                <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                                  <div>
                                    <div className="flex items-center gap-2 text-xs font-mono text-slate-500 mb-0.5">
                                      <span>Unit {String(chap.unitNumber).padStart(2, '0')}</span>
                                      <span aria-hidden="true">·</span>
                                      <span>
                                        {chap.visibility === 'public' ? 'Published' : 'Draft'}
                                      </span>
                                    </div>
                                    <h4 className="text-base font-semibold font-display text-slate-900">
                                      {chap.title}
                                    </h4>
                                    {chap.summary && (
                                      <p className="text-sm text-slate-600 mt-0.5">{chap.summary}</p>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => openUploadWorkbook(chap.id)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                                    >
                                      <Upload className="w-3.5 h-3.5" />
                                      Upload Workbook
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openEditChapter(chap)}
                                      className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
                                      aria-label={`Edit Unit ${chap.unitNumber}`}
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setDeleteTarget({
                                          kind: 'chapter',
                                          id: chap.id,
                                          title: `Unit ${chap.unitNumber}: ${chap.title}`,
                                          detail: `This will permanently delete this unit and ${chapWorkbooks.length} attached workbook(s).`,
                                        })
                                      }
                                      className="p-1.5 text-red-600 hover:text-red-800 rounded-lg hover:bg-red-50 cursor-pointer"
                                      aria-label={`Delete Unit ${chap.unitNumber}`}
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>

                                {chapWorkbooks.length === 0 ? (
                                  <p className="text-xs text-slate-400 italic pl-1">
                                    No HTML workbooks in this unit yet.
                                  </p>
                                ) : (
                                  <div className="space-y-2 mt-3">
                                    {chapWorkbooks.map((wb) => (
                                      <div
                                        key={wb.id}
                                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg"
                                      >
                                        <div className="flex items-start gap-3 min-w-0">
                                          <FileCode2 className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" />
                                          <div className="min-w-0">
                                            <div className="text-sm font-semibold text-slate-900 truncate">
                                              {wb.title}
                                            </div>
                                            <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                                              {wb.fileName} · {wb.estimatedMinutes} min ·{' '}
                                              {Math.max(1, Math.round(wb.htmlContent.length / 1024))} KB ·{' '}
                                              {wb.visibility === 'public' ? 'Published' : 'Draft'}
                                            </div>
                                          </div>
                                        </div>

                                        <div className="flex items-center gap-2 shrink-0">
                                          <button
                                            type="button"
                                            onClick={() => setPreviewWorkbookId(wb.id)}
                                            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                                          >
                                            Preview
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => openEditWorkbook(wb)}
                                            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-white cursor-pointer"
                                            aria-label={`Edit ${wb.title}`}
                                          >
                                            <Pencil className="w-3.5 h-3.5" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setDeleteTarget({
                                                kind: 'workbook',
                                                id: wb.id,
                                                title: wb.title,
                                                detail:
                                                  'This will permanently remove the uploaded HTML interactive workbook from this unit.',
                                              })
                                            }
                                            className="p-1.5 text-red-600 hover:text-red-800 rounded-lg hover:bg-red-50 cursor-pointer"
                                            aria-label={`Delete ${wb.title}`}
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Live Workbook Preview Stage inside Lecturer Studio */}
                  {previewWorkbook && (
                    <WorkbookStage
                      subject={activeSubject}
                      chapter={previewChapter}
                      workbook={previewWorkbook}
                    />
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Subject Create / Edit Modal */}
      {subjectFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl p-6 shadow-xl my-8">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold font-display text-slate-900">
                {editingSubject ? 'Edit Subject' : 'Create New Subject'}
              </h3>
              <button
                type="button"
                onClick={() => setSubjectFormOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveSubject} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Subject Code *
                  </label>
                  <input
                    required
                    maxLength={SCHEMA_LIMITS.CODE_MAX}
                    value={subjCode}
                    onChange={(e) => setSubjCode(e.target.value)}
                    placeholder="e.g. PET 2013"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-700 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Academic Session
                  </label>
                  <input
                    maxLength={SCHEMA_LIMITS.TERM_MAX}
                    value={subjTerm}
                    onChange={(e) => setSubjTerm(e.target.value)}
                    placeholder="e.g. Session 2026"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-700 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Subject Title *
                </label>
                <input
                  required
                  maxLength={SCHEMA_LIMITS.SUBJECT_TITLE_MAX}
                  value={subjTitle}
                  onChange={(e) => setSubjTitle(e.target.value)}
                  placeholder="e.g. Onshore Wellhead & Christmas Tree Operations"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-700 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  maxLength={SCHEMA_LIMITS.DESCRIPTION_MAX}
                  value={subjDesc}
                  onChange={(e) => setSubjDesc(e.target.value)}
                  placeholder="Concise overview of onshore petroleum competencies covered in this subject..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-700 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Cover Artwork
                  </label>
                  <select
                    value={subjCover}
                    onChange={(e) => setSubjCover(e.target.value as CoverKey)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:border-blue-700 outline-none"
                  >
                    <option value="optics">Wellhead & Pressure Control</option>
                    <option value="geometry">Surface Separation & Piping</option>
                    <option value="studio">Onshore Training Facility</option>
                    <option value="minimal">Technical Blueprint Grid</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Student Visibility
                  </label>
                  <select
                    value={subjVis}
                    onChange={(e) => setSubjVis(e.target.value as Visibility)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:border-blue-700 outline-none"
                  >
                    <option value="public">Published (Visible to Students)</option>
                    <option value="draft">Draft (Lecturer Only)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSubjectFormOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyAction}
                  className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {busyAction ? 'Saving...' : editingSubject ? 'Save Changes' : 'Create Subject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Chapter / Unit Modal */}
      {chapterFormOpen && activeSubject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl p-6 shadow-xl my-8">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold font-display text-slate-900">
                {editingChapter ? 'Edit Syllabus Unit' : `Add Unit to ${activeSubject.code}`}
              </h3>
              <button
                type="button"
                onClick={() => setChapterFormOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveChapter} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Unit / Chapter Number *
                  </label>
                  <input
                    type="number"
                    required
                    min={SCHEMA_LIMITS.UNIT_MIN}
                    max={SCHEMA_LIMITS.UNIT_MAX}
                    value={chapUnit}
                    onChange={(e) => setChapUnit(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-700 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Visibility
                  </label>
                  <select
                    value={chapVis}
                    onChange={(e) => setChapVis(e.target.value as Visibility)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:border-blue-700 outline-none"
                  >
                    <option value="public">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Chapter / Unit Title *
                </label>
                <input
                  required
                  maxLength={SCHEMA_LIMITS.CHAPTER_TITLE_MAX}
                  value={chapTitle}
                  onChange={(e) => setChapTitle(e.target.value)}
                  placeholder="e.g. Christmas Tree Valves & Choke Manifold Control"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-700 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Learning Summary
                </label>
                <textarea
                  rows={3}
                  maxLength={SCHEMA_LIMITS.DESCRIPTION_MAX}
                  value={chapSummary}
                  onChange={(e) => setChapSummary(e.target.value)}
                  placeholder="Key learning outcomes covered in this unit..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-700 outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setChapterFormOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyAction}
                  className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {busyAction ? 'Saving...' : editingChapter ? 'Save Unit' : 'Add Unit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Upload / Edit HTML Interactive Workbook Modal */}
      {wbFormOpen && activeSubject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl p-6 shadow-xl my-8">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold font-display text-slate-900">
                {editingWorkbook
                  ? 'Edit Interactive Workbook'
                  : `Upload HTML Workbook to ${activeSubject.code}`}
              </h3>
              <button
                type="button"
                onClick={() => setWbFormOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveWorkbook} className="space-y-4">
              {/* Drag & Drop HTML File Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleHtmlFile(file);
                }}
                className={`border-2 border-dashed rounded-xl p-5 text-center transition-colors ${
                  dragActive
                    ? 'border-blue-700 bg-blue-50/70'
                    : 'border-slate-300 bg-slate-50/70'
                }`}
              >
                <Upload className="w-6 h-6 text-slate-500 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-800 mb-1">
                  {wbFileName
                    ? `Selected: ${wbFileName} (${Math.max(1, Math.round(wbHtml.length / 1024))} KB)`
                    : 'Drop your self-contained .html interactive workbook here'}
                </p>
                <p className="text-xs text-slate-500 mb-3">
                  Supports standalone HTML5 files with inline CSS/JS or CDN libraries up to 800 KB.
                </p>
                <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-blue-700 bg-white border border-blue-200 hover:bg-blue-50 rounded-lg cursor-pointer">
                  Choose HTML File
                  <input
                    type="file"
                    accept=".html,.htm,text/html"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleHtmlFile(file);
                    }}
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Syllabus Unit / Chapter *
                  </label>
                  <select
                    required
                    disabled={Boolean(editingWorkbook)}
                    value={wbChapterId}
                    onChange={(e) => setWbChapterId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-100 focus:border-blue-700 outline-none"
                  >
                    {subjectChapters.map((c) => (
                      <option key={c.id} value={c.id}>
                        Unit {String(c.unitNumber).padStart(2, '0')}: {c.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Estimated Duration (Minutes)
                  </label>
                  <input
                    type="number"
                    required
                    min={SCHEMA_LIMITS.MINUTES_MIN}
                    max={SCHEMA_LIMITS.MINUTES_MAX}
                    value={wbMinutes}
                    onChange={(e) => setWbMinutes(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-700 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Workbook Title *
                  </label>
                  <input
                    required
                    maxLength={SCHEMA_LIMITS.WORKBOOK_TITLE_MAX}
                    value={wbTitle}
                    onChange={(e) => setWbTitle(e.target.value)}
                    placeholder="e.g. Onshore Christmas Tree & Choke Simulator"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-700 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Visibility
                  </label>
                  <select
                    value={wbVis}
                    onChange={(e) => setWbVis(e.target.value as Visibility)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:border-blue-700 outline-none"
                  >
                    <option value="public">Published (Students Can Open)</option>
                    <option value="draft">Draft (Lecturer Only)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Instructions / Summary
                </label>
                <textarea
                  rows={2}
                  maxLength={SCHEMA_LIMITS.DESCRIPTION_MAX}
                  value={wbDesc}
                  onChange={(e) => setWbDesc(e.target.value)}
                  placeholder="Short instructions for students completing this interactive workbook..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-700 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  HTML Source (Auto-populated from file upload, or paste directly) *
                </label>
                <textarea
                  required
                  rows={5}
                  value={wbHtml}
                  onChange={(e) => {
                    setWbHtml(e.target.value);
                    if (!wbFileName) setWbFileName('interactive-workbook.html');
                  }}
                  placeholder="<!doctype html>..."
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:border-blue-700 outline-none"
                />
              </div>

              {draftVideoIssues.length > 0 && (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-2.5 text-xs text-amber-950">
                  <div className="flex items-center gap-2 font-semibold">
                    <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>Broken or local video source detected</span>
                  </div>
                  <p className="text-amber-900 leading-relaxed">
                    {draftVideoIssues[0].message} To prevent a blank black box, paste a YouTube,
                    Google Drive, Vimeo, or public HTTPS <span className="font-mono">.mp4</span>{' '}
                    link below and click Replace.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="url"
                      value={videoFixUrl}
                      onChange={(e) => setVideoFixUrl(e.target.value)}
                      placeholder="https://www.youtube.com/watch?v=... or https://.../video.mp4"
                      className="flex-1 min-w-[220px] px-3 py-1.5 text-xs bg-white border border-amber-300 rounded-lg focus:border-blue-700 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          const updated = replaceLocalVideoInHtml(
                            wbHtml,
                            draftVideoIssues[0].src,
                            videoFixUrl
                          );
                          setWbHtml(updated);
                          setVideoFixUrl('');
                          setStatusMessage({
                            type: 'success',
                            text: `Replaced "${draftVideoIssues[0].src}" inside the HTML source.`,
                          });
                        } catch (err) {
                          setStatusMessage({
                            type: 'error',
                            text: err instanceof Error ? err.message : 'Unable to replace video link.',
                          });
                        }
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      Replace in HTML
                    </button>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setWbFormOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyAction}
                  className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {busyAction
                    ? 'Uploading...'
                    : editingWorkbook
                    ? 'Save Workbook'
                    : 'Publish Workbook'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.title || ''}?`}
        description={deleteTarget?.detail || ''}
        confirmLabel="Confirm Delete"
        busy={busyAction}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
