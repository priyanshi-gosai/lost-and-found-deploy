import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, Mail, User, Shield, GraduationCap, Briefcase, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ROLES } from '../lib/constants';
import { isSupabaseConfigured } from '../lib/supabase';

const ROLE_META = {
  Student: { icon: GraduationCap, desc: 'School / college student' },
  Teacher: { icon: Briefcase, desc: 'Faculty or educator' },
  Staff: { icon: Shield, desc: 'Campus / security staff' },
  Community: { icon: Users, desc: 'Colony or local resident' },
};

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Student');
  const [submitting, setSubmitting] = useState(false);

  const { user, signIn, signUp } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/dashboard';

  useEffect(() => {
    if (user) {
      navigate(redirectTo, { replace: true });
    }
  }, [user, navigate, redirectTo]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isSupabaseConfigured) {
      toast.error('Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env first.');
      return;
    }

    if (mode === 'register' && name.trim().length < 2) {
      toast.error('Please enter your full name (at least 2 characters).');
      return;
    }
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signIn({ email, password });
        toast.success('Welcome back!');
        navigate(redirectTo, { replace: true });
      } else {
        const res = await signUp({ name, email, password, role });
        if (res.session) {
          toast.success('Account created! Welcome to Lost & Found.');
          navigate(redirectTo, { replace: true });
        } else {
          toast.info(
            'Account created! Please check your email to confirm your address before signing in.',
            'Confirm Your Email'
          );
          setMode('login');
        }
      }
    } catch (err) {
      toast.error(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="rounded-3xl border border-slate-200/90 bg-white p-7 shadow-lg shadow-slate-200/50 sm:p-8">
        <div className="text-center">
          <h1 className="font-display text-2xl font-extrabold text-[#252638]">
            {mode === 'login' ? 'Sign In to Lost & Found' : 'Create Your Account'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            {mode === 'login'
              ? 'Manage your listings, claims, and private messages securely.'
              : 'Join students, teachers, staff, and neighbors recovering lost items.'}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`rounded-lg py-2 text-sm font-semibold transition-all ${
              mode === 'login' ? 'bg-white text-[#5B3A8E] shadow-xs' : 'text-slate-600'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`rounded-lg py-2 text-sm font-semibold transition-all ${
              mode === 'register' ? 'bg-white text-[#5B3A8E] shadow-xs' : 'text-slate-600'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Full Name
                </label>
                <div className="relative mt-1.5">
                  <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Aarav Sharma"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-3.5 text-sm text-[#252638] outline-none focus:border-[#5B3A8E] focus:bg-white focus:ring-2 focus:ring-[#5B3A8E]/15"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Account Type
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {ROLES.map((r) => {
                    const meta = ROLE_META[r];
                    const Icon = meta.icon;
                    const active = role === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRole(r)}
                        className={`flex items-start gap-2 rounded-xl border p-2.5 text-left transition-all ${
                          active
                            ? 'border-[#5B3A8E] bg-[#EEE8F7]/60 text-[#5B3A8E]'
                            : 'border-slate-200 hover:border-slate-300 text-slate-700'
                        }`}
                      >
                        <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                        <div>
                          <div className="text-xs font-bold">{r}</div>
                          <div className="text-[11px] text-slate-500 leading-tight">{meta.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Email Address
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@school.edu"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-3.5 text-sm text-[#252638] outline-none focus:border-[#5B3A8E] focus:bg-white focus:ring-2 focus:ring-[#5B3A8E]/15"
              />
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              Your email is kept private and never shown on public listings.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Password
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-3.5 text-sm text-[#252638] outline-none focus:border-[#5B3A8E] focus:bg-white focus:ring-2 focus:ring-[#5B3A8E]/15"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#5B3A8E] py-3 text-sm font-semibold text-white shadow-md shadow-[#5B3A8E]/20 transition-all hover:bg-[#492d74] disabled:opacity-60"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : 'Create Secure Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
