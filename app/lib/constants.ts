import { ChallengeCategory, ChallengeDifficulty } from "@/app/lib/queries";

export const CATEGORY_MAP: Record<ChallengeCategory, { emoji: string; label: string; activeClass: string; animation: string }> = {
    DEGEN: { emoji: '🎰', label: 'Degen', activeClass: 'active-degen', animation: 'bounce' },
    BUILDER: { emoji: '💻', label: 'Builder', activeClass: 'active-builder', animation: 'rock' },
    SOCIAL: { emoji: '📢', label: 'Social', activeClass: 'active-social', animation: 'pop' },
    CHAOS: { emoji: '🌪️', label: 'Chaos', activeClass: 'active-chaos', animation: 'spin' },
};

export const DIFFICULTY_MAP: Record<ChallengeDifficulty, { emoji: string; label: string; activeClass: string; animation: string }> = {
    EASY: { emoji: '😇', label: 'Chill', activeClass: 'active-easy', animation: 'wave' },
    MEDIUM: { emoji: '🔥', label: 'Spicy', activeClass: 'active-medium', animation: 'flicker' },
    HARD: { emoji: '💀', label: 'Unhinged', activeClass: 'active-hard', animation: 'shake' },
};

export const LOADING_MESSAGES = [
    "Summoning chaos... 🌀",
    "Shuffling the deck of doom... 🃏",
    "Loading embarrassment... 😬",
    "Consulting the chaos gods... 🔮",
    "Preparing maximum cringe... 😅",
];

export const TAB_CONFIG = [
    { id: 'play' as const, label: 'Play', emoji: '🎮' },
    { id: 'profile' as const, label: 'Profile', emoji: '🏆' },
];
