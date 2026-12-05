import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Send,
  Lock,
  MessageSquare,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import {
  fetchItemById,
  fetchMyConversations,
  fetchPublicProfilesByIds,
  markItemReturned,
  markThreadMessagesRead,
  sendMessage,
} from '../lib/api';
import { supabase } from '../lib/supabase';
import { timeAgo } from '../lib/constants';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ConfirmDialog } from '../components/ConfirmDialog';

export function MessagesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedItemId = searchParams.get('item');
  const requestedPartnerId = searchParams.get('partner');

  const { user, refreshCounts } = useAuth();
  const toast = useToast();

  const [threads, setThreads] = useState([]);
  const [activeThreadKey, setActiveThreadKey] = useState(null);
  const [draftThread, setDraftThread] = useState(null);
  const [messageText, setMessageText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [confirmReturnOpen, setConfirmReturnOpen] = useState(false);
  const [returning, setReturning] = useState(false);

  const bottomRef = useRef(null);

  const loadThreads = useCallback(async () => {
    if (!user?.id) return;
    try {
      const list = await fetchMyConversations(user.id);
      setThreads(list);

      if (requestedItemId && requestedPartnerId) {
        const key = `${requestedItemId}::${requestedPartnerId}`;
        const existing = list.find((t) => t.key === key);
        if (existing) {
          setActiveThreadKey(existing.key);
          setDraftThread(null);
        } else {
          // Prepare a new conversation draft from item + partner
          const [item, profiles] = await Promise.all([
            fetchItemById(requestedItemId).catch(() => null),
            fetchPublicProfilesByIds([requestedPartnerId]),
          ]);
          if (item && profiles[requestedPartnerId]) {
            setDraftThread({
              key,
              itemId: item.id,
              item,
              partnerId: requestedPartnerId,
              partner: profiles[requestedPartnerId],
              messages: [],
              unreadCount: 0,
            });
            setActiveThreadKey(key);
          }
        }
      } else if (!activeThreadKey && list.length > 0) {
        setActiveThreadKey(list[0].key);
      }
    } catch (err) {
      toast.error(err.message || 'Could not load conversations.');
    } finally {
      setLoading(false);
    }
  }, [user?.id, requestedItemId, requestedPartnerId]);

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  const activeThread =
    threads.find((t) => t.key === activeThreadKey) ||
    (draftThread?.key === activeThreadKey ? draftThread : null);

  // Mark messages read when opening a thread
  useEffect(() => {
    if (!user?.id || !activeThread || activeThread.messages.length === 0) return;
    if (activeThread.unreadCount > 0) {
      markThreadMessagesRead({
        userId: user.id,
        partnerId: activeThread.partnerId,
        itemId: activeThread.itemId,
      }).then(() => {
        refreshCounts();
        setThreads((prev) =>
          prev.map((t) => (t.key === activeThread.key ? { ...t, unreadCount: 0 } : t))
        );
      });
    }
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeThread?.key, activeThread?.messages.length, user?.id]);

  // Realtime subscription for incoming/outgoing messages
  useEffect(() => {
    if (!supabase || !user?.id) return;
    const channel = supabase
      .channel(`chat-${user.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const msg = payload.new;
          if (msg.sender_id === user.id || msg.receiver_id === user.id) {
            loadThreads();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, loadThreads]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!activeThread || !messageText.trim()) return;

    setSending(true);
    try {
      await sendMessage({
        senderId: user.id,
        receiverId: activeThread.partnerId,
        itemId: activeThread.itemId,
        message: messageText,
      });
      setMessageText('');
      setDraftThread(null);
      await loadThreads();
      await refreshCounts();
    } catch (err) {
      toast.error(err.message || 'Could not send message.');
    } finally {
      setSending(false);
    }
  };

  const handleMarkReturnedFromChat = async () => {
    if (!activeThread?.item) return;
    setReturning(true);
    try {
      await markItemReturned(activeThread.item.id);
      toast.success('Item marked as Returned!');
      setConfirmReturnOpen(false);
      await loadThreads();
      await refreshCounts();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setReturning(false);
    }
  };

  const allDisplayThreads = draftThread && !threads.some((t) => t.key === draftThread.key)
    ? [draftThread, ...threads]
    : threads;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#252638] sm:text-3xl">
            Private Messages
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
            <Lock className="h-4 w-4 text-[#19A7A0]" />
            Coordinate item returns safely without sharing your email or phone number.
          </p>
        </div>
      </div>

      <div className="mt-6 grid h-[640px] overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm md:grid-cols-12">
        {/* Thread List */}
        <aside className="flex flex-col border-b border-slate-200 md:col-span-4 md:border-b-0 md:border-r">
          <div className="border-b border-slate-100 px-4 py-3.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Conversations ({allDisplayThreads.length})
            </h2>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-slate-100">
            {loading ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-16 animate-pulse rounded-xl bg-slate-100" />
                ))}
              </div>
            ) : allDisplayThreads.length === 0 ? (
              <div className="p-8 text-center">
                <MessageSquare className="mx-auto h-9 w-9 text-slate-300" />
                <p className="mt-2 text-sm font-semibold text-slate-700">No messages yet</p>
                <p className="mt-1 text-xs text-slate-500">
                  Submit a &ldquo;This Is Mine&rdquo; claim on a found item or inspect a match to
                  start chatting privately.
                </p>
              </div>
            ) : (
              allDisplayThreads.map((t) => {
                const selected = t.key === activeThread?.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => {
                      setActiveThreadKey(t.key);
                      setSearchParams({ item: t.itemId, partner: t.partnerId });
                    }}
                    className={`w-full px-4 py-3.5 text-left transition-colors ${
                      selected ? 'bg-[#EEE8F7]/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-bold text-[#252638]">
                        {t.partner?.name || 'Community Member'}
                      </span>
                      {t.unreadCount > 0 && (
                        <span className="rounded-full bg-[#19A7A0] px-2 py-0.5 text-[10px] font-bold text-white">
                          {t.unreadCount}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs font-semibold text-[#5B3A8E]">
                      Re: {t.item?.title || 'Item'}
                    </p>
                    <p className="mt-1 truncate text-xs text-slate-500">
                      {t.lastMessage?.message || 'Start conversation...'}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Active Chat Pane */}
        <section className="flex flex-col md:col-span-8 min-h-0">
          {!activeThread ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <ShieldCheck className="h-12 w-12 text-[#5B3A8E]/40" />
              <h3 className="mt-3 text-base font-bold text-[#252638]">
                Select a conversation
              </h3>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                All messages are private between the item finder and potential owner.
              </p>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 bg-slate-50/60">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#252638]">
                      {activeThread.partner?.name}
                    </span>
                    <span className="rounded bg-[#EEE8F7] px-2 py-0.5 text-[10px] font-semibold text-[#5B3A8E]">
                      {activeThread.partner?.role}
                    </span>
                  </div>
                  <Link
                    to={`/items/${activeThread.itemId}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#19A7A0] hover:underline"
                  >
                    {activeThread.item?.title}
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>

                {activeThread.item?.user_id === user?.id &&
                  activeThread.item?.status === 'Active' && (
                    <button
                      type="button"
                      onClick={() => setConfirmReturnOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark as Returned
                    </button>
                  )}
              </div>

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 bg-[#F8F9FC]/60 p-5">
                {activeThread.messages.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-white p-5 text-center text-xs text-slate-500">
                    Send a message to verify item details and agree on a safe campus or community
                    handover spot (e.g., Main Office / Security Desk).
                  </div>
                ) : (
                  activeThread.messages.map((m) => {
                    const isMine = m.sender_id === user?.id;
                    return (
                      <div
                        key={m.id}
                        className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-xs ${
                            isMine
                              ? 'bg-[#5B3A8E] text-white rounded-br-xs'
                              : 'bg-white text-[#252638] border border-slate-200/80 rounded-bl-xs'
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words">{m.message}</p>
                          <span
                            className={`mt-1 block text-[10px] ${
                              isMine ? 'text-purple-200' : 'text-slate-400'
                            }`}
                          >
                            {timeAgo(m.created_at)}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              {/* Input Bar */}
              <form
                onSubmit={handleSend}
                className="flex items-center gap-2.5 border-t border-slate-200 bg-white p-3.5"
              >
                <input
                  type="text"
                  maxLength={2000}
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder="Write a private message to coordinate return..."
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm outline-none focus:border-[#5B3A8E] focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={sending || !messageText.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#5B3A8E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#492d74] disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  Send
                </button>
              </form>
            </>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={confirmReturnOpen}
        title="Confirm Item Return"
        description="Has this belonging been safely returned to its rightful owner? Marking it Returned moves it out of active listings."
        variant="teal"
        confirmLabel="Yes, Mark Returned"
        loading={returning}
        onConfirm={handleMarkReturnedFromChat}
        onCancel={() => setConfirmReturnOpen(false)}
      />
    </div>
  );
}
