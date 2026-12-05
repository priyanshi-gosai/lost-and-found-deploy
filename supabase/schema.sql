-- ============================================================================
-- Lost & Found – Smart Community Recovery Platform
-- Complete PostgreSQL + Supabase Schema, Indexes, RLS Policies & Triggers
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2 AND char_length(name) <= 100),
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'Community' CHECK (role IN ('Student', 'Teacher', 'Staff', 'Community', 'Admin')),
  profile_image TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 2 AND char_length(title) <= 120),
  type TEXT NOT NULL CHECK (type IN ('Lost', 'Found')),
  category TEXT NOT NULL CHECK (
    category IN (
      'Electronics',
      'Stationery',
      'Water Bottles',
      'Bags',
      'ID Cards',
      'Clothing',
      'Books',
      'Keys',
      'Accessories',
      'Other'
    )
  ),
  location TEXT NOT NULL CHECK (char_length(trim(location)) >= 2 AND char_length(location) <= 140),
  item_date DATE NOT NULL CHECK (item_date <= CURRENT_DATE + INTERVAL '1 day'),
  description TEXT NOT NULL CHECK (char_length(trim(description)) >= 5 AND char_length(description) <= 1000),
  identifying_details TEXT CHECK (identifying_details IS NULL OR char_length(identifying_details) <= 500),
  image_url TEXT,
  color TEXT CHECK (color IS NULL OR char_length(color) <= 50),
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Returned')),
  returned_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  claimant_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  message TEXT NOT NULL CHECK (char_length(trim(message)) >= 8 AND char_length(message) <= 1000),
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  message TEXT NOT NULL CHECK (char_length(trim(message)) >= 1 AND char_length(message) <= 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  read_at TIMESTAMPTZ,
  CONSTRAINT messages_no_self CHECK (sender_id <> receiver_id)
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('match', 'claim_received', 'claim_status', 'message', 'item_returned')),
  message TEXT NOT NULL,
  related_item_id UUID REFERENCES public.items(id) ON DELETE CASCADE,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lost_item_id UUID NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  found_item_id UUID NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  match_score INTEGER NOT NULL CHECK (match_score >= 0 AND match_score <= 100),
  status TEXT NOT NULL DEFAULT 'Suggested' CHECK (status IN ('Suggested', 'Dismissed', 'Resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT matches_unique_pair UNIQUE (lost_item_id, found_item_id),
  CONSTRAINT matches_distinct_items CHECK (lost_item_id <> found_item_id)
);

-- ----------------------------------------------------------------------------
-- 2. INDEXES
-- ----------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_items_status_type_created ON public.items (status, type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_items_category ON public.items (category);
CREATE INDEX IF NOT EXISTS idx_items_user_id ON public.items (user_id);
CREATE INDEX IF NOT EXISTS idx_items_location ON public.items (location);

CREATE UNIQUE INDEX IF NOT EXISTS idx_claims_unique_active_claim
  ON public.claims (item_id, claimant_id)
  WHERE status IN ('Pending', 'Approved');
CREATE INDEX IF NOT EXISTS idx_claims_item_id ON public.claims (item_id);
CREATE INDEX IF NOT EXISTS idx_claims_claimant_id ON public.claims (claimant_id);

CREATE INDEX IF NOT EXISTS idx_messages_participants ON public.messages (item_id, sender_id, receiver_id, created_at);
CREATE INDEX IF NOT EXISTS idx_messages_receiver_unread ON public.messages (receiver_id, read_at);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications (user_id, is_read, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_matches_lost_item ON public.matches (lost_item_id, match_score DESC);
CREATE INDEX IF NOT EXISTS idx_matches_found_item ON public.matches (found_item_id, match_score DESC);

-- ----------------------------------------------------------------------------
-- 3. PRIVACY-SAFE PUBLIC PROFILES VIEW & PLATFORM STATS RPC
-- ----------------------------------------------------------------------------
-- Never exposes email or personal contact info publicly.
CREATE OR REPLACE VIEW public.public_profiles AS
SELECT id, name, role, profile_image, created_at
FROM public.users;

GRANT SELECT ON public.public_profiles TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_platform_stats()
RETURNS TABLE (
  total_items BIGINT,
  returned_items BIGINT,
  active_lost BIGINT,
  active_found BIGINT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    COUNT(*)::BIGINT AS total_items,
    COUNT(*) FILTER (WHERE status = 'Returned')::BIGINT AS returned_items,
    COUNT(*) FILTER (WHERE status = 'Active' AND type = 'Lost')::BIGINT AS active_lost,
    COUNT(*) FILTER (WHERE status = 'Active' AND type = 'Found')::BIGINT AS active_found
  FROM public.items;
$$;

GRANT EXECUTE ON FUNCTION public.get_platform_stats() TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4. HELPER FUNCTIONS & TRIGGERS
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid() AND role = 'Admin'
  );
$$;

-- Automatically update updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  IF TG_TABLE_NAME = 'items' AND NEW.status = 'Returned' AND (OLD.status IS DISTINCT FROM 'Returned') THEN
    NEW.returned_at = NOW();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_items_updated_at ON public.items;
CREATE TRIGGER trg_items_updated_at
  BEFORE UPDATE ON public.items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_claims_updated_at ON public.claims;
CREATE TRIGGER trg_claims_updated_at
  BEFORE UPDATE ON public.claims
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Automatically create public.users row when a user signs up via Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role TEXT;
  v_name TEXT;
BEGIN
  v_role := COALESCE(NEW.raw_user_meta_data->>'role', 'Community');
  IF v_role NOT IN ('Student', 'Teacher', 'Staff', 'Community') THEN
    v_role := 'Community';
  END IF;

  v_name := NULLIF(trim(COALESCE(NEW.raw_user_meta_data->>'name', '')), '');
  IF v_name IS NULL THEN
    v_name := split_part(COALESCE(NEW.email, 'Community Member'), '@', 1);
  END IF;

  INSERT INTO public.users (id, name, email, role, profile_image)
  VALUES (
    NEW.id,
    left(v_name, 100),
    NEW.email,
    v_role,
    NEW.raw_user_meta_data->>'profile_image'
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Intelligent Lost & Found Matching Engine
CREATE OR REPLACE FUNCTION public.calculate_item_match_score(
  lost_row public.items,
  found_row public.items
)
RETURNS INTEGER
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  score INTEGER := 0;
  lost_words TEXT[];
  found_words TEXT[];
  shared_title INTEGER := 0;
  shared_desc INTEGER := 0;
  shared_loc INTEGER := 0;
  days_diff INTEGER;
  w TEXT;
BEGIN
  -- 1. Category match (30 pts)
  IF lost_row.category = found_row.category THEN
    score := score + 30;
  END IF;

  -- 2. Title keyword overlap (up to 25 pts)
  lost_words := regexp_split_to_array(lower(regexp_replace(lost_row.title, '[^a-zA-Z0-9\s]', ' ', 'g')), '\s+');
  found_words := regexp_split_to_array(lower(regexp_replace(found_row.title, '[^a-zA-Z0-9\s]', ' ', 'g')), '\s+');
  FOREACH w IN ARRAY lost_words LOOP
    IF length(w) >= 3 AND w = ANY(found_words) THEN
      shared_title := shared_title + 1;
    END IF;
  END LOOP;
  IF lower(trim(lost_row.title)) = lower(trim(found_row.title)) THEN
    score := score + 25;
  ELSIF shared_title >= 2 THEN
    score := score + 22;
  ELSIF shared_title = 1 THEN
    score := score + 14;
  END IF;

  -- 3. Description & identifying details keyword overlap (up to 15 pts)
  lost_words := regexp_split_to_array(
    lower(regexp_replace(lost_row.description || ' ' || COALESCE(lost_row.identifying_details, ''), '[^a-zA-Z0-9\s]', ' ', 'g')),
    '\s+'
  );
  found_words := regexp_split_to_array(
    lower(regexp_replace(found_row.description || ' ' || COALESCE(found_row.identifying_details, ''), '[^a-zA-Z0-9\s]', ' ', 'g')),
    '\s+'
  );
  FOREACH w IN ARRAY lost_words LOOP
    IF length(w) >= 4 AND w = ANY(found_words) THEN
      shared_desc := shared_desc + 1;
    END IF;
  END LOOP;
  score := score + LEAST(15, shared_desc * 5);

  -- 4. Location proximity / overlap (up to 15 pts)
  IF lower(trim(lost_row.location)) = lower(trim(found_row.location)) THEN
    score := score + 15;
  ELSIF position(lower(trim(lost_row.location)) IN lower(trim(found_row.location))) > 0
     OR position(lower(trim(found_row.location)) IN lower(trim(lost_row.location))) > 0 THEN
    score := score + 12;
  ELSE
    lost_words := regexp_split_to_array(lower(regexp_replace(lost_row.location, '[^a-zA-Z0-9\s]', ' ', 'g')), '\s+');
    found_words := regexp_split_to_array(lower(regexp_replace(found_row.location, '[^a-zA-Z0-9\s]', ' ', 'g')), '\s+');
    FOREACH w IN ARRAY lost_words LOOP
      IF length(w) >= 3 AND w = ANY(found_words) THEN
        shared_loc := shared_loc + 1;
      END IF;
    END LOOP;
    score := score + LEAST(10, shared_loc * 5);
  END IF;

  -- 5. Date proximity (up to 10 pts)
  days_diff := ABS(lost_row.item_date - found_row.item_date);
  IF days_diff = 0 THEN
    score := score + 10;
  ELSIF days_diff <= 2 THEN
    score := score + 7;
  ELSIF days_diff <= 7 THEN
    score := score + 4;
  END IF;

  -- 6. Color match (5 pts)
  IF lost_row.color IS NOT NULL AND found_row.color IS NOT NULL
     AND trim(lost_row.color) <> '' AND trim(found_row.color) <> ''
     AND (
       lower(trim(lost_row.color)) = lower(trim(found_row.color))
       OR position(lower(trim(lost_row.color)) IN lower(trim(found_row.color))) > 0
       OR position(lower(trim(found_row.color)) IN lower(trim(lost_row.color))) > 0
     ) THEN
    score := score + 5;
  END IF;

  -- Never reach 100% auto-confirmation
  RETURN LEAST(98, score);
END;
$$;

CREATE OR REPLACE FUNCTION public.compute_matches_for_item()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  other_item public.items%ROWTYPE;
  v_score INTEGER;
  v_lost_id UUID;
  v_found_id UUID;
  v_inserted BOOLEAN;
BEGIN
  -- If item was marked Returned, resolve open matches & notify active claimants
  IF NEW.status = 'Returned' THEN
    UPDATE public.matches
    SET status = 'Resolved'
    WHERE (lost_item_id = NEW.id OR found_item_id = NEW.id) AND status = 'Suggested';

    IF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM 'Returned' THEN
      INSERT INTO public.notifications (user_id, type, message, related_item_id)
      SELECT DISTINCT c.claimant_id,
        'item_returned',
        format('"%s" has been marked as Returned.', NEW.title),
        NEW.id
      FROM public.claims c
      WHERE c.item_id = NEW.id AND c.claimant_id <> NEW.user_id;
    END IF;
    RETURN NEW;
  END IF;

  -- Compare against active opposite-type items from other users
  FOR other_item IN
    SELECT * FROM public.items
    WHERE status = 'Active'
      AND type <> NEW.type
      AND user_id <> NEW.user_id
  LOOP
    IF NEW.type = 'Lost' THEN
      v_score := public.calculate_item_match_score(NEW, other_item);
      v_lost_id := NEW.id;
      v_found_id := other_item.id;
    ELSE
      v_score := public.calculate_item_match_score(other_item, NEW);
      v_lost_id := other_item.id;
      v_found_id := NEW.id;
    END IF;

    IF v_score >= 45 THEN
      INSERT INTO public.matches (lost_item_id, found_item_id, match_score, status)
      VALUES (v_lost_id, v_found_id, v_score, 'Suggested')
      ON CONFLICT (lost_item_id, found_item_id)
      DO UPDATE SET match_score = EXCLUDED.match_score
      RETURNING (xmax = 0) INTO v_inserted;

      -- Notify owners only when a new match is discovered
      IF v_inserted THEN
        IF NEW.type = 'Lost' THEN
          INSERT INTO public.notifications (user_id, type, message, related_item_id)
          VALUES
            (NEW.user_id, 'match', format('We found a possible match (%s%%) for your lost item "%s"!', v_score, NEW.title), other_item.id),
            (other_item.user_id, 'match', format('A new lost report "%s" may match the item you found (%s%%)!', NEW.title, v_score), NEW.id);
        ELSE
          INSERT INTO public.notifications (user_id, type, message, related_item_id)
          VALUES
            (other_item.user_id, 'match', format('We found a possible match (%s%%) for your lost item "%s"!', v_score, other_item.title), NEW.id),
            (NEW.user_id, 'match', format('Your found item "%s" may match a lost report (%s%%)!', NEW.title, v_score), other_item.id);
        END IF;
      END IF;
    END IF;
  END LOOP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_items_compute_matches ON public.items;
CREATE TRIGGER trg_items_compute_matches
  AFTER INSERT OR UPDATE OF title, category, location, item_date, description, identifying_details, color, status
  ON public.items
  FOR EACH ROW EXECUTE FUNCTION public.compute_matches_for_item();

-- Claim notifications trigger
CREATE OR REPLACE FUNCTION public.notify_on_claim_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item public.items%ROWTYPE;
BEGIN
  SELECT * INTO v_item FROM public.items WHERE id = NEW.item_id;

  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.notifications (user_id, type, message, related_item_id)
    VALUES (
      v_item.user_id,
      'claim_received',
      format('Someone submitted a "This Is Mine" claim on "%s".', v_item.title),
      v_item.id
    );
  ELSIF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.notifications (user_id, type, message, related_item_id)
    VALUES (
      NEW.claimant_id,
      'claim_status',
      format('Your claim for "%s" was %s.', v_item.title, lower(NEW.status)),
      v_item.id
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_claims_notify ON public.claims;
CREATE TRIGGER trg_claims_notify
  AFTER INSERT OR UPDATE OF status ON public.claims
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_claim_change();

-- Message notifications trigger
CREATE OR REPLACE FUNCTION public.notify_on_new_message()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item_title TEXT;
  v_sender_name TEXT;
BEGIN
  SELECT title INTO v_item_title FROM public.items WHERE id = NEW.item_id;
  SELECT name INTO v_sender_name FROM public.users WHERE id = NEW.sender_id;

  INSERT INTO public.notifications (user_id, type, message, related_item_id)
  VALUES (
    NEW.receiver_id,
    'message',
    format('New private message from %s regarding "%s".', COALESCE(v_sender_name, 'a user'), COALESCE(v_item_title, 'an item')),
    NEW.item_id
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_messages_notify ON public.messages;
CREATE TRIGGER trg_messages_notify
  AFTER INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_new_message();

-- ----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;

-- USERS: Strict privacy — users see only their own private row; admins see all
DROP POLICY IF EXISTS "users_select_own_or_admin" ON public.users;
CREATE POLICY "users_select_own_or_admin" ON public.users
  FOR SELECT USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "users_update_own" ON public.users;
CREATE POLICY "users_update_own" ON public.users
  FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (
    (auth.uid() = id AND role IN ('Student', 'Teacher', 'Staff', 'Community'))
    OR public.is_admin()
  );

-- ITEMS: Publicly readable (without poster email), owner/admin write
DROP POLICY IF EXISTS "items_select_all" ON public.items;
CREATE POLICY "items_select_all" ON public.items
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "items_insert_authenticated" ON public.items;
CREATE POLICY "items_insert_authenticated" ON public.items
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "items_update_owner_or_admin" ON public.items;
CREATE POLICY "items_update_owner_or_admin" ON public.items
  FOR UPDATE
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "items_delete_owner_or_admin" ON public.items;
CREATE POLICY "items_delete_owner_or_admin" ON public.items
  FOR DELETE USING (auth.uid() = user_id OR public.is_admin());

-- CLAIMS: Only claimant, item owner, or admin
DROP POLICY IF EXISTS "claims_select_authorized" ON public.claims;
CREATE POLICY "claims_select_authorized" ON public.claims
  FOR SELECT USING (
    claimant_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.items i WHERE i.id = claims.item_id AND i.user_id = auth.uid())
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "claims_insert_found_active" ON public.claims;
CREATE POLICY "claims_insert_found_active" ON public.claims
  FOR INSERT WITH CHECK (
    auth.uid() = claimant_id
    AND EXISTS (
      SELECT 1 FROM public.items i
      WHERE i.id = claims.item_id
        AND i.status = 'Active'
        AND i.type = 'Found'
        AND i.user_id <> auth.uid()
    )
  );

DROP POLICY IF EXISTS "claims_update_owner_or_admin" ON public.claims;
CREATE POLICY "claims_update_owner_or_admin" ON public.claims
  FOR UPDATE
  USING (
    EXISTS (SELECT 1 FROM public.items i WHERE i.id = claims.item_id AND i.user_id = auth.uid())
    OR public.is_admin()
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.items i WHERE i.id = claims.item_id AND i.user_id = auth.uid())
    OR public.is_admin()
  );

-- MESSAGES: Strictly sender or receiver
DROP POLICY IF EXISTS "messages_select_participants" ON public.messages;
CREATE POLICY "messages_select_participants" ON public.messages
  FOR SELECT USING (
    sender_id = auth.uid() OR receiver_id = auth.uid() OR public.is_admin()
  );

DROP POLICY IF EXISTS "messages_insert_authorized_participants" ON public.messages;
CREATE POLICY "messages_insert_authorized_participants" ON public.messages
  FOR INSERT WITH CHECK (
    sender_id = auth.uid()
    AND sender_id <> receiver_id
    AND EXISTS (
      SELECT 1 FROM public.items i
      WHERE i.id = messages.item_id
        AND (i.user_id = auth.uid() OR i.user_id = messages.receiver_id)
    )
  );

DROP POLICY IF EXISTS "messages_update_read_by_receiver" ON public.messages;
CREATE POLICY "messages_update_read_by_receiver" ON public.messages
  FOR UPDATE
  USING (receiver_id = auth.uid())
  WITH CHECK (receiver_id = auth.uid());

-- NOTIFICATIONS: User-scoped only
DROP POLICY IF EXISTS "notifications_select_own" ON public.notifications;
CREATE POLICY "notifications_select_own" ON public.notifications
  FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
CREATE POLICY "notifications_update_own" ON public.notifications
  FOR UPDATE USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_delete_own" ON public.notifications;
CREATE POLICY "notifications_delete_own" ON public.notifications
  FOR DELETE USING (user_id = auth.uid());

-- MATCHES: Visible to involved item owners or admin
DROP POLICY IF EXISTS "matches_select_involved" ON public.matches;
CREATE POLICY "matches_select_involved" ON public.matches
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.items i WHERE i.id = matches.lost_item_id AND i.user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.items i WHERE i.id = matches.found_item_id AND i.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "matches_update_involved" ON public.matches;
CREATE POLICY "matches_update_involved" ON public.matches
  FOR UPDATE
  USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.items i WHERE i.id = matches.lost_item_id AND i.user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.items i WHERE i.id = matches.found_item_id AND i.user_id = auth.uid())
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.items i WHERE i.id = matches.lost_item_id AND i.user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.items i WHERE i.id = matches.found_item_id AND i.user_id = auth.uid())
  );

-- ----------------------------------------------------------------------------
-- 6. SUPABASE STORAGE BUCKET & POLICIES
-- ----------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'item-photos',
  'item-photos',
  TRUE,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "item_photos_public_read" ON storage.objects;
CREATE POLICY "item_photos_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'item-photos');

DROP POLICY IF EXISTS "item_photos_user_upload" ON storage.objects;
CREATE POLICY "item_photos_user_upload" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'item-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "item_photos_user_delete" ON storage.objects;
CREATE POLICY "item_photos_user_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'item-photos'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
  );
