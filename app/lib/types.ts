export interface AuthResponse {
    success: boolean;
    user?: {
        fid: number;
        issuedAt?: number;
        expiresAt?: number;
    };
    message?: string;
}

export type TabId = 'play' | 'profile' | 'history';

export interface LeaderboardEntry {
    rank: number;
    fid: number;
    username: string;
    display_name?: string;
    total_xp: number;
    pfp_url?: string;
}

export interface UserProfile {
    fid: number;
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
    challenger_fid: number | null;
    challenger_username: string | null;
    challenger_answer: string | null;
    target_fid: number | null;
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
