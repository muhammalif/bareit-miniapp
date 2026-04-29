import { supabase } from "@/app/lib/supabase";
import { ChallengeSession } from "@/app/lib/types";

// Type Definitions
export type ChallengeType = 'TRUTH' | 'DARE'
export type ChallengeCategory = 'DEGEN' | 'BUILDER' | 'SOCIAL' | 'CHAOS'
export type ChallengeMode = 'SOLO' | 'SOCIAL' | 'BOTH'
export type ChallengeDifficulty = 'EASY' | 'MEDIUM' | 'HARD'

// Main Interface
export interface Challenge {
    id: number
    type: ChallengeType
    category: ChallengeCategory
    mode: ChallengeMode
    difficulty: ChallengeDifficulty
    content: string
    requirement: string
}

/**
 * Helper to retry a promise-based function up to `maxRetries` times.
 */
export async function withRetry<T>(fn: () => Promise<T>, maxRetries = 3, delayMs = 1000): Promise<T> {
    let attempt = 0;
    while (attempt < maxRetries) {
        try {
            return await fn();
        } catch (error) {
            attempt++;
            console.warn(`Attempt ${attempt} failed. Retrying in ${delayMs}ms...`, error);
            if (attempt >= maxRetries) throw error;
            await new Promise(res => setTimeout(res, delayMs));
            // Exponential backoff
            delayMs *= 1.5;
        }
    }
    throw new Error("Max retries exceeded");
}


/**
 * Ensure user profile exists by wallet_address (primary identity post-migration).
 *
 * Phase 4 Migration:
 * - Primary key is now `wallet_address` (not `fid`)
 * - `fid` kept as nullable backward-compat column
 * - Uses upsert on `wallet_address` conflict
 */
export async function ensureProfileExists(
    walletAddress: string,
    username: string,
    displayName?: string,
    pfpUrl?: string
): Promise<boolean> {
    const normalizedWallet = walletAddress.toLowerCase();
    const profilePayload = {
        wallet_address: normalizedWallet,
        username,
        display_name: displayName || null,
        pfp_url: pfpUrl || null,
    };

    // Preferred path: DB RPC with SECURITY DEFINER (bypasses RLS for first-time users).
    // Keep both arg styles for compatibility with existing DB function versions.
    const rpcPayloads: Record<string, unknown>[] = [
        {
            p_wallet_address: normalizedWallet,
            p_username: username,
            p_display_name: displayName || null,
            p_pfp_url: pfpUrl || null,
        },
        profilePayload,
    ];

    for (const rpcArgs of rpcPayloads) {
        const { error } = await supabase.rpc('ensure_user_profile', rpcArgs);
        if (!error) return true;
    }

    // Fallback path for environments without RPC:
    // 1) normal upsert (requires unique constraint/index on profiles.wallet_address)
    const { error: upsertError } = await supabase
        .from('profiles')
        .upsert(profilePayload, {
            onConflict: 'wallet_address',
            ignoreDuplicates: false,
        });

    if (!upsertError) return true;

    // 2) final fallback for schema missing ON CONFLICT arbiter
    if (upsertError.code === '42P10') {
        const { data: existing, error: existingError } = await supabase
            .from('profiles')
            .select('wallet_address')
            .eq('wallet_address', normalizedWallet)
            .maybeSingle();

        if (existingError) {
            console.error("Failed to ensure profile exists:", existingError);
            return false;
        }

        if (existing) {
            const { error: updateError } = await supabase
                .from('profiles')
                .update({
                    username,
                    display_name: displayName || null,
                    pfp_url: pfpUrl || null,
                })
                .eq('wallet_address', normalizedWallet);

            if (updateError) {
                console.error("Failed to ensure profile exists:", updateError);
                return false;
            }
            return true;
        }

        const { error: insertError } = await supabase
            .from('profiles')
            .insert(profilePayload);

        if (insertError) {
            console.error("Failed to ensure profile exists:", insertError);
            return false;
        }

        return true;
    }

    console.error("Failed to ensure profile exists:", upsertError);
    return false;
}


/**
 * Take one random challenge based on user selected filters
 */
export async function fetchRandomChallenge(
    mode: ChallengeMode,
    difficulty: ChallengeDifficulty,
    category: ChallengeCategory,
    challengeType?: ChallengeType
): Promise<Challenge | null> {
    let query = supabase
        .from('content_library')
        .select('id, type, category, mode, difficulty, content, requirement')
        .or(`mode.eq.${mode},mode.eq.BOTH`)
        .eq('difficulty', difficulty)
        .eq('category', category)

    if (challengeType) {
        query = query.eq('type', challengeType)
    }

    const { data, error } = await query

    if (error) {
        console.error('Error fetching data from Supabase')
        return null
    }

    if (!data || data.length === 0) {
        console.warn('No challenges were found for this criterion.')
        return null
    }

    // Randomizes one result from the found list
    const randomIndex = Math.floor(Math.random() * data.length)
    return data[randomIndex] as Challenge
}

export async function fetchChallengeContentById(contentId: number): Promise<Challenge | null> {
    const { data, error } = await supabase
        .from('content_library')
        .select('id, type, category, mode, difficulty, content, requirement')
        .eq('id', contentId)
        .single()

    if (error || !data) {
        console.warn('Failed to load challenge content by id')
        return null
    }

    return data as Challenge
}

/**
 * Fetch user profile by wallet_address from profiles table.
 *
 * Phase 4 Migration: Replaced `fetchUserProfile(fid)` with address-based lookup.
 */
export async function fetchUserProfile(
    walletAddress: string
): Promise<{ total_xp: number; streak_count: number; display_name?: string; username?: string; pfp_url?: string } | null> {
    const { data, error } = await supabase
        .from('profiles')
        .select('total_xp, streak_count, display_name, username, pfp_url')
        .eq('wallet_address', walletAddress.toLowerCase())
        .maybeSingle()  // returns null instead of error if no row

    if (error) {
        console.warn('User profile query failed:', error.message)
        return { total_xp: 0, streak_count: 0 }
    }

    if (!data) {
        // No profile yet — return defaults (will be created on next ensureProfileExists)
        return { total_xp: 0, streak_count: 0 }
    }

    return data as { total_xp: number; streak_count: number; display_name?: string; username?: string; pfp_url?: string }
}

/**
 * Fetch global leaderboard — top players sorted by total_xp
 *
 * Phase 4 Migration: Returns wallet_address as primary identity.
 * fid kept for backward compat with existing rows.
 */
export async function fetchLeaderboard(limit = 20): Promise<{
    wallet_address: string | null;
    fid: number | null;
    username: string;
    display_name?: string;
    total_xp: number;
    pfp_url?: string;
}[]> {
    const { data, error } = await supabase
        .from('profiles')
        .select('wallet_address, fid, username, display_name, total_xp, pfp_url')
        .order('total_xp', { ascending: false })
        .limit(limit)

    if (error) {
        console.warn('Leaderboard query failed, returning empty')
        return []
    }

    return (data || []) as {
        wallet_address: string | null;
        fid: number | null;
        username: string;
        display_name?: string;
        total_xp: number;
        pfp_url?: string;
    }[]
}

interface CreateTruthChallengeInput {
    contentId: number
    category: ChallengeCategory
    difficulty: ChallengeDifficulty
    challengerWallet: string       // Phase 4: primary identity
    challengerFid?: number          // Phase 4: deprecated, kept for backward compat
    challengerUsername?: string
    challengerAnswer: string
    xpChallenger: number
    xpTarget: number
    proofTxHash?: string
}

interface CreateDareChainEntryInput {
    contentId: number
    category: ChallengeCategory
    difficulty: ChallengeDifficulty
    challengerWallet: string        // Phase 4: primary identity
    challengerFid?: number           // Phase 4: deprecated
    challengerUsername?: string
    chainRootId?: string
    parentId?: string
    chainDepth?: number
    xpChallenger: number
    xpTarget: number
    proofTxHash?: string
}

interface CompleteTruthChallengeInput {
    targetWallet: string            // Phase 4: primary identity
    targetFid?: number              // Phase 4: deprecated
    targetUsername?: string
    targetAnswer: string
    proofTxHash?: string
}

interface CreateSoloSessionInput {
    contentId: number
    category: ChallengeCategory
    difficulty: ChallengeDifficulty
    wallet: string                  // Phase 4: primary identity
    fid?: number                    // Phase 4: deprecated, kept for backward compat
    username?: string
    answer?: string
    xpChallenger: number
    proofTxHash?: string
}

export async function createSoloSession(input: CreateSoloSessionInput): Promise<ChallengeSession | null> {
    const { data, error } = await supabase
        .from('challenges')
        .insert({
            mode: 'SOLO',
            session_type: 'solo_play',
            content_id: input.contentId,
            category: input.category,
            difficulty: input.difficulty,
            challenger_fid: input.fid || null,          // backward compat, nullable
            challenger_wallet: input.wallet.toLowerCase(),
            challenger_username: input.username || null,
            challenger_answer: input.answer || null,
            status: 'COMPLETED',
            completed_at: new Date().toISOString(),
            xp_challenger: input.xpChallenger,
            xp_target: 0,
            proof_tx_hash: input.proofTxHash || null,
        })
        .select('*')
        .single()

    if (error || !data) {
        console.warn('Failed to create solo session', error?.message)
        return null
    }

    return data as ChallengeSession
}

export async function createTruthChallenge(input: CreateTruthChallengeInput): Promise<ChallengeSession | null> {
    const { data, error } = await supabase
        .from('challenges')
        .insert({
            mode: 'SOCIAL',
            session_type: 'truth_showdown',
            content_id: input.contentId,
            category: input.category,
            difficulty: input.difficulty,
            challenger_fid: input.challengerFid || null,
            challenger_wallet: input.challengerWallet.toLowerCase(),
            challenger_username: input.challengerUsername || null,
            challenger_answer: input.challengerAnswer,
            status: 'PENDING',
            proof_tx_hash: input.proofTxHash || null,
            xp_challenger: input.xpChallenger,
            xp_target: input.xpTarget,
        })
        .select('*')
        .single()

    if (error || !data) {
        console.warn('Failed to create truth challenge', error?.message)
        return null
    }

    return data as ChallengeSession
}

export async function createDareChainEntry(input: CreateDareChainEntryInput): Promise<ChallengeSession | null> {
    const { data, error } = await supabase
        .from('challenges')
        .insert({
            mode: 'SOCIAL',
            session_type: 'dare_chain',
            content_id: input.contentId,
            category: input.category,
            difficulty: input.difficulty,
            challenger_fid: input.challengerFid || null,
            challenger_wallet: input.challengerWallet.toLowerCase(),
            challenger_username: input.challengerUsername || null,
            chain_root_id: input.chainRootId || null,
            parent_id: input.parentId || null,
            chain_depth: input.chainDepth || 1,
            status: 'COMPLETED',
            completed_at: new Date().toISOString(),
            xp_challenger: input.xpChallenger,
            xp_target: input.xpTarget,
            proof_tx_hash: input.proofTxHash || null,
        })
        .select('*')
        .single()

    if (error || !data) {
        console.warn('Failed to create dare chain entry', error?.message)
        return null
    }

    if (!input.chainRootId && data.id) {
        const { data: updated, error: updateError } = await supabase
            .from('challenges')
            .update({ chain_root_id: data.id })
            .eq('id', data.id)
            .select('*')
            .single()

        if (!updateError && updated) {
            return updated as ChallengeSession
        }
    }

    return data as ChallengeSession
}

export async function fetchChallenge(challengeId: string): Promise<ChallengeSession | null> {
    const { data, error } = await supabase
        .from('challenges')
        .select('*')
        .eq('id', challengeId)
        .single()

    if (error || !data) {
        console.warn('Failed to fetch challenge session', error?.message)
        return null
    }

    return data as ChallengeSession
}

export async function completeTruthChallenge(
    id: string,
    targetData: CompleteTruthChallengeInput
): Promise<ChallengeSession | null> {
    const { data, error } = await supabase
        .from('challenges')
        .update({
            target_fid: targetData.targetFid || null,
            target_wallet: targetData.targetWallet.toLowerCase(),
            target_username: targetData.targetUsername || null,
            target_answer: targetData.targetAnswer,
            status: 'COMPLETED',
            completed_at: new Date().toISOString(),
            proof_tx_hash: targetData.proofTxHash || null,
        })
        .eq('id', id)
        .select('*')
        .single()

    if (error || !data) {
        console.warn('Failed to complete truth challenge', error?.message)
        return null
    }

    return data as ChallengeSession
}

export async function fetchChainByRoot(rootId: string): Promise<ChallengeSession[]> {
    const { data, error } = await supabase
        .from('challenges')
        .select('*')
        .eq('chain_root_id', rootId)
        .order('chain_depth', { ascending: true })

    if (error || !data) {
        console.warn('Failed to fetch chain by root', error?.message)
        return []
    }

    return data as ChallengeSession[]
}

export type ChallengeHistoryEntry = ChallengeSession & {
    content_library: {
        type: string;
        category: string;
        difficulty: string;
        content: string;
        requirement: string;
    } | null;
};

/**
 * Fetch challenge history for a specific user by wallet address.
 *
 * Phase 4 Migration: Replaced fid-based lookup with wallet_address.
 * Falls back to fid for legacy rows that haven't been migrated.
 */
export async function fetchUserChallengeHistory(
    walletAddress: string,
    limit = 50
): Promise<ChallengeHistoryEntry[]> {
    const addr = walletAddress.toLowerCase();

    const { data, error } = await supabase
        .from('challenges')
        .select(`
            *,
            content_library (
                type,
                category,
                difficulty,
                content,
                requirement
            )
        `)
        .or(`challenger_wallet.eq.${addr},target_wallet.eq.${addr}`)
        .order('created_at', { ascending: false })
        .limit(limit);

    if (error) {
        console.warn('Failed to fetch user challenge history:', error.message);
        return [];
    }

    return (data || []) as ChallengeHistoryEntry[];
}
