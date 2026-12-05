import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);

  const fetchProfile = useCallback(async (userId) => {
    if (!supabase || !userId) {
      setProfile(null);
      return null;
    }
    const { data, error } = await supabase
      .from('users')
      .select('id, name, email, role, profile_image, created_at')
      .eq('id', userId)
      .maybeSingle();

    if (!error && data) {
      setProfile(data);
      return data;
    }
    return null;
  }, []);

  const refreshCounts = useCallback(async (userId) => {
    if (!supabase || !userId) {
      setUnreadNotifications(0);
      setUnreadMessages(0);
      return;
    }

    const [{ count: notifCount }, { count: msgCount }] = await Promise.all([
      supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('is_read', false),
      supabase
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('receiver_id', userId)
        .is('read_at', null),
    ]);

    setUnreadNotifications(notifCount ?? 0);
    setUnreadMessages(msgCount ?? 0);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data: { session: initialSession } }) => {
      if (!mounted) return;
      setSession(initialSession);
      setLoading(false);
    });

    // IMPORTANT: Never await Supabase DB queries directly inside onAuthStateChange
    // because @supabase/supabase-js holds the Navigator Lock during auth callbacks.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      if (!nextSession?.user) {
        setProfile(null);
        setUnreadNotifications(0);
        setUnreadMessages(0);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Load profile and unread counts outside onAuthStateChange once session is set
  useEffect(() => {
    const userId = session?.user?.id;
    if (!isSupabaseConfigured || !supabase || !userId) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      if (cancelled) return;
      const loaded = await fetchProfile(userId);
      if (!loaded && !cancelled) {
        // Brief retry in case auth trigger just committed
        setTimeout(() => {
          if (!cancelled) fetchProfile(userId);
        }, 300);
      }
      if (!cancelled) {
        await refreshCounts(userId);
      }
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [session?.user?.id, fetchProfile, refreshCounts]);

  // Poll/subscribe to unread badges while signed in
  useEffect(() => {
    const userId = session?.user?.id;
    if (!supabase || !userId) return;

    const channel = supabase
      .channel(`user-alerts-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        () => refreshCounts(userId)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages', filter: `receiver_id=eq.${userId}` },
        () => refreshCounts(userId)
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session?.user?.id, refreshCounts]);

  const signUp = async ({ name, email, password, role }) => {
    if (!supabase) throw new Error('Supabase is not configured yet.');
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          name: name.trim(),
          role,
        },
      },
    });
    if (error) throw error;
    return data;
  };

  const signIn = async ({ email, password }) => {
    if (!supabase) throw new Error('Supabase is not configured yet.');
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw error;
    return data;
  };

  const signOut = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setSession(null);
    setProfile(null);
    setUnreadNotifications(0);
    setUnreadMessages(0);
  };

  const updateProfile = async (updates) => {
    if (!supabase || !session?.user) throw new Error('You must be signed in.');
    const { data, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', session.user.id)
      .select('id, name, email, role, profile_image, created_at')
      .single();
    if (error) throw error;
    setProfile(data);
    return data;
  };

  const effectiveProfile =
    profile ||
    (session?.user
      ? {
          id: session.user.id,
          name: session.user.user_metadata?.name || session.user.email?.split('@')[0] || 'Member',
          email: session.user.email,
          role: session.user.user_metadata?.role || 'Community',
          profile_image: null,
        }
      : null);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile: effectiveProfile,
        loading,
        isAdmin: effectiveProfile?.role === 'Admin',
        unreadNotifications,
        unreadMessages,
        refreshCounts: () => refreshCounts(session?.user?.id),
        refreshProfile: () => fetchProfile(session?.user?.id),
        signUp,
        signIn,
        signOut,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
