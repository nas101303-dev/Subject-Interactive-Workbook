import { BookOpen, Lock, ShieldCheck } from 'lucide-react';

export function RoleGuideSection() {
  return (
    <section
      id="guide-section"
      aria-labelledby="role-guide-heading"
      className="bg-white border border-slate-200 rounded-xl p-6 md:p-8"
    >
      <div className="max-w-2xl mb-6">
        <h2
          id="role-guide-heading"
          className="text-xl font-semibold font-display text-slate-900 mb-1.5"
        >
          Workspace Access & Roles
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Built for TVETMARA Kemaman — Diploma in Petroleum Engineering Technology (Onshore
          Operation), separating read-only trainee workbook access from authenticated lecturer
          authoring.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl">
          <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 text-blue-700 flex items-center justify-center mb-3">
            <BookOpen className="w-4 h-4" />
          </div>
          <h3 className="text-base font-semibold font-display text-slate-900 mb-1.5">
            Student Mode
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Students select any published subject, navigate its syllabus chapters, and interact
            with uploaded HTML workbooks directly inside an isolated browser sandbox.
          </p>
        </div>

        <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl">
          <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 text-blue-700 flex items-center justify-center mb-3">
            <Lock className="w-4 h-4" />
          </div>
          <h3 className="text-base font-semibold font-display text-slate-900 mb-1.5">
            Lecturer Authentication
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Lecturers sign in via Google Authentication. Only verified accounts assigned the
            Lecturer role can create subjects, structure units, upload HTML files, or delete content.
          </p>
        </div>

        <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl">
          <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 text-blue-700 flex items-center justify-center mb-3">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <h3 className="text-base font-semibold font-display text-slate-900 mb-1.5">
            Sandboxed HTML Modules
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Every interactive workbook runs inside an origin-isolated iframe sandbox so custom
            simulations and scripts operate smoothly without accessing session credentials.
          </p>
        </div>
      </div>
    </section>
  );
}
