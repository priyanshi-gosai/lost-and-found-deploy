import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Search,
  PlusCircle,
  LayoutDashboard,
  MessageSquare,
  Bell,
  User,
  ShieldCheck,
  ArchiveRestore,
  Menu,
  X,
  LogOut,
  Compass,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function Navbar() {
  const { user, profile, isAdmin, unreadNotifications, unreadMessages, signOut } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSignOut = async () => {
    try {
      await signOut();
      setMobileOpen(false);
      toast.info('You have been signed out.');
      navigate('/');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[#EEE8F7] text-[#5B3A8E] font-semibold'
        : 'text-slate-600 hover:bg-slate-100 hover:text-[#252638]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5 group" onClick={() => setMobileOpen(false)}>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#5B3A8E] to-[#19A7A0] text-white shadow-sm transition-transform group-hover:scale-105">
            <Compass className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="font-display text-lg font-extrabold tracking-tight text-[#252638]">
              Lost <span className="text-[#5B3A8E]">&amp;</span> Found
            </span>
            <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-wider text-[#19A7A0]">
              Smart Community Recovery
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1">
          <NavLink to="/browse" className={navLinkClass}>
            <Search className="h-4 w-4" />
            Browse
          </NavLink>
          <NavLink to="/report" className={navLinkClass}>
            <PlusCircle className="h-4 w-4" />
            Report Item
          </NavLink>
          <NavLink to="/returned" className={navLinkClass}>
            <ArchiveRestore className="h-4 w-4" />
            Returned
          </NavLink>
          {user && (
            <>
              <NavLink to="/dashboard" className={navLinkClass}>
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </NavLink>
              <NavLink to="/messages" className={navLinkClass}>
                <MessageSquare className="h-4 w-4" />
                Messages
                {unreadMessages > 0 && (
                  <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#19A7A0] px-1.5 text-[11px] font-bold text-white">
                    {unreadMessages > 9 ? '9+' : unreadMessages}
                  </span>
                )}
              </NavLink>
              <NavLink to="/notifications" className={navLinkClass}>
                <Bell className="h-4 w-4" />
                Alerts
                {unreadNotifications > 0 && (
                  <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#5B3A8E] px-1.5 text-[11px] font-bold text-white">
                    {unreadNotifications > 9 ? '9+' : unreadNotifications}
                  </span>
                )}
              </NavLink>
              {isAdmin && (
                <NavLink to="/admin" className={navLinkClass}>
                  <ShieldCheck className="h-4 w-4 text-[#5B3A8E]" />
                  Admin
                </NavLink>
              )}
            </>
          )}
        </nav>

        {/* Desktop Right Actions */}
        <div className="hidden lg:flex items-center gap-2.5">
          {user ? (
            <>
              <Link
                to="/profile"
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-sm font-medium text-[#252638] hover:border-[#5B3A8E]/40 hover:bg-[#EEE8F7]/40 transition-colors"
              >
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#5B3A8E] text-xs font-bold text-white overflow-hidden">
                  {profile?.profile_image ? (
                    <img src={profile.profile_image} alt="" className="h-full w-full object-cover" />
                  ) : (
                    (profile?.name || 'U').charAt(0).toUpperCase()
                  )}
                </div>
                <span className="max-w-[120px] truncate">{profile?.name || 'Profile'}</span>
                <span className="rounded-md bg-[#EEE8F7] px-1.5 py-0.5 text-[10px] font-semibold text-[#5B3A8E]">
                  {profile?.role || 'Member'}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-xl p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/auth"
                className="rounded-xl px-4 py-2 text-sm font-semibold text-[#5B3A8E] hover:bg-[#EEE8F7]/60 transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/auth?mode=register"
                className="rounded-xl bg-[#5B3A8E] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#492d74] transition-colors"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="flex items-center gap-2 lg:hidden">
          {user && (unreadNotifications > 0 || unreadMessages > 0) && (
            <Link
              to={unreadMessages > 0 ? '/messages' : '/notifications'}
              className="relative rounded-xl p-2 text-[#5B3A8E] bg-[#EEE8F7]"
              aria-label="Unread alerts"
            >
              <Bell className="h-5 w-5" />
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#19A7A0] text-[10px] font-bold text-white">
                {unreadNotifications + unreadMessages}
              </span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="rounded-xl p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-1">
            <NavLink to="/browse" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              <Search className="h-4 w-4" />
              Browse Items
            </NavLink>
            <NavLink to="/report" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              <PlusCircle className="h-4 w-4" />
              Report Lost / Found Item
            </NavLink>
            <NavLink to="/returned" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              <ArchiveRestore className="h-4 w-4" />
              Returned Items History
            </NavLink>
            {user ? (
              <>
                <NavLink to="/dashboard" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </NavLink>
                <NavLink to="/messages" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  <MessageSquare className="h-4 w-4" />
                  Messages
                  {unreadMessages > 0 && (
                    <span className="ml-auto rounded-full bg-[#19A7A0] px-2 py-0.5 text-xs font-bold text-white">
                      {unreadMessages}
                    </span>
                  )}
                </NavLink>
                <NavLink to="/notifications" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  <Bell className="h-4 w-4" />
                  Notifications
                  {unreadNotifications > 0 && (
                    <span className="ml-auto rounded-full bg-[#5B3A8E] px-2 py-0.5 text-xs font-bold text-white">
                      {unreadNotifications}
                    </span>
                  )}
                </NavLink>
                <NavLink to="/profile" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  <User className="h-4 w-4" />
                  Profile ({profile?.name || 'Account'})
                </NavLink>
                {isAdmin && (
                  <NavLink to="/admin" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                    <ShieldCheck className="h-4 w-4" />
                    Admin Dashboard
                  </NavLink>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="mt-2 flex items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-red-600 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Link
                  to="/auth"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-[#5B3A8E] py-2.5 text-center text-sm font-semibold text-[#5B3A8E]"
                >
                  Sign In
                </Link>
                <Link
                  to="/auth?mode=register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-[#5B3A8E] py-2.5 text-center text-sm font-semibold text-white"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
