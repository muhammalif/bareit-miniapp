import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from "vitest";
import { NextResponse } from "next/server";

// ── Mocks ────────────────────────────────────────────────────────────

const mockVerifyToken = vi.fn();
const mockGetUser = vi.fn();

vi.mock("next/server", () => ({
    NextResponse: {
        json: vi.fn(function(body, init) {
            return { status: (init && init.status) || 200, body };
        }),
    },
    NextRequest: vi.fn(),
}));

vi.mock("@privy-io/node", () => ({
    PrivyClient: vi.fn().mockImplementation(function() {
        return {
            utils() { return { auth() { return { verifyAccessToken: mockVerifyToken } } }; },
            users() { return { _get: mockGetUser } },
        };
    }),
}));

vi.mock("@/app/lib/supabase-admin", () => {
    const chain = {
        select: vi.fn().mockReturnThis(),
        insert: vi.fn().mockReturnThis(),
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        or: vi.fn().mockReturnThis(),
        gte: vi.fn().mockReturnThis(),
        single: vi.fn(),
    };
    const mockClient = { from: vi.fn().mockReturnValue(chain) };
    return {
        supabaseAdmin: vi.fn(() => mockClient),
    };
});

import { supabaseAdmin } from "@/app/lib/supabase-admin";

const MOCK_WALLET = "0x1234567890abcdef1234567890abcdef12345678";

function req(body: Record<string, unknown>, token?: string): Request {
    const h = new Map();
    if (token) h.set("authorization", "Bearer " + token);
    return { headers: h, json() { return Promise.resolve(body) } } as unknown as Request;
}

function chainWithGte(count: number) {
    const chain = {
        select: vi.fn().mockReturnThis(),
        insert: vi.fn().mockReturnThis(),
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        or: vi.fn().mockReturnThis(),
        gte: vi.fn().mockResolvedValue({ count, error: null }),
        single: vi.fn(),
    };
    vi.mocked(supabaseAdmin().from).mockReturnValue(chain as unknown as ReturnType<ReturnType<typeof supabaseAdmin>>);
}

function chainWithSingle(data: Record<string, unknown>) {
    const chain = {
        select: vi.fn().mockReturnThis(),
        insert: vi.fn().mockReturnThis(),
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        or: vi.fn().mockReturnThis(),
        gte: vi.fn().mockResolvedValue({ count: 0, error: null }),
        single: vi.fn().mockResolvedValue({ data, error: null }),
    };
    vi.mocked(supabaseAdmin().from).mockReturnValue(chain as unknown as ReturnType<ReturnType<typeof supabaseAdmin>>);
}

function setDefaults() {
    mockVerifyToken.mockResolvedValue({ user_id: "u1", issued_at: 1, expiration: 2 });
    mockGetUser.mockResolvedValue({
        linked_accounts: [{ type: "wallet", address: MOCK_WALLET }],
    });
    // Default: pass rate limit check (count < 10)
    chainWithGte(0);
}

// ── CREATE ───────────────────────────────────────────────────────────

describe("POST /api/challenges/create", function() {
    beforeAll(function() {
        process.env.NEXT_PUBLIC_PRIVY_APP_ID = "test";
        process.env.PRIVY_APP_SECRET = "test";
        process.env.PRIVY_VERIFICATION_KEY = "test";
    });

    afterAll(function() {
        delete process.env.NEXT_PUBLIC_PRIVY_APP_ID;
        delete process.env.PRIVY_APP_SECRET;
        delete process.env.PRIVY_VERIFICATION_KEY;
    });

    beforeEach(function() {
        vi.clearAllMocks();
        setDefaults();
    });

    it("returns 401 without auth header", async function() {
        const route = await import("@/app/api/challenges/create/route");
        await route.POST(req({}));
        expect(NextResponse.json).toHaveBeenCalledWith(
            { success: false, message: "Not authenticated" },
            { status: 401 }
        );
    });

    it("returns 429 when rate limited", async function() {
        chainWithGte(10);
        const route = await import("@/app/api/challenges/create/route");
        await route.POST(req(
            { type: "solo", contentId: 1, category: "DEGEN", difficulty: "EASY" },
            "tok"
        ));
        const callArgs = vi.mocked(NextResponse.json).mock.calls[0];
        expect(callArgs[0]).toEqual(
            expect.objectContaining({ message: expect.stringContaining("Rate limit exceeded") })
        );
    });

    it("returns 400 for invalid challenge type", async function() {
        const route = await import("@/app/api/challenges/create/route");
        await route.POST(req({ type: "bogus" }, "tok"));
        const callArgs2 = vi.mocked(NextResponse.json).mock.calls[0];
        expect(callArgs2[0]).toEqual(
            expect.objectContaining({ message: "Invalid challenge type" })
        );
    });

    it("creates SOLO challenge", async function() {
        chainWithSingle({ id: "s-1", mode: "SOLO", status: "COMPLETED" });
        const route = await import("@/app/api/challenges/create/route");
        await route.POST(req(
            { type: "solo", contentId: 1, category: "DEGEN", difficulty: "EASY", answer: "ans", xpChallenger: 100 },
            "tok"
        ));
        const callArgs3 = vi.mocked(NextResponse.json).mock.calls[0];
        expect(callArgs3[0]).toEqual(
            expect.objectContaining({ success: true })
        );
    });
});

// ── COMPLETE ─────────────────────────────────────────────────────────

describe("POST /api/challenges/complete", function() {
    beforeAll(function() {
        process.env.NEXT_PUBLIC_PRIVY_APP_ID = "test";
        process.env.PRIVY_APP_SECRET = "test";
        process.env.PRIVY_VERIFICATION_KEY = "test";
    });

    afterAll(function() {
        delete process.env.NEXT_PUBLIC_PRIVY_APP_ID;
        delete process.env.PRIVY_APP_SECRET;
        delete process.env.PRIVY_VERIFICATION_KEY;
    });

    beforeEach(function() {
        vi.clearAllMocks();
        setDefaults();
    });

    it("returns 400 missing fields", async function() {
        const route = await import("@/app/api/challenges/complete/route");
        await route.POST(req({}, "tok"));
        const callArgs4 = vi.mocked(NextResponse.json).mock.calls[0];
        expect(callArgs4[0]).toEqual(
            expect.objectContaining({ message: "Missing required fields" })
        );
    });

    it("completes challenge", async function() {
        chainWithSingle({ id: "t-1", status: "COMPLETED", target_wallet: MOCK_WALLET });
        const route = await import("@/app/api/challenges/complete/route");
        await route.POST(req({ challengeId: "t-1", targetAnswer: "ans" }, "tok"));
        const callArgs3 = vi.mocked(NextResponse.json).mock.calls[0];
        expect(callArgs3[0]).toEqual(
            expect.objectContaining({ success: true })
        );
    });
});
