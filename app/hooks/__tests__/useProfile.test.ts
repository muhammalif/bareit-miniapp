import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";

// Mock dependencies
vi.mock("wagmi", () => ({
    useAccount: vi.fn(() => ({
        address: "0x1234567890abcdef1234567890abcdef12345678" as `0x${string}`,
        isConnected: true,
    })),
    useSwitchAccount: vi.fn(() => ({
        switchAccount: vi.fn(),
        switchAccountAsync: vi.fn(),
    })),
    useConfig: vi.fn(() => ({})),
}));


vi.mock("@privy-io/wagmi", () => ({
    useSetActiveWallet: vi.fn(() => ({
        setActiveWallet: vi.fn(),
    })),
}));

vi.mock("@privy-io/react-auth", () => ({
    usePrivy: vi.fn(() => ({
        ready: true,
        authenticated: true,
        user: { id: "mock-id", linkedAccounts: [{ type: "wallet", address: "0x1234567890abcdef1234567890abcdef12345678" }] },
        getAccessToken: vi.fn().mockResolvedValue("mock-token"),
        login: vi.fn(),
        logout: vi.fn(),
    })),
    useWallets: vi.fn(() => ({
        wallets: [],
        ready: true,
    })),
}));

vi.mock("@/app/lib/queries", () => ({
    fetchUserProfile: vi.fn(),
    fetchLeaderboard: vi.fn(),
    fetchUserChallengeHistory: vi.fn().mockResolvedValue([]),
}));

// Mock global fetch to prevent /api/auth errors in useAuth
const mockFetch = vi.fn().mockResolvedValue({
    json: () => Promise.resolve({ success: false, message: "Not authenticated" }),
    ok: false,
});
vi.stubGlobal("fetch", mockFetch);

import { useProfile } from "@/app/hooks/useProfile";
import * as queries from "@/app/lib/queries";
import * as wagmi from "wagmi";
import * as privy from "@privy-io/react-auth";

const MOCK_ADDR = "0x1234567890abcdef1234567890abcdef12345678";
const MOCK_ADDR_2 = "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";

const mockProfile = {
    username: "testuser",
    display_name: "Test User",
    pfp_url: "https://example.com/pfp.png",
    total_xp: 500,
    streak_count: 3,
};

const mockLeaderboard = [
    { wallet_address: MOCK_ADDR, username: "testuser", display_name: "Test User", total_xp: 500, pfp_url: null },
    { wallet_address: MOCK_ADDR_2, username: "other", display_name: "Other User", total_xp: 200, pfp_url: null },
];

describe("useProfile", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe("when not authenticated", () => {
        beforeEach(() => {
            // Mock wagmi: not connected
            const mockUseAccount = vi.mocked(wagmi.useAccount);
            (mockUseAccount as ReturnType<typeof vi.fn>).mockReturnValue({
                address: undefined,
                isConnected: false,
            });

            // Mock privy: not authenticated
            const mockUsePrivy = vi.mocked(privy.usePrivy);
            (mockUsePrivy as ReturnType<typeof vi.fn>).mockReturnValue({
                ready: true,
                authenticated: false,
                user: null,
                getAccessToken: vi.fn(),
                login: vi.fn(),
                logout: vi.fn(),
            });

            const fetchLeaderboardMock = vi.mocked(queries.fetchLeaderboard);
            fetchLeaderboardMock.mockResolvedValue(mockLeaderboard);
        });

        it("stays null when not authenticated", async () => {
            const { result } = renderHook(() => useProfile());

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            expect(result.current.userProfile).toBeNull();
            expect(result.current.leaderboard).toEqual([]);
        });
    });

    describe("when authenticated with address", () => {
        beforeEach(() => {
            const mockUseAccount = vi.mocked(wagmi.useAccount);
            (mockUseAccount as ReturnType<typeof vi.fn>).mockReturnValue({
                address: MOCK_ADDR as `0x${string}`,
                isConnected: true,
            });

            const mockUsePrivy = vi.mocked(privy.usePrivy);
            (mockUsePrivy as ReturnType<typeof vi.fn>).mockReturnValue({
                ready: true,
                authenticated: true,
                user: {
                    id: "mock-id",
                    linkedAccounts: [{ type: "wallet", address: MOCK_ADDR }],
                },
                getAccessToken: vi.fn().mockResolvedValue("mock-token"),
                login: vi.fn(),
                logout: vi.fn(),
            });

            const fetchProfileMock = vi.mocked(queries.fetchUserProfile);
            fetchProfileMock.mockResolvedValue(mockProfile);

            const fetchLeaderboardMock = vi.mocked(queries.fetchLeaderboard);
            fetchLeaderboardMock.mockResolvedValue(mockLeaderboard);
        });

        it("loads profile with correct data", async () => {
            const { result } = renderHook(() => useProfile());

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            expect(result.current.userProfile).not.toBeNull();
            expect(result.current.userProfile?.username).toBe("testuser");
            expect(result.current.userProfile?.total_xp).toBe(500);
            expect(result.current.userProfile?.streak_count).toBe(3);
        });

        it("handles missing profile data gracefully", async () => {
            const fetchProfileMock = vi.mocked(queries.fetchUserProfile);
            fetchProfileMock.mockResolvedValue(null);

            const { result } = renderHook(() => useProfile());

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            // Hook doesn't set userProfile when fetchUserProfile returns null
            expect(result.current.userProfile).toBeNull();
        });

        it("loads profile with rank undefined by default", async () => {
            const { result } = renderHook(() => useProfile());

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            expect(result.current.userProfile).not.toBeNull();
            // Rank is always undefined in current implementation (no leaderboard fetch)
            expect(result.current.userProfile?.rank).toBeUndefined();
        });
    });

    describe("when connection changes", () => {
        it("clears profile when user disconnects", async () => {
            const mockUseAccount = vi.mocked(wagmi.useAccount);
            (mockUseAccount as ReturnType<typeof vi.fn>).mockReturnValue({
                address: MOCK_ADDR as `0x${string}`,
                isConnected: true,
            });

            const mockUsePrivy = vi.mocked(privy.usePrivy);
            (mockUsePrivy as ReturnType<typeof vi.fn>).mockReturnValue({
                ready: true,
                authenticated: true,
                user: { id: "mock-id", linkedAccounts: [{ type: "wallet", address: MOCK_ADDR }] },
                getAccessToken: vi.fn().mockResolvedValue("mock-token"),
                login: vi.fn(),
                logout: vi.fn(),
            });

            const fetchProfileMock = vi.mocked(queries.fetchUserProfile);
            fetchProfileMock.mockResolvedValue(mockProfile);
            const { result, rerender } = renderHook(() => useProfile());

            await waitFor(() => expect(result.current.isLoading).toBe(false));
            expect(result.current.userProfile).not.toBeNull();

            // Simulate disconnect
            (mockUseAccount as ReturnType<typeof vi.fn>).mockReturnValue({
                address: MOCK_ADDR as `0x${string}`,
                isConnected: false,
            });
            (mockUsePrivy as ReturnType<typeof vi.fn>).mockReturnValue({
                ready: true,
                authenticated: false,
                user: null,
                getAccessToken: vi.fn(),
                login: vi.fn(),
                logout: vi.fn(),
            });

            rerender();

            await waitFor(() => expect(result.current.userProfile).toBeNull());
        });
    });
});
