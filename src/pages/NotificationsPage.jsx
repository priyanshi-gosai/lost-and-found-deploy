import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Sparkles,
  HandHeart,
  MessageSquare,
  CheckCircle2,
  CheckCheck,
} from 'lucide-react';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../lib/api';
import { timeAgo } from '../lib/constants';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const TYPE_META = {
  match: { icon: Sparkles, style: 'bg-teal-50 text-[#19A7A0]' },
  claim_received: { icon: HandHeart, style: 'bg-[#EEE8F7] text-[#5B3A8E]' },
  claim_status: { icon: CheckCircle2, style: 'bg-emerald-50 text-emerald-700' },
  message: { icon: MessageSquare, style: 'bg-indigo-50 text-indigo-700' },
  item_returned: { icon: CheckCircle2, style: 'bg-slate-100 text-slate-600' },
};

export function NotificationsPage() {
  const { user, refreshCounts } = useAuth();
  const toast = useToast();
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const list = await fetchNotifications(user.id);
      setNotifications(list);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
      await refreshCounts();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleMarkAll = async () => {
    if (!user?.id) return;
    try {
      await markAllNotificationsRead(user.id);
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      await refreshCounts();
      toast.success('All notifications marked as read.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const displayed =
    filter === 'unread' ? notifications.filter((n) => !n.is_read) : notifications;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#252638] sm:text-3xl">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Smart match alerts, claim updates, private messages, and return confirmations.
          </p>
        </div>

        {notifications.some((n) => !n.is_read) && (
          <button
            type="button"
            onClick={handleMarkAll}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#EEE8F7] px-4 py-2 text-xs font-semibold text-[#5B3A8E] hover:bg-[#5B3A8E] hover:text-white transition-colors"
          >
            <CheckCheck className="h-4 w-4" />
            Mark All Read
          </button>
        )}
      </div>

      <div className="mt-6 flex gap-2">
        {['all', 'unread'].map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-xl px-4 py-1.5 text-xs font-semibold capitalize ${
              filter === f ? 'bg-[#5B3A8E] text-white' : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-3">
        {loading ? (
          [1, 2, 3].map((n) => <div key={n} className="h-20 animate-pulse rounded-2xl bg-slate-200/70" />)
        ) : displayed.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <Bell className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-base font-bold text-[#252638]">You&apos;re all caught up!</h3>
            <p className="mt-1 text-sm text-slate-500">
              No {filter === 'unread' ? 'unread ' : ''}notifications right now.
            </p>
          </div>
        ) : (
          displayed.map((n) => {
            const meta = TYPE_META[n.type] || TYPE_META.match;
            const Icon = meta.icon;
            const targetHref =
              n.type === 'message'
                ? '/messages'
                : n.related_item_id
                ? `/items/${n.related_item_id}`
                : '/dashboard';

            return (
              <div
                key={n.id}
                className={`flex items-start justify-between gap-4 rounded-2xl border p-4 transition-colors ${
                  n.is_read
                    ? 'border-slate-200/80 bg-white'
                    : 'border-[#5B3A8E]/30 bg-[#EEE8F7]/30 shadow-xs'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.style}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[#252638]">{n.message}</p>
                    <div className="mt-1.5 flex items-center gap-3 text-xs text-slate-400">
                      <span>{timeAgo(n.created_at)}</span>
                      <Link
                        to={targetHref}
                        onClick={() => !n.is_read && handleMarkRead(n.id)}
                        className="font-semibold text-[#5B3A8E] hover:underline"
                      >
                        Open
                      </Link>
                    </div>
                  </div>
                </div>

                {!n.is_read && (
                  <button
                    type="button"
                    onClick={() => handleMarkRead(n.id)}
                    className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Mark read
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
