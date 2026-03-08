export interface AuthResponse {
    success: boolean;
    user?: {
        fid: number;
        issuedAt?: number;
        expiresAt?: number;
    };
    message?: string;
}

export type TabId = 'play' | 'profile';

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
