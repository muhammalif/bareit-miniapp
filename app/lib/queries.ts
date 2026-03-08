import { supabase } from "@/app/lib/supabase";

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
 * Take one random challenge based on user selected filters
 */
export async function fetchRandomChallenge(
    mode: ChallengeMode,
    difficulty: ChallengeDifficulty,
    category: ChallengeCategory
): Promise<Challenge | null> {

    const { data, error } = await supabase
        .from('content_library')
        .select('id, type, category, mode, difficulty, content, requirement')
        .or(`mode.eq.${mode},mode.eq.BOTH`)
        .eq('difficulty', difficulty)
        .eq('category', category)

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