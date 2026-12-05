import { isSupabaseConfigured, supabase } from './supabase';
import { validateImageFile } from './constants';

function ensureConfigured() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.');
  }
}

export async function fetchPublicProfilesByIds(ids) {
  if (!supabase || !ids?.length) return {};
  const uniqueIds = [...new Set(ids.filter(Boolean))];
  if (!uniqueIds.length) return {};

  const { data, error } = await supabase
    .from('public_profiles')
    .select('id, name, role, profile_image, created_at')
    .in('id', uniqueIds);

  if (error || !data) return {};
  return Object.fromEntries(data.map((p) => [p.id, p]));
}

export async function getPlatformStats() {
  if (!isSupabaseConfigured || !supabase) {
    return { total_items: 0, returned_items: 0, active_lost: 0, active_found: 0 };
  }
  const { data, error } = await supabase.rpc('get_platform_stats');
  if (error || !data || !data.length) {
    return { total_items: 0, returned_items: 0, active_lost: 0, active_found: 0 };
  }
  const row = data[0];
  return {
    total_items: Number(row.total_items || 0),
    returned_items: Number(row.returned_items || 0),
    active_lost: Number(row.active_lost || 0),
    active_found: Number(row.active_found || 0),
  };
}

export async function fetchItems({
  status = 'Active',
  type = 'All',
  category = 'All',
  location = '',
  search = '',
  sort = 'newest',
  page = 1,
  pageSize = 12,
  userId = null,
} = {}) {
  if (!isSupabaseConfigured || !supabase) {
    return { items: [], count: 0 };
  }

  let query = supabase
    .from('items')
    .select('*', { count: 'exact' });

  if (status && status !== 'All') {
    query = query.eq('status', status);
  }
  if (type && type !== 'All') {
    query = query.eq('type', type);
  }
  if (category && category !== 'All') {
    query = query.eq('category', category);
  }
  if (userId) {
    query = query.eq('user_id', userId);
  }
  if (location?.trim()) {
    query = query.ilike('location', `%${location.trim()}%`);
  }
  if (search?.trim()) {
    const q = search.trim().replace(/[%_,]/g, ' ');
    query = query.or(
      `title.ilike.%${q}%,description.ilike.%${q}%,location.ilike.%${q}%,color.ilike.%${q}%,identifying_details.ilike.%${q}%`
    );
  }

  if (sort === 'oldest') {
    query = query.order('created_at', { ascending: true });
  } else {
    query = query.order('created_at', { ascending: false });
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  query = query.range(from, to);

  const { data, error, count } = await query;
  if (error) throw error;

  const profiles = await fetchPublicProfilesByIds((data || []).map((i) => i.user_id));
  const enriched = (data || []).map((item) => ({
    ...item,
    owner: profiles[item.user_id] || { id: item.user_id, name: 'Community Member', role: 'Community' },
  }));

  return { items: enriched, count: count || 0 };
}

export async function fetchItemById(itemId) {
  ensureConfigured();
  const { data, error } = await supabase
    .from('items')
    .select('*')
    .eq('id', itemId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const profiles = await fetchPublicProfilesByIds([data.user_id]);
  return {
    ...data,
    owner: profiles[data.user_id] || { id: data.user_id, name: 'Community Member', role: 'Community' },
  };
}

export async function uploadItemPhoto(file, userId) {
  ensureConfigured();
  const check = validateImageFile(file);
  if (!check.valid) throw new Error(check.error);

  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const path = `${userId}/${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from('item-photos')
    .upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from('item-photos').getPublicUrl(path);
  return data.publicUrl;
}

export async function createItem(payload, userId) {
  ensureConfigured();
  const { data, error } = await supabase
    .from('items')
    .insert({
      user_id: userId,
      title: payload.title.trim(),
      type: payload.type,
      category: payload.category,
      location: payload.location.trim(),
      item_date: payload.item_date,
      description: payload.description.trim(),
      identifying_details: payload.identifying_details?.trim() || null,
      color: payload.color?.trim() || null,
      image_url: payload.image_url || null,
      status: 'Active',
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateItem(itemId, updates) {
  ensureConfigured();
  const { data, error } = await supabase
    .from('items')
    .update(updates)
    .eq('id', itemId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function markItemReturned(itemId) {
  return updateItem(itemId, { status: 'Returned' });
}

export async function deleteItem(itemId) {
  ensureConfigured();
  const { error } = await supabase.from('items').delete().eq('id', itemId);
  if (error) throw error;
}

// ---------------- CLAIMS ----------------

export async function fetchClaimsForItem(itemId) {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('claims')
    .select('*')
    .eq('item_id', itemId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  const profiles = await fetchPublicProfilesByIds((data || []).map((c) => c.claimant_id));
  return (data || []).map((c) => ({
    ...c,
    claimant: profiles[c.claimant_id] || { id: c.claimant_id, name: 'Community Member', role: 'Community' },
  }));
}

export async function fetchMyClaims(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return { submitted: [], received: [] };

  const { data: submitted, error: subErr } = await supabase
    .from('claims')
    .select('*, items(*)')
    .eq('claimant_id', userId)
    .order('created_at', { ascending: false });
  if (subErr) throw subErr;

  const { data: myItems } = await supabase.from('items').select('id').eq('user_id', userId);
  const myItemIds = (myItems || []).map((i) => i.id);

  let received = [];
  if (myItemIds.length > 0) {
    const { data: recData, error: recErr } = await supabase
      .from('claims')
      .select('*, items(*)')
      .in('item_id', myItemIds)
      .order('created_at', { ascending: false });
    if (recErr) throw recErr;
    const profiles = await fetchPublicProfilesByIds((recData || []).map((c) => c.claimant_id));
    received = (recData || []).map((c) => ({
      ...c,
      claimant: profiles[c.claimant_id] || { id: c.claimant_id, name: 'Community Member', role: 'Community' },
    }));
  }

  return { submitted: submitted || [], received };
}

export async function submitClaim({ itemId, claimantId, message }) {
  ensureConfigured();
  const { data, error } = await supabase
    .from('claims')
    .insert({
      item_id: itemId,
      claimant_id: claimantId,
      message: message.trim(),
      status: 'Pending',
    })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error('You have already submitted an active claim for this item.');
    }
    throw error;
  }
  return data;
}

export async function updateClaimStatus(claimId, status) {
  ensureConfigured();
  const { data, error } = await supabase
    .from('claims')
    .update({ status })
    .eq('id', claimId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// ---------------- MATCHES ----------------

export async function fetchMatchesForItem(itemId) {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('matches')
    .select(`
      *,
      lost_item:items!matches_lost_item_id_fkey(*),
      found_item:items!matches_found_item_id_fkey(*)
    `)
    .or(`lost_item_id.eq.${itemId},found_item_id.eq.${itemId}`)
    .neq('status', 'Dismissed')
    .order('match_score', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function fetchMyMatches(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return [];
  const { data, error } = await supabase
    .from('matches')
    .select(`
      *,
      lost_item:items!matches_lost_item_id_fkey(*),
      found_item:items!matches_found_item_id_fkey(*)
    `)
    .neq('status', 'Dismissed')
    .order('match_score', { ascending: false });

  if (error) throw error;
  return (data || []).filter(
    (m) => m.lost_item?.user_id === userId || m.found_item?.user_id === userId
  );
}

export async function dismissMatch(matchId) {
  ensureConfigured();
  const { error } = await supabase
    .from('matches')
    .update({ status: 'Dismissed' })
    .eq('id', matchId);
  if (error) throw error;
}

// ---------------- MESSAGES ----------------

export async function fetchMyConversations(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return [];

  const { data, error } = await supabase
    .from('messages')
    .select('*, items(id, title, type, status, image_url, user_id)')
    .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
    .order('created_at', { ascending: true });

  if (error) throw error;
  if (!data?.length) return [];

  const partnerIds = data.map((m) => (m.sender_id === userId ? m.receiver_id : m.sender_id));
  const profiles = await fetchPublicProfilesByIds(partnerIds);

  const threadMap = new Map();
  for (const msg of data) {
    const partnerId = msg.sender_id === userId ? msg.receiver_id : msg.sender_id;
    const key = `${msg.item_id}::${partnerId}`;
    if (!threadMap.has(key)) {
      threadMap.set(key, {
        key,
        itemId: msg.item_id,
        item: msg.items,
        partnerId,
        partner: profiles[partnerId] || { id: partnerId, name: 'Community Member', role: 'Community' },
        messages: [],
        unreadCount: 0,
        lastMessage: msg,
      });
    }
    const thread = threadMap.get(key);
    thread.messages.push(msg);
    thread.lastMessage = msg;
    if (msg.receiver_id === userId && !msg.read_at) {
      thread.unreadCount += 1;
    }
  }

  return [...threadMap.values()].sort(
    (a, b) => new Date(b.lastMessage.created_at) - new Date(a.lastMessage.created_at)
  );
}

export async function sendMessage({ senderId, receiverId, itemId, message }) {
  ensureConfigured();
  const { data, error } = await supabase
    .from('messages')
    .insert({
      sender_id: senderId,
      receiver_id: receiverId,
      item_id: itemId,
      message: message.trim(),
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function markThreadMessagesRead({ userId, partnerId, itemId }) {
  if (!supabase || !userId) return;
  await supabase
    .from('messages')
    .update({ read_at: new Date().toISOString() })
    .eq('receiver_id', userId)
    .eq('sender_id', partnerId)
    .eq('item_id', itemId)
    .is('read_at', null);
}

// ---------------- NOTIFICATIONS ----------------

export async function fetchNotifications(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return [];
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) throw error;
  return data || [];
}

export async function markNotificationRead(notificationId) {
  ensureConfigured();
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId);
  if (error) throw error;
}

export async function markAllNotificationsRead(userId) {
  ensureConfigured();
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false);
  if (error) throw error;
}

// ---------------- ADMIN ----------------

export async function fetchAdminOverview() {
  ensureConfigured();
  const [{ data: items, error: itemsErr }, { data: claims, error: claimsErr }, { data: users, error: usersErr }] =
    await Promise.all([
      supabase.from('items').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('claims').select('*, items(title, type, status)').order('created_at', { ascending: false }).limit(50),
      supabase.from('users').select('id, name, email, role, created_at').order('created_at', { ascending: false }).limit(100),
    ]);

  if (itemsErr) throw itemsErr;
  if (claimsErr) throw claimsErr;
  if (usersErr) throw usersErr;

  const profileMap = Object.fromEntries((users || []).map((u) => [u.id, u]));
  return {
    items: (items || []).map((i) => ({ ...i, owner: profileMap[i.user_id] })),
    claims: (claims || []).map((c) => ({ ...c, claimant: profileMap[c.claimant_id] })),
    users: users || [],
  };
}
