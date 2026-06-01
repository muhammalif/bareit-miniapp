import { supabase } from "@/app/lib/supabase";
import { ChallengeSession, RateLimitError } from "@/app/lib/types";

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


// Ensure user profile exists via wallet_address upsert
export async function ensureProfileExists(
    walletAddress: string,
    username: string,
    displayName?: string,
    pfpUrl?: string
): Promise<boolean> {
    const normalizedWallet = walletAddress.toLowerCase();

    // RPC bypasses RLS for first-time users
    const { error } = await supabase().rpc('ensure_user_profile', {
        p_wallet_address: normalizedWallet,
        p_username: username,
        p_display_name: displayName || null,
        p_pfp_url: pfpUrl || null,
    });

    if (!error) return true;

    console.error("ensure_user_profile RPC failed:", error.message, error.code);

    // Fallback: direct upsert
    const { error: upsertError } = await supabase()
        .from('profiles')
        .upsert({
            wallet_address: normalizedWallet,
            username,
            display_name: displayName || null,
            pfp_url: pfpUrl || null,
        }, {
            onConflict: 'wallet_address',
            ignoreDuplicates: false,
        });

    if (!upsertError) return true;

    console.error("Profile upsert fallback failed:", upsertError.message);
    return false;
}


// Fetch random challenge matching mode, difficulty, category
export async function fetchRandomChallenge(
    mode: ChallengeMode,
    difficulty: ChallengeDifficulty,
    category: ChallengeCategory,
    challengeType?: ChallengeType
): Promise<Challenge | null> {
    let query = supabase()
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

    // Pick random entry from results
    const randomIndex = Math.floor(Math.random() * data.length)
    return data[randomIndex] as Challenge
}

export async function fetchChallengeContentById(contentId: number): Promise<Challenge | null> {
    const { data, error } = await supabase()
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

// Fetch user profile by wallet_address
export async function fetchUserProfile(
    walletAddress: string
): Promise<{ total_xp: number; streak_count: number; display_name?: string; username?: string; pfp_url?: string } | null> {
    const { data, error } = await supabase()
        .from('profiles')
        .select('total_xp, streak_count, display_name, username, pfp_url')
        .eq('wallet_address', walletAddress.toLowerCase())
        .maybeSingle()  // returns null instead of error if no row

    if (error) {
        console.warn('User profile query failed:', error.message)
        return { total_xp: 0, streak_count: 0 }
    }

    if (!data) {
        // No profile yet — return defaults
        return { total_xp: 0, streak_count: 0 }
    }

    return data as { total_xp: number; streak_count: number; display_name?: string; username?: string; pfp_url?: string }
}

// Fetch global leaderboard sorted by total_xp
export async function fetchLeaderboard(limit = 20): Promise<{
    wallet_address: string | null;
    username: string;
    display_name?: string;
    total_xp: number;
    pfp_url?: string;
}[]> {
    const { data, error } = await supabase()
        .from('profiles')
        .select('wallet_address, username, display_name, total_xp, pfp_url')
        .order('total_xp', { ascending: false })
        .limit(limit)

    if (error) {
        console.warn('Leaderboard query failed, returning empty')
        return []
    }

    return (data || []) as {
        wallet_address: string | null;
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
    targetUsername?: string
    targetAnswer: string
    proofTxHash?: string
}

interface CreateSoloSessionInput {
    contentId: number
    category: ChallengeCategory
    difficulty: ChallengeDifficulty
    wallet: string                  // Phase 4: primary identity
    username?: string
    answer?: string
    xpChallenger: number
    proofTxHash?: string
}

export async function createSoloSession(
    input: CreateSoloSessionInput,
    accessToken: string
): Promise<ChallengeSession | null> {
    const res = await fetch('/api/challenges/create', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
            type: 'solo',
            contentId: input.contentId,
            category: input.category,
            difficulty: input.difficulty,
            answer: input.answer,
            xpChallenger: input.xpChallenger,
            proofTxHash: input.proofTxHash,
            username: input.username,
        }),
    });

    if (!res.ok) {
        if (res.status === 429) throw new RateLimitError('Rate limit exceeded. Max 10 challenges per hour.');
        console.warn('Failed to create solo session:', await res.text());
        return null;
    }

    const data = await res.json();
    return data.session as ChallengeSession;
}

export async function createTruthChallenge(
    input: CreateTruthChallengeInput,
    accessToken: string
): Promise<ChallengeSession | null> {
    const res = await fetch('/api/challenges/create', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
            type: 'truth_social',
            contentId: input.contentId,
            category: input.category,
            difficulty: input.difficulty,
            challengerUsername: input.challengerUsername,
            challengerAnswer: input.challengerAnswer,
            xpChallenger: input.xpChallenger,
            xpTarget: input.xpTarget,
            proofTxHash: input.proofTxHash,
        }),
    });

    if (!res.ok) {
        if (res.status === 429) throw new RateLimitError('Rate limit exceeded. Max 10 challenges per hour.');
        console.warn('Failed to create truth challenge:', await res.text());
        return null;
    }

    const data = await res.json();
    return data.session as ChallengeSession;
}

export async function createDareChainEntry(
    input: CreateDareChainEntryInput,
    accessToken: string
): Promise<ChallengeSession | null> {
    const res = await fetch('/api/challenges/create', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
            type: 'dare_chain',
            contentId: input.contentId,
            category: input.category,
            difficulty: input.difficulty,
            challengerUsername: input.challengerUsername,
            chainRootId: input.chainRootId,
            parentId: input.parentId,
            chainDepth: input.chainDepth,
            xpChallenger: input.xpChallenger,
            xpTarget: input.xpTarget,
            proofTxHash: input.proofTxHash,
        }),
    });

    if (!res.ok) {
        if (res.status === 429) throw new RateLimitError('Rate limit exceeded. Max 10 challenges per hour.');
        console.warn('Failed to create dare chain entry:', await res.text());
        return null;
    }

    const data = await res.json();
    return data.session as ChallengeSession;
}

export async function fetchChallenge(challengeId: string): Promise<ChallengeSession | null> {
    const { data, error } = await supabase()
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
    targetData: CompleteTruthChallengeInput,
    accessToken: string
): Promise<ChallengeSession | null> {
    const res = await fetch('/api/challenges/complete', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
            challengeId: id,
            targetUsername: targetData.targetUsername,
            targetAnswer: targetData.targetAnswer,
            proofTxHash: targetData.proofTxHash,
        }),
    });

    if (!res.ok) {
        if (res.status === 429) throw new RateLimitError('Rate limit exceeded. Max 10 challenges per hour.');
        console.warn('Failed to complete truth challenge:', await res.text());
        return null;
    }

    const data = await res.json();
    return data.session as ChallengeSession;
}

export async function fetchChainByRoot(rootId: string): Promise<ChallengeSession[]> {
    const { data, error } = await supabase()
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

// Fetch challenge history for a user by wallet_address
export async function fetchUserChallengeHistory(
    walletAddress: string,
    limit = 50
): Promise<ChallengeHistoryEntry[]> {
    const addr = walletAddress.toLowerCase();

    const { data, error } = await supabase()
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
