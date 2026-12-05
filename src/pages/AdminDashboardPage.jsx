import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Trash2, CheckCircle2, Users, Package, HandHeart } from 'lucide-react';
import { deleteItem, fetchAdminOverview, markItemReturned } from '../lib/api';
import { formatDate, getStatusBadgeClasses } from '../lib/constants';
import { useToast } from '../context/ToastContext';
import { ConfirmDialog } from '../components/ConfirmDialog';

export function AdminDashboardPage() {
  const toast = useToast();
  const [data, setData] = useState({ items: [], claims: [], users: [] });
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [confirmState, setConfirmState] = useState({ open: false, action: null, item: null });
  const [actionLoading, setActionLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const overview = await fetchAdminOverview();
      setData(overview);
    } catch (err) {
      toast.error(err.message || 'Could not load admin data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleConfirm = async () => {
    const { action, item } = confirmState;
    if (!item) return;
    setActionLoading(true);
    try {
      if (action === 'return') {
        await markItemReturned(item.id);
        toast.success(`"${item.title}" marked Returned by Admin.`);
      } else if (action === 'delete') {
        await deleteItem(item.id);
        toast.info(`"${item.title}" removed by Admin.`);
      }
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setActionLoading(false);
      setConfirmState({ open: false, action: null, item: null });
    }
  };

  const filteredItems = data.items.filter(
    (i) =>
      !search.trim() ||
      i.title.toLowerCase().includes(search.toLowerCase()) ||
      i.location.toLowerCase().includes(search.toLowerCase()) ||
      (i.owner?.name || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#5B3A8E] text-white">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#252638] sm:text-3xl">
            Admin Moderation Dashboard
          </h1>
          <p className="text-sm text-slate-600">
            Manage platform listings, monitor claims, and oversee community accounts.
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Total Listings</span>
            <Package className="h-4 w-4 text-[#5B3A8E]" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold">{data.items.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Claims Logged</span>
            <HandHeart className="h-4 w-4 text-[#19A7A0]" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold">{data.claims.length}</p>
        </div>
        <div className="col-span-2 lg:col-span-1 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Registered Accounts</span>
            <Users className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold">{data.users.length}</p>
        </div>
      </div>

      {/* Listings Table */}
      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="font-display text-lg font-bold text-[#252638]">All Listings Moderation</h2>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by title, location, or reporter..."
            className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-[#5B3A8E] sm:w-72"
          />
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-400">
                <th className="py-3 pr-4">Item</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 pr-4">Location</th>
                <th className="py-3 pr-4">Reporter</th>
                <th className="py-3 pr-4">Date</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Loading platform records...
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4 font-semibold text-[#252638]">
                      <Link to={`/items/${item.id}`} className="hover:text-[#5B3A8E]">
                        {item.title}
                      </Link>
                      <span className="block text-xs font-normal text-slate-400">
                        {item.category}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${getStatusBadgeClasses(
                          item.type,
                          item.status
                        )}`}
                      >
                        {item.status === 'Returned' ? 'Returned' : item.type}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{item.location}</td>
                    <td className="py-3 pr-4 text-slate-600">
                      {item.owner?.name || 'User'}{' '}
                      <span className="text-xs text-slate-400">({item.owner?.role})</span>
                    </td>
                    <td className="py-3 pr-4 text-slate-500">{formatDate(item.item_date)}</td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        {item.status === 'Active' && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({ open: true, action: 'return', item })
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Return
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({ open: true, action: 'delete', item })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={confirmState.open}
        title={
          confirmState.action === 'return' ? 'Admin: Mark Returned?' : 'Admin: Delete Listing?'
        }
        description={
          confirmState.action === 'return'
            ? `Mark "${confirmState.item?.title}" as Returned?`
            : `Permanently remove "${confirmState.item?.title}" from the platform?`
        }
        variant={confirmState.action === 'return' ? 'teal' : 'danger'}
        confirmLabel={confirmState.action === 'return' ? 'Mark Returned' : 'Delete Listing'}
        loading={actionLoading}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmState({ open: false, action: null, item: null })}
      />
    </div>
  );
}
