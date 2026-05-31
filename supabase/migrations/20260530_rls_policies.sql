-- ============================================================================
-- Migration: rls_policies
-- Date: 2026-05-30
-- Purpose:
--   Enables Row Level Security on all application tables and creates the
--   necessary policies to let the app function with both the anonymous key
--   (client-side reads) and the service_role key (server-side writes).
--
-- Policy design:
--   - anon:   SELECT on all tables (reads for frontend display)
--             INSERT + UPDATE on profiles (self-registration, profile editing)
--   - service_role: ALL on all tables (admin writes from API routes)
--
-- Tables covered:
--   - profiles        → identity, XP, streak
--   - challenges      → game sessions
--   - content_library → truth/dare content
--
-- Idempotent:
--   Uses DROP POLICY IF EXISTS before each CREATE.
--   Safe to run multiple times.
-- ============================================================================

BEGIN;

-- ============================================================
-- PROFILES
-- ============================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_profiles" ON public.profiles;
CREATE POLICY "anon_select_profiles" ON public.profiles
    FOR SELECT TO anon
    USING (true);

DROP POLICY IF EXISTS "anon_insert_profiles" ON public.profiles;
CREATE POLICY "anon_insert_profiles" ON public.profiles
    FOR INSERT TO anon
    WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_profiles" ON public.profiles;
CREATE POLICY "anon_update_profiles" ON public.profiles
    FOR UPDATE TO anon
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "service_full_access_profiles" ON public.profiles;
CREATE POLICY "service_full_access_profiles" ON public.profiles
    FOR ALL TO service_role
    USING (true)
    WITH CHECK (true);

-- ============================================================
-- CHALLENGES
-- ============================================================
ALTER TABLE public.challenges ENABLE ROW LEVEL SECURITY;

-- Anon: SELECT only (read history, incoming challenge lookup)
DROP POLICY IF EXISTS "anon_select_challenges" ON public.challenges;
CREATE POLICY "anon_select_challenges" ON public.challenges
    FOR SELECT TO anon
    USING (true);

DROP POLICY IF EXISTS "service_full_access_challenges" ON public.challenges;
CREATE POLICY "service_full_access_challenges" ON public.challenges
    FOR ALL TO service_role
    USING (true)
    WITH CHECK (true);

-- ============================================================
-- CONTENT_LIBRARY
-- ============================================================
ALTER TABLE public.content_library ENABLE ROW LEVEL SECURITY;

-- Anon: SELECT only (read truth/dare content)
DROP POLICY IF EXISTS "anon_select_content_library" ON public.content_library;
CREATE POLICY "anon_select_content_library" ON public.content_library
    FOR SELECT TO anon
    USING (true);

DROP POLICY IF EXISTS "service_full_access_content_library" ON public.content_library;
CREATE POLICY "service_full_access_content_library" ON public.content_library
    FOR ALL TO service_role
    USING (true)
    WITH CHECK (true);

COMMIT;
