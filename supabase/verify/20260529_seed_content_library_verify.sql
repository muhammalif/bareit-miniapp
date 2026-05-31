-- ============================================================================
-- Verify: 20260529_seed_content_library
-- Purpose: Check seed data is complete and balanced
--
-- Expected:
--   Total: 80 rows
--   TRUTH: 40, DARE: 40
--   Each category: 20
--   Each difficulty: ~27
--   Each mode: varies
--   Requirements: none, cast, swap, transfer, mint, follow
-- ============================================================================

-- 1) Count total seeded rows
SELECT COUNT(*) AS total_content FROM public.content_library;

-- 2) Break down by type
SELECT type, COUNT(*) FROM public.content_library GROUP BY type ORDER BY type;

-- 3) Break down by category
SELECT category, COUNT(*) FROM public.content_library GROUP BY category ORDER BY category;

-- 4) Break down by difficulty
SELECT difficulty, COUNT(*) FROM public.content_library GROUP BY difficulty ORDER BY difficulty;

-- 5) Break down by mode
SELECT mode, COUNT(*) FROM public.content_library GROUP BY mode ORDER BY mode;

-- 6) Check all requirement types are covered
SELECT DISTINCT requirement FROM public.content_library ORDER BY requirement;
