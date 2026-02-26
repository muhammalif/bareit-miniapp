export interface AuthResponse {
    success: boolean;
    user?: {
        fid: number;
        issuedAt?: number;
        expiresAt?: number;
    };
    message?: string;
}

export type TabId = 'play' | 'profile' | 'chaos';

export interface LeaderboardEntry {
    rank: number;
    fid: number;
    username: string;
    xp: number;
    avatar_url?: string;
}

export interface UserProfile {
    fid: number;
    username: string;
    avatar_url?: string;
    xp: number;
    games_played: number;
    rank?: number;
}
