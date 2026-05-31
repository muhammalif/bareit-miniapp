import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from "vitest";

// ── Mock dependencies ────────────────────────────────────────────────

// Create controllable mock functions
const mockVerifyToken = vi.fn();
const mockGetUser = vi.fn();

vi.mock("next/server", () => ({
    NextResponse: {
        json: vi.fn((body: unknown, init?: { status?: number }) => ({
            status: init?.status || 200,
            body,
            json: async () => body,
            ok: (init?.status || 200) < 400,
        })),
    },
    NextRequest: vi.fn(),
}));

vi.mock("@privy-io/node", () => ({
    PrivyClient: vi.fn().mockImplementation(function () {
        return {
            utils: () => ({
                auth: () => ({
                    verifyAccessToken: mockVerifyToken,
                }),
            }),
            users: () => ({
                _get: mockGetUser,
            }),
        };
    }),
}));

import { GET } from "@/app/api/auth/route";
import { NextResponse } from "next/server";

describe("GET /api/auth", () => {
    const mockToken = "valid-mock-token";
    const mockWalletAddress = "0x1234567890abcdef1234567890abcdef12345678";

    beforeAll(() => {
        process.env.NEXT_PUBLIC_PRIVY_APP_ID = "test-app-id";
        process.env.PRIVY_APP_SECRET = "test-app-secret";
        process.env.PRIVY_VERIFICATION_KEY = "test-verification-key";
    });

    afterAll(() => {
        delete process.env.NEXT_PUBLIC_PRIVY_APP_ID;
        delete process.env.PRIVY_APP_SECRET;
        delete process.env.PRIVY_VERIFICATION_KEY;
    });

    beforeEach(() => {
        vi.clearAllMocks();

        // Default: valid token + wallet
        mockVerifyToken.mockResolvedValue({
            user_id: "mock-user-123",
            issued_at: 1000000,
            expiration: 2000000,
        });
        mockGetUser.mockResolvedValue({
            linked_accounts: [
                { type: "wallet", address: mockWalletAddress },
            ],
        });
    });

    const createRequest = (token: string | null): Request => ({
        headers: new Map(
            token ? [["authorization", `Bearer ${token}`]] : []
        ),
        json: () => Promise.resolve({}),
    }) as unknown as Request;

    it("returns 401 when no Authorization header", async () => {
        await GET(createRequest(null) as any);

        expect(NextResponse.json).toHaveBeenCalledWith(
            { success: false, message: "Not authenticated" },
            { status: 401 }
        );
    });

    it("returns 401 when token is invalid", async () => {
        mockVerifyToken.mockRejectedValue(new Error("token invalid"));

        await GET(createRequest(mockToken) as any);

        expect(NextResponse.json).toHaveBeenCalledWith(
            { success: false, message: "Invalid token" },
            { status: 401 }
        );
    });

    it("returns 401 when user has no linked wallet", async () => {
        mockGetUser.mockResolvedValue({
            linked_accounts: [{ type: "email", address: "test@test.com" }],
        });

        await GET(createRequest(mockToken) as any);

        expect(NextResponse.json).toHaveBeenCalledWith(
            { success: false, message: "No linked wallet found" },
            { status: 401 }
        );
    });

    it("returns 200 with wallet address on success", async () => {
        await GET(createRequest(mockToken) as any);

        const callArgs = vi.mocked(NextResponse.json).mock.calls[0];
        expect(callArgs[0]).toEqual(
            expect.objectContaining({
                success: true,
                user: expect.objectContaining({
                    address: mockWalletAddress.toLowerCase(),
                }),
            })
        );
        // No explicit status parameter passed (defaults to 200)
        expect(callArgs).toHaveLength(1);
    });
});
