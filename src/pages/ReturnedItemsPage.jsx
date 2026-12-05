import { useEffect, useState } from 'react';
import { ArchiveRestore, Search, CheckCircle2 } from 'lucide-react';
import { CATEGORIES } from '../lib/constants';
import { fetchItems } from '../lib/api';
import { ItemCard } from '../components/ItemCard';
import { useToast } from '../context/ToastContext';

export function ReturnedItemsPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const t = setTimeout(() => {
      setLoading(true);
      fetchItems({
        status: 'Returned',
        category,
        search,
        sort: 'newest',
        pageSize: 24,
      })
        .then((res) => {
          if (mounted) setItems(res.items);
        })
        .catch((err) => {
          if (mounted) toast.error(err.message);
        })
        .finally(() => {
          if (mounted) setLoading(false);
        });
    }, 250);

    return () => {
      mounted = false;
      clearTimeout(t);
    };
  }, [category, search]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-200/70 px-3 py-1 text-xs font-bold text-slate-700">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#19A7A0]" />
            Recovered History Archive
          </div>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-[#252638] sm:text-3xl">
            Returned Items
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Belongings that have been safely returned to their owners. Claims are closed on all
            returned records.
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search returned belongings..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#5B3A8E] focus:bg-white"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-[#5B3A8E] sm:w-56"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-80 animate-pulse rounded-2xl bg-slate-200/70" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <ArchiveRestore className="mx-auto h-11 w-11 text-slate-300" />
          <h3 className="mt-3 text-base font-bold text-[#252638]">No returned items in archive yet</h3>
          <p className="mt-1 text-sm text-slate-500">
            Once items are marked Returned by their owners or admins, they will appear here.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
