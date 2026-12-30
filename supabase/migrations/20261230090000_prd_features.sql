-- Reflex PRD: moods, journaling, analyses, adaptive memory, action plans, coach, privacy.

-- ---------------------------------------------------------------- profiles
ALTER TABLE public.profiles
  ADD COLUMN ai_consent BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN ai_consent_at TIMESTAMPTZ,
  ADD COLUMN memory_enabled BOOLEAN NOT NULL DEFAULT true;

-- ---------------------------------------------------------------- check-ins
-- The note is optional (entry_text = ''), and rows are saved before AI runs.
ALTER TABLE public.checkins
  ALTER COLUMN entry_text SET DEFAULT '',
  ADD COLUMN mood TEXT CHECK (mood IN ('happy','calm','motivated','tired','sad','anxious','stressed','angry')),
  ADD COLUMN motivation_level INT CHECK (motivation_level BETWEEN 1 AND 10),
  ADD COLUMN analysis_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (analysis_status IN ('pending','complete','failed','skipped')),
  ADD COLUMN ai_model TEXT;
UPDATE public.checkins SET analysis_status = CASE WHEN is_crisis THEN 'skipped' ELSE 'complete' END;

-- Journal text is private to its author. Admin review goes through server
-- functions using the service role, limited to safety-flagged check-ins, so
-- these blanket policies are not needed. They also call has_role(), which
-- signed-in users may not execute, making every read of these tables fail.
DROP POLICY IF EXISTS "admins read all checkins" ON public.checkins;
DROP POLICY IF EXISTS "admins update review fields" ON public.checkins;
DROP POLICY IF EXISTS "admins read all roles" ON public.user_roles;
DROP POLICY IF EXISTS "admins read own notifications" ON public.admin_notifications;
DROP POLICY IF EXISTS "admins update own notifications" ON public.admin_notifications;
-- Rows are only ever created for admins, by the service role.
CREATE POLICY "own notifications select" ON public.admin_notifications
  FOR SELECT TO authenticated USING (auth.uid() = admin_user_id);
CREATE POLICY "own notifications update" ON public.admin_notifications
  FOR UPDATE TO authenticated USING (auth.uid() = admin_user_id) WITH CHECK (auth.uid() = admin_user_id);

-- ---------------------------------------------------------------- journal
CREATE TABLE public.journal_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 10000),
  prompt TEXT,
  is_crisis BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (id, user_id)
);
CREATE INDEX journal_entries_user_created_idx ON public.journal_entries (user_id, created_at DESC);

-- One analysis per entry. The composite key stops a user attaching an analysis
-- to someone else's entry.
CREATE TABLE public.analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_id UUID NOT NULL UNIQUE,
  user_id UUID NOT NULL,
  emotions TEXT[] NOT NULL DEFAULT '{}',
  triggers TEXT[] NOT NULL DEFAULT '{}',
  summary TEXT NOT NULL,
  suggestion TEXT NOT NULL,
  model TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (entry_id, user_id) REFERENCES public.journal_entries (id, user_id) ON DELETE CASCADE
);
CREATE INDEX analyses_user_created_idx ON public.analyses (user_id, created_at DESC);

-- ---------------------------------------------------------------- memory
CREATE TABLE public.memory_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  context TEXT NOT NULL CHECK (char_length(context) BETWEEN 1 AND 300),
  source TEXT NOT NULL DEFAULT 'user' CHECK (source IN ('user','checkin','journal')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX memory_items_user_idx ON public.memory_items (user_id, updated_at DESC);

-- ---------------------------------------------------------------- action plans
CREATE TABLE public.action_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  goal TEXT NOT NULL CHECK (char_length(goal) BETWEEN 1 AND 200),
  rationale TEXT,
  source TEXT NOT NULL DEFAULT 'ai' CHECK (source IN ('ai','starter')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (id, user_id)
);
CREATE INDEX action_plans_user_idx ON public.action_plans (user_id, created_at DESC);

CREATE TABLE public.plan_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID NOT NULL,
  user_id UUID NOT NULL,
  position INT NOT NULL DEFAULT 0,
  title TEXT NOT NULL,
  description TEXT,
  duration_minutes INT,
  completed BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMPTZ,
  FOREIGN KEY (plan_id, user_id) REFERENCES public.action_plans (id, user_id) ON DELETE CASCADE
);
CREATE INDEX plan_activities_plan_idx ON public.plan_activities (plan_id, position);

-- ---------------------------------------------------------------- coach
CREATE TABLE public.coach_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user','assistant')),
  content TEXT NOT NULL,
  is_crisis BOOLEAN NOT NULL DEFAULT false,
  helpful BOOLEAN,
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX coach_messages_user_idx ON public.coach_messages (user_id, created_at DESC);

-- ---------------------------------------------------------------- access control
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['journal_entries','analyses','memory_items','action_plans','plan_activities','coach_messages']
  LOOP
    EXECUTE format('REVOKE ALL ON public.%I FROM anon', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format(
      'CREATE POLICY "own rows" ON public.%I FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id)', t);
  END LOOP;
END $$;

-- ---------------------------------------------------------------- AI usage limit
-- No policies: only consume_ai_quota() touches it, so users can't reset it.
CREATE TABLE public.ai_usage (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  day DATE NOT NULL,
  calls INT NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ai_usage FROM anon, authenticated;

CREATE FUNCTION public.consume_ai_quota()
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE used INT;
BEGIN
  IF auth.uid() IS NULL THEN RETURN false; END IF;
  INSERT INTO public.ai_usage AS u (user_id, day, calls)
  VALUES (auth.uid(), (now() AT TIME ZONE 'utc')::date, 1)
  ON CONFLICT (user_id, day) DO UPDATE SET calls = u.calls + 1
  RETURNING calls INTO used;
  RETURN used <= 60;
END $$;
REVOKE EXECUTE ON FUNCTION public.consume_ai_quota() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consume_ai_quota() TO authenticated;

-- ---------------------------------------------------------------- account deletion
-- Removes the caller's auth user; every table above cascades from it.
CREATE FUNCTION public.delete_own_account()
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  DELETE FROM auth.users WHERE id = auth.uid();
END $$;
REVOKE EXECUTE ON FUNCTION public.delete_own_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_own_account() TO authenticated;
