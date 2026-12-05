import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  MapPin,
  FilterX,
  PlusCircle,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  PackageSearch,
} from 'lucide-react';
import { CATEGORIES, SUGGESTED_LOCATIONS } from '../lib/constants';
import { fetchItems } from '../lib/api';
import { ItemCard } from '../components/ItemCard';
import { useToast } from '../context/ToastContext';

const PAGE_SIZE = 12;

export function BrowsePage() {
  const toast = useToast();
  const [type, setType] = useState('All');
  const [category, setCategory] = useState('All');
  const [location, setLocation] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    fetchItems({
      status: 'Active',
      type,
      category,
      location,
      search: debouncedSearch,
      sort,
      page,
      pageSize: PAGE_SIZE,
    })
      .then((res) => {
        if (!mounted) return;
        setItems(res.items);
        setTotalCount(res.count);
      })
      .catch((err) => {
        if (mounted) toast.error(err.message || 'Could not load listings.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [type, category, location, debouncedSearch, sort, page]);

  const hasFilters =
    type !== 'All' || category !== 'All' || location !== '' || searchInput !== '' || sort !== 'newest';

  const clearFilters = () => {
    setType('All');
    setCategory('All');
    setLocation('');
    setSearchInput('');
    setDebouncedSearch('');
    setSort('newest');
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#252638] sm:text-3xl">
            Browse Active Listings
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Search lost and found belongings across your school and neighborhood.
          </p>
        </div>

        <Link
          to="/report"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#5B3A8E] px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#492d74] transition-colors"
        >
          <PlusCircle className="h-4 w-4" />
          Report an Item
        </Link>
      </div>

      {/* Filter & Search Bar */}
      <div className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5">
        <div className="grid gap-3 md:grid-cols-12">
          {/* Keyword Search */}
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search item name, color, keywords..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#5B3A8E] focus:bg-white focus:ring-2 focus:ring-[#5B3A8E]/15"
            />
          </div>

          {/* Lost / Found Filter */}
          <div className="grid grid-cols-3 rounded-xl bg-slate-100 p-1 md:col-span-3">
            {['All', 'Lost', 'Found'].map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setType(opt);
                  setPage(1);
                }}
                className={`rounded-lg py-1.5 text-xs font-semibold transition-all ${
                  type === opt
                    ? opt === 'Lost'
                      ? 'bg-red-600 text-white shadow-xs'
                      : opt === 'Found'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-white text-[#5B3A8E] shadow-xs'
                    : 'text-slate-600 hover:text-[#252638]'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>

          {/* Category Filter */}
          <div className="md:col-span-2">
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by category"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm text-[#252638] outline-none focus:border-[#5B3A8E] focus:bg-white"
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Location Filter */}
          <div className="relative md:col-span-3">
            <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              list="browse-location-options"
              value={location}
              onChange={(e) => {
                setLocation(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by location..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#5B3A8E] focus:bg-white"
            />
            <datalist id="browse-location-options">
              {SUGGESTED_LOCATIONS.map((loc) => (
                <option key={loc} value={loc} />
              ))}
            </datalist>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#5B3A8E]" />
            <span>
              Showing <strong className="text-[#252638]">{items.length}</strong> of{' '}
              <strong className="text-[#252638]">{totalCount}</strong> active listings
            </span>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              aria-label="Sort listings"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-[#5B3A8E]"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-lg bg-[#EEE8F7] px-3 py-1.5 text-xs font-semibold text-[#5B3A8E] hover:bg-[#5B3A8E] hover:text-white transition-colors"
              >
                <FilterX className="h-3.5 w-3.5" />
                Clear Filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-80 animate-pulse rounded-2xl bg-slate-200/70" />
          ))}
        </div>
      ) : items.length > 0 ? (
        <>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <span className="px-3 text-sm font-semibold text-slate-600">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <PackageSearch className="mx-auto h-12 w-12 text-slate-400" />
          <h3 className="mt-3 text-lg font-bold text-[#252638]">No matching items found</h3>
          <p className="mt-1 text-sm text-slate-500">
            {hasFilters
              ? 'Try removing one or more filters or broadening your keyword search.'
              : 'There are no active listings right now. Report an item to get started!'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Clear All Filters
              </button>
            )}
            <Link
              to="/report"
              className="rounded-xl bg-[#5B3A8E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#492d74]"
            >
              Report Lost or Found Item
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
