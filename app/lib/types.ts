export interface AuthResponse {
    success: boolean;
    user?: {
        fid: number;
        issuedAt?: number;
        expiresAt?: number;
    };
    message?: string;
}
