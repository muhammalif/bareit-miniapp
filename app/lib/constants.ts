import { ChallengeCategory, ChallengeDifficulty } from "@/app/lib/queries";

export const CATEGORY_MAP: Record<ChallengeCategory, { emoji: string; label: string; tagline: string; activeClass: string; animation: string }> = {
    DEGEN: { emoji: '🎰', label: 'Degen', tagline: 'Ape in, no regrets', activeClass: 'active-degen', animation: 'bounce' },
    BUILDER: { emoji: '💻', label: 'Builder', tagline: 'Ship or get shipped', activeClass: 'active-builder', animation: 'rock' },
    SOCIAL: { emoji: '📢', label: 'Social', tagline: 'Main character energy', activeClass: 'active-social', animation: 'pop' },
    CHAOS: { emoji: '🌪️', label: 'Chaos', tagline: 'No rules, only vibes', activeClass: 'active-chaos', animation: 'spin' },
};

export const DIFFICULTY_MAP: Record<ChallengeDifficulty, { emoji: string; label: string; tagline: string; activeClass: string; animation: string }> = {
    EASY: { emoji: '😇', label: 'Chill', tagline: 'Warm-up round', activeClass: 'active-easy', animation: 'wave' },
    MEDIUM: { emoji: '🔥', label: 'Spicy', tagline: 'Things get real', activeClass: 'active-medium', animation: 'flicker' },
    HARD: { emoji: '💀', label: 'Unhinged', tagline: 'No turning back', activeClass: 'active-hard', animation: 'shake' },
};

export const MODE_MAP: Record<string, { emoji: string; label: string; tagline: string; animation: string }> = {
    SOLO: { emoji: '🪞', label: 'Self-Roast', tagline: 'Face your own chaos', animation: 'pulse' },
    SOCIAL: { emoji: '⚔️', label: 'Chaos Dealer', tagline: 'Drag your friends in', animation: 'swing' },
};

export const LOADING_MESSAGES = [
    "Summoning chaos...",
    "Shuffling the deck of doom...",
    "Loading embarrassment...",
    "Consulting the chaos gods...",
    "Preparing maximum cringe...",
];

export const TAB_CONFIG = [
    { id: 'play' as const, label: 'Play', emoji: '🎮' },
    { id: 'profile' as const, label: 'Profile', emoji: '🏆' },
];

// Deep link base — resolves from env with fallback chain
const getDeepLinkBase = () => {
  const url = process.env.NEXT_PUBLIC_URL;
  if (url) return url.replace(/\/+$/, '');
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL;
  }
  return 'https://bareit-app.vercel.app';
};
export const DEEP_LINK_BASE = getDeepLinkBase();
export const SESSION_EXPIRY_HOURS = 12;
export const XP_CHALLENGER = 50;
export const XP_TARGET = 100;

// Onchain — Smart Contract Addresses (Base)
export const BAREIT_CONTRACT_ADDRESS = '0xf88E53A85a89Cf9551aE37E594B8D75b6cf37464' as `0x${string}`;
export const BAREIT_COWARD_ADDRESS = '0x7Ed37F0E72609052cd40C7712e4fB98E8A708B47' as `0x${string}`;
export const BASESCAN_TX_URL = process.env.NEXT_PUBLIC_CHAIN_ENV === 'testnet'
    ? 'https://sepolia.basescan.org/tx/'
    : 'https://basescan.org/tx/';

// Builder Codes for ERC-8021 attribution on Base
export const BUILDER_CODES = process.env.NEXT_PUBLIC_BUILDER_CODES?.split(",") || [];
