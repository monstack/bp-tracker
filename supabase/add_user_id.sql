-- Run this in Supabase SQL Editor to add user isolation + full RLS policies

-- 1. Add user_id column
ALTER TABLE public.bp_logs ADD COLUMN user_id UUID REFERENCES auth.users(id);

-- 2. Drop the old broad insert policy
DROP POLICY IF EXISTS "authenticated users can insert" ON public.bp_logs;

-- 3. Scoped policies — each user sees and manages only their own rows
CREATE POLICY "users insert own"
  ON public.bp_logs FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "users select own"
  ON public.bp_logs FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "users update own"
  ON public.bp_logs FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "users delete own"
  ON public.bp_logs FOR DELETE TO authenticated
  USING (auth.uid() = user_id);
