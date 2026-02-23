import { supabase } from "./supabase";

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