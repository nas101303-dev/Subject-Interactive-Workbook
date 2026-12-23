import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Download,
  ExternalLink,
  Maximize2,
  Minimize2,
  PlayCircle,
  RotateCcw,
} from 'lucide-react';
import {
  detectExternalModuleOrigin,
  inspectWorkbookHtmlMedia,
  prepareWorkbookSrcDoc,
} from '../lib/htmlMediaInspector';
import type { Chapter, Subject, Workbook } from '../types';

interface WorkbookStageProps {
  subject: Subject | null;
  chapter: Chapter | null;
  workbook: Workbook | null;
}

export function WorkbookStage({ subject, chapter, workbook }: WorkbookStageProps) {
  const [instanceKey, setInstanceKey] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showMediaPanel, setShowMediaPanel] = useState(true);
  const [runtimeErrors, setRuntimeErrors] = useState<string[]>([]);
  const [preferUploadedHtml, setPreferUploadedHtml] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    setRuntimeErrors([]);
    setPreferUploadedHtml(false);
  }, [workbook?.id, instanceKey]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) return;
      const payload = event.data as { type?: unknown; message?: unknown } | null;
      if (
        !payload ||
        typeof payload !== 'object' ||
        payload.type !== '__workbook_runtime_error' ||
        typeof payload.message !== 'string'
      ) {
        return;
      }
      const clean = payload.message.trim().slice(0, 300);
      if (!clean) return;
      setRuntimeErrors((prev) => (prev.includes(clean) || prev.length >= 5 ? prev : [...prev, clean]));
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const mediaAudit = useMemo(() => {
    if (!workbook) return { diagnostics: [], companionEmbeds: [] };
    return inspectWorkbookHtmlMedia(workbook.htmlContent);
  }, [workbook]);

  const preparedSrcDoc = useMemo(() => {
    if (!workbook || !workbook.htmlContent?.trim()) return '';
    return prepareWorkbookSrcDoc(workbook.htmlContent);
  }, [workbook]);

  const externalModuleOrigin = useMemo(() => {
    if (!workbook || !workbook.htmlContent) return null;
    const origin = detectExternalModuleOrigin(workbook.htmlContent);
    if (!origin) return null;
    return origin;
  }, [workbook]);

  const canUseLiveSiteMode =
    typeof window !== 'undefined' &&
    Boolean(externalModuleOrigin) &&
    externalModuleOrigin !== window.location.origin;

  const liveSiteMode = canUseLiveSiteMode && !preferUploadedHtml;

  const blockingIssues = useMemo(
    () =>
      mediaAudit.diagnostics.filter(
        (d) =>
          d.kind === 'local_file' ||
          d.kind === 'blob_url' ||
          d.kind === 'insecure_http'
      ),
    [mediaAudit.diagnostics]
  );

  if (!subject || !workbook) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 min-h-[540px] flex flex-col items-center justify-center text-center">
        <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 mb-4">
          <BookOpen className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-semibold font-display text-slate-900 mb-2">
          {subject ? 'Select an interactive workbook' : 'Choose a subject to begin'}
        </h3>
        <p className="text-sm text-slate-600 max-w-md leading-relaxed">
          {subject
            ? `Browse the syllabus units for ${subject.code} on the left to launch an interactive HTML workbook.`
            : 'Pick a subject from the catalog above to inspect its syllabus units and open interactive workbooks.'}
        </p>
      </div>
    );
  }

  const handleDownload = () => {
    const blob = new Blob([workbook.htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = workbook.fileName || 'workbook.html';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 bg-slate-50 flex flex-col p-4 md:p-6'
          : 'bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col'
      }
    >
      {/* Stage Header Bar */}
      <div className="px-5 py-4 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-4 rounded-t-xl shrink-0">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono tabular-nums mb-1">
            <span>{subject.code}</span>
            {chapter && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  Unit {String(chapter.unitNumber).padStart(2, '0')}: {chapter.title}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{workbook.estimatedMinutes} min</span>
            <span aria-hidden="true">·</span>
            <span className="truncate max-w-[200px]">{workbook.fileName}</span>
          </div>
          <h3 className="text-lg font-semibold font-display text-slate-900 truncate">
            {workbook.title}
          </h3>
          {workbook.description && (
            <p className="text-sm text-slate-600 mt-0.5 line-clamp-2">{workbook.description}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {mediaAudit.companionEmbeds.length > 0 && (
            <button
              type="button"
              onClick={() => setShowMediaPanel((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <PlayCircle className="w-3.5 h-3.5" />
              {showMediaPanel
                ? `Hide Video Player (${mediaAudit.companionEmbeds.length})`
                : `Show Video Player (${mediaAudit.companionEmbeds.length})`}
            </button>
          )}
          <button
            type="button"
            onClick={() => setInstanceKey((k) => k + 1)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download HTML
          </button>
          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                Exit Fullscreen
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                Fullscreen
              </>
            )}
          </button>
        </div>
      </div>

      {/* Diagnostic Banner for Local / Broken Video Paths */}
      {blockingIssues.length > 0 && (
        <div className="px-5 py-3.5 bg-amber-50 border-b border-amber-200 text-amber-950 text-xs space-y-1 shrink-0">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>Video source issue detected in this HTML workbook:</span>
          </div>
          <ul className="list-disc pl-6 space-y-0.5 text-amber-900">
            {blockingIssues.map((issue, idx) => (
              <li key={`${issue.src}-${idx}`}>{issue.message}</li>
            ))}
          </ul>
          <p className="pl-6 text-amber-800">
            Tip for Lecturers: Edit this workbook and replace local file paths with a YouTube,
            Google Drive, Vimeo, or public HTTPS <span className="font-mono">.mp4</span> link.
          </p>
        </div>
      )}

      {/* External ES-Module Live Site Notice */}
      {externalModuleOrigin && (
        <div
          className={
            liveSiteMode
              ? 'px-5 py-3 bg-blue-50 border-b border-blue-200 text-blue-950 text-xs flex flex-wrap items-center justify-between gap-3 shrink-0'
              : 'px-5 py-3 bg-amber-50 border-b border-amber-200 text-amber-950 text-xs flex flex-wrap items-center justify-between gap-3 shrink-0'
          }
        >
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2 font-semibold">
              <AlertCircle
                className={`w-4 h-4 shrink-0 ${liveSiteMode ? 'text-blue-700' : 'text-amber-700'}`}
              />
              <span>
                {liveSiteMode
                  ? `Live Site Mode active (${externalModuleOrigin})`
                  : `External JS/CSS bundle detected (${externalModuleOrigin})`}
              </span>
            </div>
            <p className={`pl-6 ${liveSiteMode ? 'text-blue-900' : 'text-amber-900'}`}>
              {liveSiteMode
                ? 'Loaded directly from its own origin so navigation links, routes, and interactive state work natively.'
                : 'If navigation links refresh or appear blank, add Access-Control-Allow-Origin: * on /assets/* on that site' +
                  (canUseLiveSiteMode ? ' or switch back to Live Site Mode.' : '.')}
            </p>
          </div>
          {canUseLiveSiteMode && (
            <div className="flex items-center gap-2 shrink-0">
              {liveSiteMode && (
                <a
                  href={`${externalModuleOrigin}/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-700 bg-white border border-blue-200 hover:bg-blue-50 rounded-lg whitespace-nowrap"
                >
                  Open Tab
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              <button
                type="button"
                onClick={() => setPreferUploadedHtml((v) => !v)}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer whitespace-nowrap"
              >
                {liveSiteMode ? 'Use Uploaded HTML' : 'Load Live Site Mode'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Runtime Error Banner if the Uploaded HTML Script Fails */}
      {runtimeErrors.length > 0 && !liveSiteMode && (
        <div className="px-5 py-3 bg-red-50 border-b border-red-200 text-red-950 text-xs space-y-1 shrink-0">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 text-red-700 shrink-0" />
            <span>Script error inside uploaded HTML workbook:</span>
          </div>
          <ul className="list-disc pl-6 space-y-0.5 font-mono text-[11px] text-red-900 break-words">
            {runtimeErrors.map((err, idx) => (
              <li key={`${idx}-${err.slice(0, 20)}`}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Companion Video Player for Embedded YouTube / Vimeo / Google Drive Videos */}
      {showMediaPanel && mediaAudit.companionEmbeds.length > 0 && (
        <div className="px-5 py-4 bg-slate-100 border-b border-slate-200 space-y-3 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
            <span className="font-semibold">
              Embedded Video Player (outside isolated workbook sandbox so streaming works)
            </span>
            <span className="text-slate-500">
              {mediaAudit.companionEmbeds.length}{' '}
              {mediaAudit.companionEmbeds.length === 1 ? 'video' : 'videos'} detected
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mediaAudit.companionEmbeds.map((embed) => (
              <div
                key={embed.id}
                className="bg-white border border-slate-200 rounded-lg overflow-hidden"
              >
                <div className="aspect-video bg-slate-900">
                  <iframe
                    src={embed.embedUrl}
                    title={embed.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                    referrerPolicy="strict-origin-when-cross-origin"
                    className="w-full h-full border-0"
                  />
                </div>
                <div className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-800 truncate">
                    {embed.provider} · {embed.title}
                  </span>
                  <a
                    href={embed.embedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-700 hover:underline shrink-0"
                  >
                    Open
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sandboxed Interactive HTML Viewport (omits allow-same-origin for XSS isolation) */}
      {!preparedSrcDoc ? (
        <div className="p-10 min-h-[320px] flex flex-col items-center justify-center text-center bg-slate-50">
          <AlertCircle className="w-6 h-6 text-amber-700 mb-2" />
          <h4 className="text-sm font-semibold text-slate-900 mb-1">
            This workbook has no HTML content
          </h4>
          <p className="text-xs text-slate-600 max-w-sm">
            Please re-upload the HTML file in Lecturer Mode to restore this workbook.
          </p>
        </div>
      ) : (
        <div
          className={
            isFullscreen
              ? 'flex-1 min-h-0 flex flex-col bg-white border border-t-0 border-slate-200 rounded-b-xl overflow-hidden'
              : 'bg-slate-50'
          }
        >
          {liveSiteMode && canUseLiveSiteMode && externalModuleOrigin ? (
            <iframe
              ref={iframeRef}
              key={`${workbook.id}-live-${instanceKey}`}
              title={workbook.title}
              src={`${externalModuleOrigin}/`}
              sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups allow-presentation allow-downloads"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin"
              className={
                isFullscreen
                  ? 'flex-1 w-full min-h-[420px] border-0 bg-white'
                  : 'w-full h-[640px] border-0 bg-white'
              }
            />
          ) : (
            <iframe
              ref={iframeRef}
              key={`${workbook.id}-${instanceKey}`}
              title={workbook.title}
              srcDoc={preparedSrcDoc}
              sandbox="allow-scripts allow-forms allow-modals allow-popups allow-presentation allow-downloads"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin"
              className={
                isFullscreen
                  ? 'flex-1 w-full min-h-[420px] border-0 bg-white'
                  : 'w-full h-[640px] border-0 bg-white'
              }
            />
          )}
        </div>
      )}
    </div>
  );
}
