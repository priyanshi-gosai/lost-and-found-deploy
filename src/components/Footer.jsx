import { Link } from 'react-router-dom';
import { Shield, Compass, Lock } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#5B3A8E] text-white">
                <Compass className="h-4 w-4" />
              </div>
              <span className="font-display text-base font-bold text-[#252638]">
                Lost &amp; Found
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-500">
              A smart, privacy-first community recovery platform helping students, teachers,
              staff, and residents reunite with misplaced belongings.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Platform</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/browse" className="hover:text-[#5B3A8E] transition-colors">
                  Browse Active Listings
                </Link>
              </li>
              <li>
                <Link to="/report?type=Lost" className="hover:text-[#5B3A8E] transition-colors">
                  Report a Lost Item
                </Link>
              </li>
              <li>
                <Link to="/report?type=Found" className="hover:text-[#5B3A8E] transition-colors">
                  Report a Found Item
                </Link>
              </li>
              <li>
                <Link to="/returned" className="hover:text-[#5B3A8E] transition-colors">
                  Returned Items History
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Privacy &amp; Safety
            </h4>
            <div className="mt-3 space-y-2.5 text-sm text-slate-600">
              <p className="flex items-start gap-2">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#19A7A0]" />
                <span>Personal emails and contact details are never shown publicly.</span>
              </p>
              <p className="flex items-start gap-2">
                <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#5B3A8E]" />
                <span>Verified claims &amp; private in-app messaging protect both finder and owner.</span>
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <p>Lost &amp; Found — Smart Community Recovery Platform</p>
          <p>Built with React, Tailwind CSS &amp; Supabase RLS</p>
        </div>
      </div>
    </footer>
  );
}
