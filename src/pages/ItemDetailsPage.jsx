import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Tag,
  Palette,
  User,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  XCircle,
  MessageSquare,
  Edit3,
  Trash2,
  ArchiveRestore,
  HandHeart,
  Lock,
} from 'lucide-react';
import {
  deleteItem,
  fetchClaimsForItem,
  fetchItemById,
  fetchMatchesForItem,
  markItemReturned,
  submitClaim,
  updateClaimStatus,
} from '../lib/api';
import { formatDate, getMatchBadgeColor, getStatusBadgeClasses, timeAgo } from '../lib/constants';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { CategoryArtwork } from '../components/CategoryArtwork';
import { ConfirmDialog } from '../components/ConfirmDialog';

export function ItemDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin, refreshCounts } = useAuth();
  const toast = useToast();

  const [item, setItem] = useState(null);
  const [claims, setClaims] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);

  const [claimOpen, setClaimOpen] = useState(false);
  const [claimMsg, setClaimMsg] = useState('');
  const [submittingClaim, setSubmittingClaim] = useState(false);

  const [confirmState, setConfirmState] = useState({ open: false, action: null, payload: null });
  const [actionLoading, setActionLoading] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const fetchedItem = await fetchItemById(id);
      if (!fetchedItem) {
        setItem(null);
        return;
      }
      setItem(fetchedItem);

      if (user) {
        const [claimsData, matchesData] = await Promise.all([
          fetchClaimsForItem(id).catch(() => []),
          fetchMatchesForItem(id).catch(() => []),
        ]);
        setClaims(claimsData);
        setMatches(matchesData);
      }
    } catch (err) {
      toast.error(err.message || 'Could not load item details.');
    } finally {
      setLoading(false);
    }
  }, [id, user?.id]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const isOwner = Boolean(user && item && item.user_id === user.id);
  const canManage = isOwner || isAdmin;
  const myClaim = claims.find((c) => c.claimant_id === user?.id);
  const canClaim = Boolean(
    item && item.status === 'Active' && item.type === 'Found' && !isOwner
  );

  const handleClaimSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/auth', { state: { from: `/items/${id}` } });
      return;
    }
    if (claimMsg.trim().length < 8) {
      toast.error('Please share specific details (at least 8 characters) to prove ownership.');
      return;
    }

    setSubmittingClaim(true);
    try {
      await submitClaim({
        itemId: item.id,
        claimantId: user.id,
        message: claimMsg,
      });
      toast.success('Your claim has been sent privately to the finder!');
      setClaimOpen(false);
      setClaimMsg('');
      await loadAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmittingClaim(false);
    }
  };

  const executeConfirmedAction = async () => {
    const { action, payload } = confirmState;
    setActionLoading(true);
    try {
      if (action === 'mark_returned') {
        await markItemReturned(item.id);
        toast.success('Item marked as Returned and moved to Recovered History!');
        await refreshCounts();
        await loadAll();
      } else if (action === 'delete_item') {
        await deleteItem(item.id);
        toast.info('Listing deleted.');
        navigate('/browse');
      } else if (action === 'approve_claim') {
        await updateClaimStatus(payload.id, 'Approved');
        toast.success('Claim approved! You can now message the owner to coordinate return.');
        await loadAll();
      } else if (action === 'reject_claim') {
        await updateClaimStatus(payload.id, 'Rejected');
        toast.info('Claim rejected.');
        await loadAll();
      }
    } catch (err) {
      toast.error(err.message || 'Action failed.');
    } finally {
      setActionLoading(false);
      setConfirmState({ open: false, action: null, payload: null });
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <div className="h-96 animate-pulse rounded-3xl bg-slate-200/70" />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-[#252638]">Item Not Found</h2>
        <p className="mt-2 text-sm text-slate-600">
          This listing may have been removed or the link is invalid.
        </p>
        <Link
          to="/browse"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#5B3A8E] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Back to Browse
        </Link>
      </div>
    );
  }

  const isReturned = item.status === 'Returned';

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#5B3A8E] transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      <div className="mt-4 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
        <div className="grid md:grid-cols-12">
          {/* Image Column */}
          <div className="bg-slate-100 md:col-span-5">
            {item.image_url ? (
              <img
                src={item.image_url}
                alt={item.title}
                className="h-72 w-full object-cover md:h-full md:min-h-[380px]"
              />
            ) : (
              <CategoryArtwork category={item.category} className="h-72 md:h-full md:min-h-[380px]" />
            )}
          </div>

          {/* Details Column */}
          <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-3.5 py-1 text-xs font-bold ${getStatusBadgeClasses(
                      item.type,
                      item.status
                    )}`}
                  >
                    {isReturned ? 'Returned' : `${item.type} Item`}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EEE8F7] px-3 py-1 text-xs font-semibold text-[#5B3A8E]">
                    <Tag className="h-3 w-3" />
                    {item.category}
                  </span>
                </div>
                <span className="text-xs text-slate-400">Posted {timeAgo(item.created_at)}</span>
              </div>

              <h1 className="mt-4 font-display text-2xl font-extrabold text-[#252638] sm:text-3xl">
                {item.title}
              </h1>

              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                {item.description}
              </p>

              {item.identifying_details && (
                <div className="mt-4 rounded-2xl border border-[#19A7A0]/25 bg-teal-50/60 p-3.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#19A7A0]">
                    Identifying Details
                  </p>
                  <p className="mt-1 text-sm text-slate-700">{item.identifying_details}</p>
                </div>
              )}

              <dl className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-100 pt-5 text-sm sm:grid-cols-2">
                <div className="flex items-center gap-2.5 text-slate-600">
                  <MapPin className="h-4 w-4 shrink-0 text-[#19A7A0]" />
                  <div>
                    <dt className="text-[11px] uppercase tracking-wider text-slate-400">Location</dt>
                    <dd className="font-semibold text-[#252638]">{item.location}</dd>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 text-slate-600">
                  <Calendar className="h-4 w-4 shrink-0 text-[#5B3A8E]" />
                  <div>
                    <dt className="text-[11px] uppercase tracking-wider text-slate-400">
                      {item.type === 'Lost' ? 'Date Lost' : 'Date Found'}
                    </dt>
                    <dd className="font-semibold text-[#252638]">{formatDate(item.item_date)}</dd>
                  </div>
                </div>

                {item.color && (
                  <div className="flex items-center gap-2.5 text-slate-600">
                    <Palette className="h-4 w-4 shrink-0 text-slate-400" />
                    <div>
                      <dt className="text-[11px] uppercase tracking-wider text-slate-400">Color</dt>
                      <dd className="font-semibold text-[#252638]">{item.color}</dd>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2.5 text-slate-600">
                  <User className="h-4 w-4 shrink-0 text-slate-400" />
                  <div>
                    <dt className="text-[11px] uppercase tracking-wider text-slate-400">Posted By</dt>
                    <dd className="font-semibold text-[#252638]">
                      {item.owner?.name || 'Community Member'}{' '}
                      <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                        {item.owner?.role || 'Member'}
                      </span>
                    </dd>
                  </div>
                </div>
              </dl>
            </div>

            {/* Action Buttons */}
            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
              {isReturned && (
                <div className="flex w-full items-center gap-2 rounded-xl bg-slate-100 px-4 py-3 text-sm font-medium text-slate-700">
                  <ArchiveRestore className="h-4 w-4 text-slate-500" />
                  This item has already been marked as Returned. Claims are closed.
                </div>
              )}

              {canClaim && !myClaim && (
                <button
                  type="button"
                  onClick={() => {
                    if (!user) {
                      navigate('/auth', { state: { from: `/items/${item.id}` } });
                    } else {
                      setClaimOpen(true);
                    }
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#19A7A0] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#148c86] transition-colors"
                >
                  <HandHeart className="h-4 w-4" />
                  This Is Mine
                </button>
              )}

              {myClaim && (
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
                      myClaim.status === 'Approved'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : myClaim.status === 'Rejected'
                        ? 'bg-red-50 text-red-700 border border-red-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    Your Claim: {myClaim.status}
                  </span>
                  <Link
                    to={`/messages?item=${item.id}&partner=${item.user_id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#5B3A8E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#492d74]"
                  >
                    <MessageSquare className="h-4 w-4" />
                    Message Finder Privately
                  </Link>
                </div>
              )}

              {canManage && (
                <div className="flex flex-wrap items-center gap-2.5 ml-auto">
                  {!isReturned && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({ open: true, action: 'mark_returned', payload: null })
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Mark as Returned
                    </button>
                  )}
                  <Link
                    to={`/report?edit=${item.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmState({ open: true, action: 'delete_item', payload: null })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Claim Submission Drawer / Form */}
      {claimOpen && (
        <form
          onSubmit={handleClaimSubmit}
          className="mt-6 rounded-2xl border border-[#19A7A0]/40 bg-white p-6 shadow-md"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="flex items-center gap-2 text-lg font-bold text-[#252638]">
                <Lock className="h-4 w-4 text-[#19A7A0]" />
                Submit Private Ownership Claim
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Explain why this item belongs to you (e.g., unique marks, contents inside, exact
                spot where you lost it). Only the finder can view your message.
              </p>
            </div>
          </div>

          <textarea
            required
            rows={3}
            maxLength={1000}
            value={claimMsg}
            onChange={(e) => setClaimMsg(e.target.value)}
            placeholder="Describe hidden markings, contents, or details only the real owner would know..."
            className="mt-4 w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 text-sm outline-none focus:border-[#19A7A0] focus:bg-white focus:ring-2 focus:ring-[#19A7A0]/15"
          />

          <div className="mt-4 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setClaimOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingClaim}
              className="rounded-xl bg-[#19A7A0] px-5 py-2 text-sm font-semibold text-white hover:bg-[#148c86] disabled:opacity-60"
            >
              {submittingClaim ? 'Sending Claim...' : 'Send Private Claim'}
            </button>
          </div>
        </form>
      )}

      {/* Owner / Admin Claims Review Section */}
      {canManage && item.type === 'Found' && (
        <section className="mt-8 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#252638]">
              <ShieldCheck className="h-5 w-5 text-[#5B3A8E]" />
              Ownership Claims ({claims.length})
            </h2>
            <span className="text-xs text-slate-500">Private to you &amp; moderators</span>
          </div>

          {claims.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">
              No claims submitted yet. You&apos;ll receive an in-app notification when someone clicks
              &ldquo;This Is Mine&rdquo;.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {claims.map((claim) => (
                <div
                  key={claim.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#252638]">
                        {claim.claimant?.name || 'Community Member'}
                      </span>
                      <span className="rounded bg-[#EEE8F7] px-2 py-0.5 text-[11px] font-semibold text-[#5B3A8E]">
                        {claim.claimant?.role || 'Member'}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          claim.status === 'Approved'
                            ? 'bg-emerald-100 text-emerald-700'
                            : claim.status === 'Rejected'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {claim.status}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700">&ldquo;{claim.message}&rdquo;</p>
                    <p className="text-xs text-slate-400">Submitted {timeAgo(claim.created_at)}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                      to={`/messages?item=${item.id}&partner=${claim.claimant_id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#5B3A8E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#492d74]"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      Message
                    </Link>

                    {claim.status === 'Pending' && !isReturned && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({ open: true, action: 'approve_claim', payload: claim })
                          }
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({ open: true, action: 'reject_claim', payload: claim })
                          }
                          className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Reject
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Intelligent Matches Section (visible to owner / involved users) */}
      {matches.length > 0 && (
        <section className="mt-8 rounded-2xl border border-[#19A7A0]/30 bg-gradient-to-br from-[#EEE8F7]/50 to-teal-50/50 p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#252638]">
            <Sparkles className="h-5 w-5 text-[#19A7A0]" />
            We found possible matches for this item!
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Matches are suggested automatically by comparing item name, category, location, date,
            and color. Always verify ownership before returning.
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {matches.map((m) => {
              const other = item.type === 'Lost' ? m.found_item : m.lost_item;
              if (!other) return null;
              return (
                <Link
                  key={m.id}
                  to={`/items/${other.id}`}
                  className="flex items-center justify-between gap-4 rounded-xl border border-white bg-white p-4 shadow-xs transition-all hover:border-[#19A7A0] hover:shadow-md"
                >
                  <div className="min-w-0">
                    <span
                      className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getMatchBadgeColor(
                        m.match_score
                      )}`}
                    >
                      {m.match_score}% Possible Match
                    </span>
                    <h4 className="mt-1.5 truncate text-sm font-bold text-[#252638]">
                      {other.title}
                    </h4>
                    <p className="truncate text-xs text-slate-500">
                      {other.location} · {formatDate(other.item_date)}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-[#EEE8F7] px-3 py-1.5 text-xs font-semibold text-[#5B3A8E]">
                    Inspect
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <ConfirmDialog
        open={confirmState.open}
        title={
          confirmState.action === 'delete_item'
            ? 'Delete Listing?'
            : confirmState.action === 'mark_returned'
            ? 'Mark Item as Returned?'
            : confirmState.action === 'approve_claim'
            ? 'Approve Ownership Claim?'
            : 'Reject Claim?'
        }
        description={
          confirmState.action === 'delete_item'
            ? 'This will permanently remove the listing and its claims. This cannot be undone.'
            : confirmState.action === 'mark_returned'
            ? 'The item will move from active listings to the Returned Items history and stop accepting new claims.'
            : confirmState.action === 'approve_claim'
            ? 'Approving notifies the claimant so you can coordinate handing back the item via private chat.'
            : 'Rejecting informs the claimant that their description did not match.'
        }
        variant={
          confirmState.action === 'delete_item' || confirmState.action === 'reject_claim'
            ? 'danger'
            : 'teal'
        }
        confirmLabel={
          confirmState.action === 'delete_item'
            ? 'Delete Permanently'
            : confirmState.action === 'mark_returned'
            ? 'Yes, Mark Returned'
            : confirmState.action === 'approve_claim'
            ? 'Approve Claim'
            : 'Reject Claim'
        }
        loading={actionLoading}
        onConfirm={executeConfirmedAction}
        onCancel={() => setConfirmState({ open: false, action: null, payload: null })}
      />
    </div>
  );
}
