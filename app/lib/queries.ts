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
 * Ensure user profile exists before creating challenges
 */
export async function ensureProfileExists(
    fid: number,
    username: string,
    displayName?: string,
    pfpUrl?: string
) {
    const { error } = await supabase.rpc('ensure_user_profile', {
        p_fid: fid,
        p_username: username,
        p_display_name: displayName || null,
        p_pfp_url: pfpUrl || null
    });
    
    if (error) {
        console.error("Failed to ensure profile exists:", error);
    }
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
 * Fetch user profile by FID from profiles table
 */
export async function fetchUserProfile(fid: number): Promise<{ total_xp: number; streak_count: number; display_name?: string } | null> {
    const { data, error } = await supabase
        .from('profiles')
        .select('total_xp, streak_count, display_name')
        .eq('fid', fid)
        .single()

    if (error) {
        console.warn('User profile not found, returning defaults')
        return { total_xp: 0, streak_count: 0 }
    }

    return data as { total_xp: number; streak_count: number; display_name?: string }
}

/**
 * Fetch global leaderboard — top players sorted by total_xp
 */
export async function fetchLeaderboard(limit = 20): Promise<{ fid: number; username: string; display_name?: string; total_xp: number; pfp_url?: string }[]> {
    const { data, error } = await supabase
        .from('profiles')
        .select('fid, username, display_name, total_xp, pfp_url')
        .order('total_xp', { ascending: false })
        .limit(limit)

    if (error) {
        console.warn('Leaderboard query failed, returning empty')
        return []
    }

    return (data || []) as { fid: number; username: string; display_name?: string; total_xp: number; pfp_url?: string }[]
}

interface CreateTruthChallengeInput {
    contentId: number
    category: ChallengeCategory
    difficulty: ChallengeDifficulty
    challengerFid: number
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
    challengerFid: number
    challengerUsername?: string
    chainRootId?: string
    parentId?: string
    chainDepth?: number
    xpChallenger: number
    xpTarget: number
    proofTxHash?: string
}

interface CompleteTruthChallengeInput {
    targetFid: number
    targetUsername?: string
    targetAnswer: string
    proofTxHash?: string
}

interface CreateSoloSessionInput {
    contentId: number
    category: ChallengeCategory
    difficulty: ChallengeDifficulty
    fid: number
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
            challenger_fid: input.fid,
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
            challenger_fid: input.challengerFid,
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
            challenger_fid: input.challengerFid,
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
            target_fid: targetData.targetFid,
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
 * Fetch challenge history for a specific user (as challenger or target)
 */
export async function fetchUserChallengeHistory(fid: number, limit = 50): Promise<ChallengeHistoryEntry[]> {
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
        .or(`challenger_fid.eq.${fid},target_fid.eq.${fid}`)
        .order('created_at', { ascending: false })
        .limit(limit);

    if (error) {
        console.warn('Failed to fetch user challenge history:', error.message);
        return [];
    }

    return (data || []) as ChallengeHistoryEntry[];
}
