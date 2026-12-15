import { useState } from 'react';
import { AlertCircle, Check, Copy, ExternalLink } from 'lucide-react';
import firebaseConfig from '../../firebase-applet-config.json';

export interface AuthErrorState {
  code: string;
  message: string;
}

interface AuthDiagnosticNoticeProps {
  error: AuthErrorState | null;
  onRetryRedirect?: () => void;
}

export function AuthDiagnosticNotice({
  error,
  onRetryRedirect,
}: AuthDiagnosticNoticeProps) {
  const [copied, setCopied] = useState(false);

  if (!error) return null;

  const currentHost =
    typeof window !== 'undefined' ? window.location.hostname : '';
  const isUnauthorizedDomain =
    error.code === 'auth/unauthorized-domain' ||
    error.message.includes('unauthorized-domain');
  const isPopupBlocked =
    error.code === 'auth/popup-blocked' ||
    error.code === 'auth/cancelled-popup-request' ||
    error.message.includes('popup-blocked');

  const firebaseAuthSettingsUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`;

  const handleCopyHost = async () => {
    if (!currentHost || !navigator.clipboard) return;
    await navigator.clipboard.writeText(currentHost);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isUnauthorizedDomain) {
    return (
      <div
        role="alert"
        className="text-left bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-950 space-y-2.5"
      >
        <div className="flex items-center gap-2 font-semibold text-sm text-amber-950">
          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
          <span>This Netlify domain is not authorized in Firebase yet</span>
        </div>
        <p className="text-amber-900 leading-relaxed">
          Firebase blocks Google Sign-In on new hosting domains until you add the domain to
          your project’s <strong>Authorized domains</strong> list:
        </p>
        {currentHost && (
          <div className="flex flex-wrap items-center gap-2 bg-white border border-amber-200 rounded-lg px-3 py-2">
            <span className="font-mono text-slate-900 font-semibold break-all flex-1">
              {currentHost}
            </span>
            <button
              type="button"
              onClick={() => void handleCopyHost()}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer whitespace-nowrap"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy Domain'}
            </button>
          </div>
        )}
        <ol className="list-decimal pl-5 space-y-1 text-amber-900">
          <li>Open Firebase Authentication Settings for this project.</li>
          <li>
            Go to <strong>Authorized domains</strong> and click <strong>Add domain</strong>.
          </li>
          <li>
            Paste <span className="font-mono font-semibold">{currentHost || 'your-site.netlify.app'}</span> and save.
          </li>
        </ol>
        <div>
          <a
            href={firebaseAuthSettingsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
          >
            Open Firebase Authorized Domains
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    );
  }

  if (isPopupBlocked) {
    return (
      <div
        role="alert"
        className="text-left bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-950 space-y-2.5"
      >
        <div className="flex items-center gap-2 font-semibold text-sm">
          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
          <span>Sign-in popup was blocked by your browser</span>
        </div>
        <p className="text-amber-900 leading-relaxed">
          Allow popups for this site or continue with full-page redirect sign-in below.
        </p>
        {onRetryRedirect && (
          <button
            type="button"
            onClick={onRetryRedirect}
            className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
          >
            Sign In via Redirect
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      role="alert"
      className="text-left text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5"
    >
      {error.message}
    </div>
  );
}
