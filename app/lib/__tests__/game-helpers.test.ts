import { describe, it, expect } from "vitest";
import {
    deriveUsername,
    generateTruthSoloShareText,
    generateTruthShowdownShareText,
    generateDareShareText,
    generateDareVerifyShareText,
    generateCowardShareText,
    generateChallengeInviteText,
    generateChainPassText,
    generateCompletedShareText,
    isTruthShowdown,
    isDareChain,
    isSessionExpired,
    isSessionCompleted,
} from "@/app/lib/game-helpers";
import { DEEP_LINK_BASE, BASESCAN_TX_URL } from "@/app/lib/constants";
import type { ChallengeSession } from "@/app/lib/types";

// ─── deriveUsername ──────────────────────────────────────────────────

describe("deriveUsername", () => {
    it("returns 'degen' for undefined address", () => {
        expect(deriveUsername(undefined)).toBe("degen");
    });

    it("derives short username from ethereum address", () => {
        const addr = "0x1234567890abcdef1234567890abcdef12345678";
        expect(deriveUsername(addr)).toBe("0x1234...5678");
    });

    it("works with zero address", () => {
        expect(deriveUsername("0x0000000000000000000000000000000000000000")).toBe("0x0000...0000");
    });

    it("works with checksummed address", () => {
        // 0xA1b2C3d4E5f6A1b2C3d4E5f6A1b2C3d4E5f6A1b2 → first6=0xA1b2C3, last4=A1b2
        expect(deriveUsername("0xA1b2C3d4E5f6A1b2C3d4E5f6A1b2C3d4E5f6A1b2")).toBe("0xA1b2...A1b2");
    });
});

// ─── generateTruthSoloShareText ──────────────────────────────────────

describe("generateTruthSoloShareText", () => {
    const content = "What was your last panic buy?";
    const answer = "I bought $SHIT at ATH";

    it("includes proof link when txHash provided", () => {
        const result = generateTruthSoloShareText(content, answer, "0xtxhash123");
        expect(result).toContain("Proof:");
        expect(result).toContain(BASESCAN_TX_URL);
        expect(result).toContain(DEEP_LINK_BASE);
        expect(result).toContain("Spilling the TRUTH");
        expect(result).toContain(content);
        expect(result).toContain(answer);
    });

    it("omits proof link when txHash is null", () => {
        const result = generateTruthSoloShareText(content, answer, null);
        expect(result).not.toContain("Proof:");
        expect(result).not.toContain(BASESCAN_TX_URL);
        expect(result).toContain(DEEP_LINK_BASE);
        expect(result).toContain("Spilling the TRUTH");
    });

    it("handles empty content gracefully", () => {
        const result = generateTruthSoloShareText("", "", "0xtx");
        expect(result).toContain("Spilling the TRUTH");
    });
});

// ─── generateTruthShowdownShareText ──────────────────────────────────

describe("generateTruthShowdownShareText", () => {
    const content = "Who is most likely to rage quit?";
    const challenger = "0x1111...2222";
    const challengerAnswer = "my mate bob";
    const target = "0x3333...4444";
    const targetAnswer = "definitely alice";

    it("includes full showdown with proof link", () => {
        const result = generateTruthShowdownShareText(
            content, challenger, challengerAnswer, target, targetAnswer, "0xtx"
        );
        expect(result).toContain("Truth Showdown!");
        expect(result).toContain(BASESCAN_TX_URL);
        expect(result).toContain(DEEP_LINK_BASE);
        expect(result).toContain(challenger);
        expect(result).toContain(challengerAnswer);
        expect(result).toContain(target);
        expect(result).toContain(targetAnswer);
    });

    it("omits proof link when txHash is null", () => {
        const result = generateTruthShowdownShareText(
            content, challenger, challengerAnswer, target, targetAnswer, null
        );
        expect(result).not.toContain("Proof:");
        expect(result).not.toContain(BASESCAN_TX_URL);
        expect(result).toContain(DEEP_LINK_BASE);
    });

    it("handles empty answers", () => {
        const result = generateTruthShowdownShareText(content, "", "", "", "", null);
        expect(result).toContain("Truth Showdown!");
        expect(result).toContain(DEEP_LINK_BASE);
    });
});

// ─── generateDareShareText ───────────────────────────────────────────

describe("generateDareShareText", () => {
    const content = "Swap 0.001 ETH for any token";

    it("includes dare text and proof link", () => {
        const result = generateDareShareText(content, "0xtx");
        expect(result).toContain("Doing a DARE");
        expect(result).toContain(content);
        expect(result).toContain("#BaseWarrior");
        expect(result).toContain(BASESCAN_TX_URL);
    });

    it("omits proof link when txHash is null", () => {
        const result = generateDareShareText(content, null);
        expect(result).toContain("Doing a DARE");
        expect(result).toContain("#BaseWarrior");
        expect(result).not.toContain("Proof:");
        expect(result).not.toContain(BASESCAN_TX_URL);
    });

    it("escapes content with special characters", () => {
        const crazy = 'Dare with "quotes" and $ymbols';
        const result = generateDareShareText(crazy, null);
        expect(result).toContain(crazy);
    });
});

// ─── generateDareVerifyShareText ─────────────────────────────────────

describe("generateDareVerifyShareText", () => {
    const content = "Burn your worst NFT";

    it("includes verified text and proof link", () => {
        const result = generateDareVerifyShareText(content, "0xtx");
        expect(result).toContain("Verified on Base");
        expect(result).toContain(BASESCAN_TX_URL);
        expect(result).toContain(content);
    });

    it("omits proof link when txHash is null", () => {
        const result = generateDareVerifyShareText(content, null);
        expect(result).toContain("Verified on Base");
        expect(result).not.toContain("Proof:");
        expect(result).not.toContain(BASESCAN_TX_URL);
    });
});

// ─── generateCowardShareText ─────────────────────────────────────────

describe("generateCowardShareText", () => {
    it("includes mint text and proof link", () => {
        const result = generateCowardShareText("0xtx");
        expect(result).toContain("BareIt Coward");
        expect(result).toContain("NFT");
        expect(result).toContain(BASESCAN_TX_URL);
        expect(result).toContain(DEEP_LINK_BASE);
    });

    it("omits proof link when txHash is null", () => {
        const result = generateCowardShareText(null);
        expect(result).toContain("BareIt Coward");
        expect(result).toContain(DEEP_LINK_BASE);
        expect(result).not.toContain("Proof:");
        expect(result).not.toContain(BASESCAN_TX_URL);
    });
});

// ─── generateChallengeInviteText ─────────────────────────────────────

describe("generateChallengeInviteText", () => {
    const session = {
        id: "abc-123-def",
    } as ChallengeSession;

    it("includes deep link with challenge id", () => {
        const result = generateChallengeInviteText(session);
        expect(result).toContain(DEEP_LINK_BASE);
        expect(result).toContain("?challenge=abc-123-def");
    });
});

// ─── generateChainPassText ───────────────────────────────────────────

describe("generateChainPassText", () => {
    const session = {
        id: "chain-999",
    } as ChallengeSession;

    it("includes deep link with chain id", () => {
        const result = generateChainPassText(session);
        expect(result).toContain(DEEP_LINK_BASE);
        expect(result).toContain("?challenge=chain-999");
        expect(result).toContain("dare chain");
    });
});

// ─── generateCompletedShareText ──────────────────────────────────────

describe("generateCompletedShareText", () => {
    const content = "Completed a hard dare";

    it("includes proof link when txHash provided", () => {
        const result = generateCompletedShareText(content, "0xtx");
        expect(result).toContain("Proof:");
        expect(result).toContain(BASESCAN_TX_URL);
        expect(result).toContain(content);
    });

    it("omits proof link when txHash is null", () => {
        const result = generateCompletedShareText(content, null);
        expect(result).not.toContain("Proof:");
        expect(result).not.toContain(BASESCAN_TX_URL);
    });
});

// ─── Session Checkers ────────────────────────────────────────────────

describe("isTruthShowdown", () => {
    it("returns true for truth_showdown session", () => {
        expect(isTruthShowdown({ session_type: "truth_showdown" } as ChallengeSession)).toBe(true);
    });

    it("returns false for dare_chain session", () => {
        expect(isTruthShowdown({ session_type: "dare_chain" } as ChallengeSession)).toBe(false);
    });

    it("returns false for solo_play session", () => {
        expect(isTruthShowdown({ session_type: "solo_play" } as ChallengeSession)).toBe(false);
    });
});

describe("isDareChain", () => {
    it("returns true for dare_chain session", () => {
        expect(isDareChain({ session_type: "dare_chain" } as ChallengeSession)).toBe(true);
    });

    it("returns false for truth_showdown session", () => {
        expect(isDareChain({ session_type: "truth_showdown" } as ChallengeSession)).toBe(false);
    });
});

describe("isSessionExpired", () => {
    it("returns true for EXPIRED status", () => {
        expect(isSessionExpired({ status: "EXPIRED" } as ChallengeSession)).toBe(true);
    });

    it("returns false for COMPLETED status", () => {
        expect(isSessionExpired({ status: "COMPLETED" } as ChallengeSession)).toBe(false);
    });

    it("returns false for PENDING status", () => {
        expect(isSessionExpired({ status: "PENDING" } as ChallengeSession)).toBe(false);
    });

    it("returns false for FAILED status", () => {
        expect(isSessionExpired({ status: "FAILED" } as ChallengeSession)).toBe(false);
    });
});

describe("isSessionCompleted", () => {
    it("returns true for COMPLETED status", () => {
        expect(isSessionCompleted({ status: "COMPLETED" } as ChallengeSession)).toBe(true);
    });

    it("returns false for PENDING status", () => {
        expect(isSessionCompleted({ status: "PENDING" } as ChallengeSession)).toBe(false);
    });

    it("returns false for EXPIRED status", () => {
        expect(isSessionCompleted({ status: "EXPIRED" } as ChallengeSession)).toBe(false);
    });

    it("returns false for FAILED status", () => {
        expect(isSessionCompleted({ status: "FAILED" } as ChallengeSession)).toBe(false);
    });
});
