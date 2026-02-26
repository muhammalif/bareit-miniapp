import { ChallengeCategory, ChallengeDifficulty } from "./queries";

export const CATEGORY_MAP: Record<ChallengeCategory, { emoji: string; label: string; activeClass: string }> = {
    DEGEN: { emoji: '🎰', label: 'Degen', activeClass: 'active-degen' },
    BUILDER: { emoji: '💻', label: 'Builder', activeClass: 'active-builder' },
    SOCIAL: { emoji: '📢', label: 'Social', activeClass: 'active-social' },
    CHAOS: { emoji: '🌪️', label: 'Chaos', activeClass: 'active-chaos' },
};

export const DIFFICULTY_MAP: Record<ChallengeDifficulty, { emoji: string; label: string; activeClass: string }> = {
    EASY: { emoji: '😇', label: 'Chill', activeClass: 'active-easy' },
    MEDIUM: { emoji: '🔥', label: 'Spicy', activeClass: 'active-medium' },
    HARD: { emoji: '💀', label: 'Unhinged', activeClass: 'active-hard' },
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
    { id: 'chaos' as const, label: 'Chaos', emoji: '⚔️' },
];
