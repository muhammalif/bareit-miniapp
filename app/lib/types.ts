export interface AuthResponse {
    success: boolean;
    user?: {
        address: string;      // wallet address (primary identity post-migration)
        fid?: number;         // deprecated: kept for backward compat during Phase 4 migration
        issuedAt?: number;
        expiresAt?: number;
    };
    message?: string;
}

export type TabId = 'play' | 'profile' | 'history';

export interface LeaderboardEntry {
    rank: number;
    wallet_address: string | null;  // Phase 4: primary identity
    fid: number | null;             // deprecated: kept for backward compat
    username: string;
    display_name?: string;
    total_xp: number;
    pfp_url?: string;
}

export interface UserProfile {
    wallet_address: string;         // Phase 4: primary identity
    fid?: number;                   // deprecated: kept for backward compat
    username: string;
    display_name?: string;
    pfp_url?: string;
    total_xp: number;
    streak_count: number;
    rank?: number;
}

export type SessionType = 'truth_showdown' | 'dare_chain';

export interface ChallengeSession {
    id: string;
    mode: 'SOLO' | 'SOCIAL';
    session_type: SessionType | null;
    content_id: number | null;
    category: 'DEGEN' | 'BUILDER' | 'SOCIAL' | 'CHAOS';
    difficulty: 'EASY' | 'MEDIUM' | 'HARD';
    // Identity: both wallet (new) and fid (legacy) present for backward compat
    challenger_wallet: string | null;   // Phase 4: primary
    challenger_fid: number | null;       // deprecated
    challenger_username: string | null;
    challenger_answer: string | null;
    target_wallet: string | null;        // Phase 4: primary
    target_fid: number | null;           // deprecated
    target_username: string | null;
    target_answer: string | null;
    chain_root_id: string | null;
    parent_id: string | null;
    chain_depth: number;
    status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'DECLINED' | 'EXPIRED';
    proof_tx_hash: string | null;
    xp_challenger: number;
    xp_target: number;
    created_at: string;
    completed_at: string | null;
    expired_at: string;
}
