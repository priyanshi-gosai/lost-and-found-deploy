import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  CheckCircle2,
  AlertCircle,
  HandHeart,
  MessageSquare,
  PlusCircle,
  Trash2,
  Edit3,
  X,
  Activity,
} from 'lucide-react';
import {
  deleteItem,
  dismissMatch,
  fetchItems,
  fetchMyClaims,
  fetchMyMatches,
  fetchNotifications,
  markItemReturned,
  updateClaimStatus,
} from '../lib/api';
import { formatDate, getMatchBadgeColor, getStatusBadgeClasses, timeAgo } from '../lib/constants';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ConfirmDialog } from '../components/ConfirmDialog';

export function DashboardPage() {
  const { user, profile, refreshCounts } = useAuth();
  const toast = useToast();

  const [myItems, setMyItems] = useState([]);
  const [claims, setClaims] = useState({ submitted: [], received: [] });
  const [matches, setMatches] = useState([]);
  const [activity, setActivity] = useState([]);
  const [activeTab, setActiveTab] = useState('lost');
  const [loading, setLoading] = useState(true);

  const [confirmState, setConfirmState] = useState({ open: false, action: null, item: null });
  const [actionLoading, setActionLoading] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const [itemsRes, claimsRes, matchesRes, notifRes] = await Promise.all([
        fetchItems({ status: 'All', userId: user.id, pageSize: 50 }),
        fetchMyClaims(user.id),
        fetchMyMatches(user.id),
        fetchNotifications(user.id),
      ]);
      setMyItems(itemsRes.items);
      setClaims(claimsRes);
      setMatches(matchesRes);
      setActivity(notifRes.slice(0, 8));
    } catch (err) {
      toast.error(err.message || 'Could not load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const lostItems = myItems.filter((i) => i.type === 'Lost');
  const foundItems = myItems.filter((i) => i.type === 'Found');
  const returnedCount = myItems.filter((i) => i.status === 'Returned').length;

  const handleDismissMatch = async (matchId) => {
    try {
      await dismissMatch(matchId);
      setMatches((prev) => prev.filter((m) => m.id !== matchId));
      toast.info('Match dismissed.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleClaimAction = async (claimId, status) => {
    try {
      await updateClaimStatus(claimId, status);
      toast.success(`Claim ${status.toLowerCase()}.`);
      await loadDashboard();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleConfirm = async () => {
    const { action, item } = confirmState;
    if (!item) return;
    setActionLoading(true);
    try {
      if (action === 'return') {
        await markItemReturned(item.id);
        toast.success(`"${item.title}" marked as Returned!`);
      } else if (action === 'delete') {
        await deleteItem(item.id);
        toast.info(`"${item.title}" deleted.`);
      }
      await refreshCounts();
      await loadDashboard();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setActionLoading(false);
      setConfirmState({ open: false, action: null, item: null });
    }
  };

  const displayedItems = activeTab === 'lost' ? lostItems : foundItems;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#252638] sm:text-3xl">
            Welcome, {profile?.name || 'Member'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your reported items, incoming claims, smart matches, and recovery progress.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/report?type=Lost"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#5B3A8E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#492d74]"
          >
            <PlusCircle className="h-4 w-4" />
            Report Lost
          </Link>
          <Link
            to="/report?type=Found"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#19A7A0] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#148c86]"
          >
            <PlusCircle className="h-4 w-4" />
            Report Found
          </Link>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Reported Lost</span>
            <AlertCircle className="h-4 w-4 text-red-500" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#252638]">
            {lostItems.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Reported Found</span>
            <Sparkles className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#252638]">
            {foundItems.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Possible Matches</span>
            <HandHeart className="h-4 w-4 text-[#19A7A0]" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#252638]">
            {matches.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Items Returned</span>
            <CheckCircle2 className="h-4 w-4 text-[#5B3A8E]" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#252638]">
            {returnedCount}
          </p>
        </div>
      </div>

      {/* Smart Matches Alert Box */}
      {matches.length > 0 && (
        <section className="mt-8 rounded-2xl border border-[#19A7A0]/35 bg-gradient-to-r from-[#EEE8F7]/70 to-teal-50/70 p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#19A7A0]" />
            <h2 className="font-display text-lg font-bold text-[#252638]">
              We found a possible match for your item!
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Compare details carefully and submit a claim or message privately to verify ownership.
          </p>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {matches.map((m) => {
              const mineIsLost = m.lost_item?.user_id === user?.id;
              const myItem = mineIsLost ? m.lost_item : m.found_item;
              const otherItem = mineIsLost ? m.found_item : m.lost_item;
              if (!myItem || !otherItem) return null;

              return (
                <div
                  key={m.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-white bg-white p-4 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getMatchBadgeColor(
                          m.match_score
                        )}`}
                      >
                        {m.match_score}% Match Confidence
                      </span>
                      <p className="mt-2 text-xs text-slate-500">
                        Your {myItem.type.toLowerCase()}: <strong>{myItem.title}</strong>
                      </p>
                      <h3 className="text-sm font-bold text-[#252638]">
                        Potential {otherItem.type}: {otherItem.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {otherItem.location} · {formatDate(otherItem.item_date)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDismissMatch(m.id)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                      title="Dismiss suggestion"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <Link
                      to={`/items/${otherItem.id}`}
                      className="rounded-lg bg-[#5B3A8E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#492d74]"
                    >
                      View Match Details
                    </Link>
                    <Link
                      to={`/messages?item=${otherItem.id}&partner=${otherItem.user_id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#EEE8F7] px-3 py-1.5 text-xs font-semibold text-[#5B3A8E] hover:bg-[#5B3A8E] hover:text-white"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      Message
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Main Two-Column Content */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Left: Listings & Claims Tabs */}
        <div className="lg:col-span-8">
          <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
            {[
              { id: 'lost', label: `My Lost Items (${lostItems.length})` },
              { id: 'found', label: `My Found Items (${foundItems.length})` },
              {
                id: 'claims',
                label: `Claims (${claims.received.length + claims.submitted.length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                  activeTab === tab.id
                    ? 'bg-[#5B3A8E] text-white'
                    : 'bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="mt-4 space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-24 animate-pulse rounded-2xl bg-slate-200/70" />
              ))}
            </div>
          ) : activeTab === 'claims' ? (
            <div className="mt-4 space-y-6">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                  Claims Received on Your Found Items ({claims.received.length})
                </h3>
                {claims.received.length === 0 ? (
                  <p className="mt-2 rounded-2xl border border-dashed border-slate-200 bg-white p-5 text-sm text-slate-500">
                    No incoming claims yet.
                  </p>
                ) : (
                  <div className="mt-3 space-y-3">
                    {claims.received.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <Link
                              to={`/items/${c.item_id}`}
                              className="text-sm font-bold text-[#5B3A8E] hover:underline"
                            >
                              {c.items?.title || 'Found Item'}
                            </Link>
                            <p className="text-xs text-slate-500">
                              Claimant: <strong>{c.claimant?.name}</strong> ({c.claimant?.role})
                            </p>
                          </div>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                            {c.status}
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-slate-700">&ldquo;{c.message}&rdquo;</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Link
                            to={`/messages?item=${c.item_id}&partner=${c.claimant_id}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#5B3A8E] px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            Message
                          </Link>
                          {c.status === 'Pending' && c.items?.status === 'Active' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleClaimAction(c.id, 'Approved')}
                                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => handleClaimAction(c.id, 'Rejected')}
                                className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600"
                              >
                                Reject
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                  Claims You Submitted ({claims.submitted.length})
                </h3>
                {claims.submitted.length === 0 ? (
                  <p className="mt-2 rounded-2xl border border-dashed border-slate-200 bg-white p-5 text-sm text-slate-500">
                    You haven&apos;t claimed any found items yet.
                  </p>
                ) : (
                  <div className="mt-3 space-y-3">
                    {claims.submitted.map((c) => (
                      <div
                        key={c.id}
                        className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
                      >
                        <div>
                          <Link
                            to={`/items/${c.item_id}`}
                            className="text-sm font-bold text-[#252638] hover:text-[#5B3A8E]"
                          >
                            {c.items?.title || 'Item'}
                          </Link>
                          <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">{c.message}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-bold ${
                              c.status === 'Approved'
                                ? 'bg-emerald-50 text-emerald-700'
                                : c.status === 'Rejected'
                                ? 'bg-red-50 text-red-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {c.status}
                          </span>
                          {c.items?.user_id && (
                            <Link
                              to={`/messages?item=${c.item_id}&partner=${c.items.user_id}`}
                              className="rounded-lg bg-[#EEE8F7] px-3 py-1.5 text-xs font-semibold text-[#5B3A8E]"
                            >
                              Chat
                            </Link>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : displayedItems.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <p className="text-sm text-slate-600">
                You haven&apos;t reported any {activeTab} items yet.
              </p>
              <Link
                to={`/report?type=${activeTab === 'lost' ? 'Lost' : 'Found'}`}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#5B3A8E] px-4 py-2 text-xs font-semibold text-white"
              >
                Report {activeTab === 'lost' ? 'Lost' : 'Found'} Item
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {displayedItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${getStatusBadgeClasses(
                          item.type,
                          item.status
                        )}`}
                      >
                        {item.status === 'Returned' ? 'Returned' : item.type}
                      </span>
                      <span className="text-xs font-medium text-slate-500">{item.category}</span>
                      <span className="text-xs text-slate-400">· {formatDate(item.item_date)}</span>
                    </div>
                    <Link
                      to={`/items/${item.id}`}
                      className="mt-1 block truncate text-base font-bold text-[#252638] hover:text-[#5B3A8E]"
                    >
                      {item.title}
                    </Link>
                    <p className="truncate text-xs text-slate-500">{item.location}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                      to={`/items/${item.id}`}
                      className="rounded-lg bg-[#EEE8F7] px-3 py-1.5 text-xs font-semibold text-[#5B3A8E] hover:bg-[#5B3A8E] hover:text-white"
                    >
                      Details
                    </Link>
                    {item.status === 'Active' && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({ open: true, action: 'return', item })
                        }
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Mark Returned
                      </button>
                    )}
                    <Link
                      to={`/report?edit=${item.id}`}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                      title="Edit listing"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({ open: true, action: 'delete', item })
                      }
                      className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                      title="Delete listing"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Recent Activity */}
        <aside className="lg:col-span-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#252638]">
                <Activity className="h-4 w-4 text-[#5B3A8E]" />
                Recent Activity
              </h2>
              <Link to="/notifications" className="text-xs font-semibold text-[#5B3A8E] hover:underline">
                View all
              </Link>
            </div>

            {activity.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                No recent alerts yet. Activity from claims, messages, and matches will appear here.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {activity.map((n) => (
                  <li key={n.id} className="border-b border-slate-100 pb-3 last:border-none last:pb-0">
                    <Link
                      to={n.related_item_id ? `/items/${n.related_item_id}` : '/notifications'}
                      className="block group"
                    >
                      <p className="text-xs leading-relaxed text-slate-700 group-hover:text-[#5B3A8E]">
                        {n.message}
                      </p>
                      <span className="mt-1 block text-[11px] text-slate-400">
                        {timeAgo(n.created_at)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmState.open}
        title={
          confirmState.action === 'return' ? 'Mark Item as Returned?' : 'Delete This Listing?'
        }
        description={
          confirmState.action === 'return'
            ? `"${confirmState.item?.title}" will be moved out of active listings into the Returned Items history.`
            : `Are you sure you want to permanently delete "${confirmState.item?.title}"?`
        }
        variant={confirmState.action === 'return' ? 'teal' : 'danger'}
        confirmLabel={confirmState.action === 'return' ? 'Mark Returned' : 'Delete'}
        loading={actionLoading}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmState({ open: false, action: null, item: null })}
      />
    </div>
  );
}
