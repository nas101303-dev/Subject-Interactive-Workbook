import type { User } from 'firebase/auth';
import type { AppMode } from '../types';

interface HeaderProps {
  mode: AppMode;
  user: User | null;
  onNavigateSection: (target: 'welcome' | 'subjects' | 'studio' | 'guide') => void;
  onAuthAction: () => void;
  authBusy: boolean;
}

export function Header({
  mode,
  user,
  onNavigateSection,
  onAuthAction,
  authBusy,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#welcome"
          onClick={(e) => {
            e.preventDefault();
            onNavigateSection('welcome');
          }}
          className="text-base md:text-lg font-bold font-display tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          Onshore Operation by Mr. Nasrullah
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <button
            type="button"
            onClick={() => onNavigateSection('welcome')}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Welcome
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection('subjects')}
            className={`hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'student' ? 'text-slate-900' : ''
            }`}
          >
            Subjects
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection('studio')}
            className={`hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'lecturer' ? 'text-slate-900' : ''
            }`}
          >
            Lecturer Studio
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection('guide')}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Role Guide
          </button>
        </nav>

        {/* Zone 3: Single primary action button */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onAuthAction}
            disabled={authBusy}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {authBusy ? 'Authenticating...' : user ? 'Sign Out' : 'Lecturer Sign In'}
          </button>
        </div>
      </div>
    </header>
  );
}
