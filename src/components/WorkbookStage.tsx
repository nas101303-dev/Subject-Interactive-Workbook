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
import { inspectWorkbookHtmlMedia } from '../lib/htmlMediaInspector';
import type { Chapter, Subject, Workbook } from '../types';

const STORAGE_BRIDGE_MARKER = 'data-workbook-storage-bridge';

function createWorkbookSrcDoc(html: string, workbookId: string): string {
  const storageKey = `interactive-workbook-storage:${workbookId}`;
  let initialStorage: Record<string, string> = {};

  try {
    const saved = window.localStorage.getItem(storageKey);
    if (saved) {
      const parsed: unknown = JSON.parse(saved);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        initialStorage = Object.fromEntries(
          Object.entries(parsed).filter((entry): entry is [string, string] => typeof entry[1] === 'string')
        );
      }
    }
  } catch (error) {
    console.warn('Workbook progress could not be loaded from this browser:', error);
  }

  // Escape HTML-sensitive characters so saved values cannot terminate the injected script.
  const seed = JSON.stringify(initialStorage).replace(/</g, '\\u003c');
  const bridge = `<script ${STORAGE_BRIDGE_MARKER}>\n(() => {\n  const values = ${seed};\n  const notify = (operation, key, value) => {\n    try { window.parent.postMessage({ __workbookStorageBridge: true, operation, key, value }, '*'); } catch (_) {}\n  };\n  const storage = {\n    get length() { return Object.keys(values).length; },\n    key(index) { return Object.keys(values)[index] ?? null; },\n    getItem(key) { key = String(key); return Object.prototype.hasOwnProperty.call(values, key) ? values[key] : null; },\n    setItem(key, value) { key = String(key); value = String(value); values[key] = value; notify('set', key, value); },\n    removeItem(key) { key = String(key); delete values[key]; notify('remove', key); },\n    clear() { Object.keys(values).forEach(key => delete values[key]); notify('clear'); }\n  };\n  try { Object.defineProperty(window, 'localStorage', { configurable: true, value: storage }); } catch (error) { console.warn('Workbook storage bridge unavailable:', error); }\n})();\n</script>`;

  if (new RegExp(`<script\\b[^>]*${STORAGE_BRIDGE_MARKER}`, 'i').test(html)) return html;
  if (/<head\\b[^>]*>/i.test(html)) return html.replace(/<head\\b[^>]*>/i, (head) => `${head}${bridge}`);
  return `${bridge}${html}`;
}

interface WorkbookStageProps {
  subject: Subject | null;
  chapter: Chapter | null;
  workbook: Workbook | null;
}

export function WorkbookStage({ subject, chapter, workbook }: WorkbookStageProps) {
  const [instanceKey, setInstanceKey] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showMediaPanel, setShowMediaPanel] = useState(true);
  const workbookFrameRef = useRef<HTMLIFrameElement>(null);

  const workbookSrcDoc = useMemo(
    () => (workbook ? createWorkbookSrcDoc(workbook.htmlContent, workbook.id) : ''),
    [workbook]
  );

  useEffect(() => {
    if (!workbook) return;
    const frame = workbookFrameRef.current;
    if (!frame) return;

    const handleStorageMessage = (event: MessageEvent) => {
      if (event.source !== frame.contentWindow) return;
      const message = event.data;
      if (!message || message.__workbookStorageBridge !== true) return;

      const key = `interactive-workbook-storage:${workbook.id}`;
      let values: Record<string, string> = {};
      try {
        const saved = window.localStorage.getItem(key);
        if (saved) {
          const parsed: unknown = JSON.parse(saved);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            values = Object.fromEntries(
              Object.entries(parsed).filter((entry): entry is [string, string] => typeof entry[1] === 'string')
            );
          }
        }
        if (message.operation === 'set' && typeof message.key === 'string' && typeof message.value === 'string') {
          values[message.key] = message.value;
        } else if (message.operation === 'remove' && typeof message.key === 'string') {
          delete values[message.key];
        } else if (message.operation === 'clear') {
          values = {};
        } else {
          return;
        }
        window.localStorage.setItem(key, JSON.stringify(values));
      } catch (error) {
        console.warn('Workbook progress could not be saved in this browser:', error);
      }
    };

    window.addEventListener('message', handleStorageMessage);
    return () => window.removeEventListener('message', handleStorageMessage);
  }, [workbook?.id, instanceKey]);

  const mediaAudit = useMemo(() => {
    if (!workbook) return { diagnostics: [], companionEmbeds: [] };
    return inspectWorkbookHtmlMedia(workbook.htmlContent);
  }, [workbook]);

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
          ? 'fixed inset-0 z-50 bg-slate-50 flex flex-col p-4 md:p-6 overflow-y-auto'
          : 'bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col'
      }
    >
      {/* Stage Header Bar */}
      <div className="px-5 py-4 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-4 rounded-t-xl">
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
        <div className="px-5 py-3.5 bg-amber-50 border-b border-amber-200 text-amber-950 text-xs space-y-1">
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

      {/* Companion Video Player for Embedded YouTube / Vimeo / Google Drive Videos */}
      {showMediaPanel && mediaAudit.companionEmbeds.length > 0 && (
        <div className="px-5 py-4 bg-slate-100 border-b border-slate-200 space-y-3">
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
                    allowFullScreen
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
      <div
        className={
          isFullscreen
            ? 'flex-1 min-h-[420px] bg-white border border-t-0 border-slate-200 rounded-b-xl overflow-hidden'
            : 'bg-slate-50'
        }
      >
        <iframe
          key={`${workbook.id}-${instanceKey}`}
          title={workbook.title}
          ref={workbookFrameRef}
          srcDoc={workbookSrcDoc}
          sandbox="allow-scripts allow-forms allow-modals allow-popups allow-presentation"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className={
            isFullscreen ? 'w-full h-full border-0 bg-white' : 'w-full h-[640px] border-0 bg-white'
          }
        />
      </div>
    </div>
  );
}
