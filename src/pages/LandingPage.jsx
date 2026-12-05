import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  PlusCircle,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  MessageSquareLock,
  ArrowRight,
  PackageSearch,
  AlertCircle,
} from 'lucide-react';
import { fetchItems, getPlatformStats } from '../lib/api';
import { ItemCard } from '../components/ItemCard';

export function LandingPage() {
  const [stats, setStats] = useState({
    total_items: 0,
    returned_items: 0,
    active_lost: 0,
    active_found: 0,
  });
  const [recentItems, setRecentItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    Promise.all([getPlatformStats(), fetchItems({ status: 'Active', page: 1, pageSize: 6 })])
      .then(([statsRes, itemsRes]) => {
        if (!mounted) return;
        setStats(statsRes);
        setRecentItems(itemsRes.items);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const statCards = [
    {
      label: 'Total Items Reported',
      value: stats.total_items,
      icon: PackageSearch,
      accent: 'text-[#5B3A8E] bg-[#EEE8F7]',
    },
    {
      label: 'Items Successfully Returned',
      value: stats.returned_items,
      icon: CheckCircle2,
      accent: 'text-[#19A7A0] bg-teal-50',
    },
    {
      label: 'Active Lost Reports',
      value: stats.active_lost,
      icon: AlertCircle,
      accent: 'text-red-600 bg-red-50',
    },
    {
      label: 'Active Found Reports',
      value: stats.active_found,
      icon: Sparkles,
      accent: 'text-emerald-600 bg-emerald-50',
    },
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-b from-[#EEE8F7]/70 via-[#F8F9FC] to-[#F8F9FC]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#5B3A8E]/20 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#5B3A8E] shadow-xs">
              <ShieldCheck className="h-4 w-4 text-[#19A7A0]" />
              Privacy-First Campus &amp; Community Recovery
            </div>

            <h1 className="mt-6 font-display text-4xl font-extrabold tracking-tight text-[#252638] sm:text-5xl lg:text-6xl">
              Lost Something?{' '}
              <span className="bg-gradient-to-r from-[#5B3A8E] to-[#19A7A0] bg-clip-text text-transparent">
                Let&apos;s Find It!
              </span>
            </h1>

            <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
              A smarter way to reconnect people with their lost belongings. Report lost items,
              discover found belongings, and help your community return what matters.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                to="/report?type=Lost"
                className="inline-flex items-center gap-2 rounded-xl bg-[#5B3A8E] px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-[#5B3A8E]/20 transition-all hover:-translate-y-0.5 hover:bg-[#492d74]"
              >
                <PlusCircle className="h-4 w-4" />
                Report Lost Item
              </Link>
              <Link
                to="/report?type=Found"
                className="inline-flex items-center gap-2 rounded-xl bg-[#19A7A0] px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-[#19A7A0]/20 transition-all hover:-translate-y-0.5 hover:bg-[#148c86]"
              >
                <Sparkles className="h-4 w-4" />
                Report Found Item
              </Link>
              <Link
                to="/browse"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-[#252638] shadow-xs transition-all hover:border-[#5B3A8E]/40 hover:bg-[#EEE8F7]/40"
              >
                <Search className="h-4 w-4 text-[#5B3A8E]" />
                Browse Items
              </Link>
            </div>
          </div>

          {/* Real Database-Driven Statistics */}
          <div className="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {statCards.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-shadow hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${stat.accent}`}>
                      <Icon className="h-5 w-5" />
                    </span>
                  </div>
                  <p className="mt-4 font-display text-3xl font-extrabold text-[#252638]">
                    {loading ? '—' : stat.value.toLocaleString()}
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-500 sm:text-sm">{stat.label}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="font-display text-2xl font-bold text-[#252638] sm:text-3xl">
            How Smart Recovery Works
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            Designed for students, teachers, staff, and community residents.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEE8F7] text-[#5B3A8E] font-bold">
              1
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#252638]">Report in Seconds</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Post a lost or found item with category, location, date, color, and an optional
              photo. No phone number or email is ever exposed.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-[#19A7A0] font-bold">
              2
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#252638]">Intelligent Matching</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Our automatic matching engine compares names, categories, locations, dates, and
              colors to alert you whenever a possible match appears.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <MessageSquareLock className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#252638]">Verify &amp; Return Safely</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Owners click &ldquo;This Is Mine&rdquo; with proof details, chat privately with the
              finder inside the app, and mark the item Returned once handed back.
            </p>
          </div>
        </div>
      </section>

      {/* Latest Active Listings */}
      <section className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#252638]">Recent Active Listings</h2>
            <p className="mt-1 text-sm text-slate-600">
              Latest items reported by members of your community.
            </p>
          </div>
          <Link
            to="/browse"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5B3A8E] hover:text-[#19A7A0] transition-colors"
          >
            View all listings
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-80 animate-pulse rounded-2xl bg-slate-200/60" />
            ))}
          </div>
        ) : recentItems.length > 0 ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {recentItems.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <PackageSearch className="mx-auto h-10 w-10 text-slate-400" />
            <h3 className="mt-3 text-base font-bold text-[#252638]">No active items reported yet</h3>
            <p className="mt-1 text-sm text-slate-500">
              Be the first to report a lost belonging or register a found item.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Link
                to="/report?type=Lost"
                className="rounded-xl bg-[#5B3A8E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#492d74]"
              >
                Report Lost Item
              </Link>
              <Link
                to="/report?type=Found"
                className="rounded-xl bg-[#19A7A0] px-4 py-2 text-sm font-semibold text-white hover:bg-[#148c86]"
              >
                Report Found Item
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
