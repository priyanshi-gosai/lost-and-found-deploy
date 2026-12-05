import { AlertTriangle } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';

export function SetupBanner() {
  if (isSupabaseConfigured) return null;

  return (
    <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs sm:text-sm text-amber-900">
      <div className="mx-auto flex max-w-7xl items-center gap-2.5">
        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
        <p>
          <strong>Database Setup Needed:</strong> Add{' '}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
            VITE_SUPABASE_URL
          </code>{' '}
          and{' '}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
            VITE_SUPABASE_ANON_KEY
          </code>{' '}
          to your <code className="font-mono text-xs">.env</code> file and run{' '}
          <code className="font-mono text-xs">supabase/schema.sql</code> to enable live auth,
          uploads, matching, and messaging.
        </p>
      </div>
    </div>
  );
}
