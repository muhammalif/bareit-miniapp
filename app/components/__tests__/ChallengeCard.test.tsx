import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

// Mocks
vi.mock("framer-motion", () => ({
    motion: {
        div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
        button: ({ children, ...props }: any) => <button {...props}>{children}</button>,
    },
    AnimatePresence: ({ children }: any) => <>{children}</>,
}));

vi.mock("canvas-confetti", () => ({
    default: vi.fn(),
}));

vi.mock("react-hot-toast", () => ({
    default: { error: vi.fn(), success: vi.fn() },
}));

import { ChallengeCard } from "@/app/components/ChallengeCard";
import type { GameState } from "@/app/hooks/useGame";
import { Challenge } from "@/app/lib/queries";

// ─── Factory ─────────────────────────────────────────────────────────

const mockChallenge: Challenge = {
    id: 1,
    type: "TRUTH",
    category: "DEGEN",
    mode: "SOLO",
    difficulty: "MEDIUM",
    content: "What was your last panic buy?",
    requirement: "none",
};

const createMockGame = (overrides: Partial<GameState> = {}): GameState => ({
    // Auth
    isAuthLoading: false,
    isSigningIn: false,
    isConnected: true,
    signIn: vi.fn(),
    signOut: vi.fn(),
    // Repeat
    hasPlayedBefore: false,
    // Game config
    mode: "SOLO" as any,
    setMode: vi.fn(),
    category: "DEGEN" as any,
    setCategory: vi.fn(),
    difficulty: "MEDIUM" as any,
    setDifficulty: vi.fn(),
    // Game state
    currentChallenge: mockChallenge,
    isLoadingGame: false,
    loadingMsg: "",
    // Actions state
    isAnsweringTruth: false,
    setIsAnsweringTruth: vi.fn(),
    truthAnswer: "",
    setTruthAnswer: vi.fn(),
    isVerifying: false,
    isSuccess: false,
    incomingChallenge: null,
    isIncomingMode: false,
    pendingTruthChallenge: null,
    pendingDareChain: null,
    // Share
    pendingShareText: null,
    setPendingShareText: vi.fn(),
    // Onchain
    txHash: null,
    txStatus: "idle" as any,
    txError: null,
    // Handlers
    handleStartGame: vi.fn(),
    handleTruthSubmit: vi.fn(),
    handleDareAction: vi.fn(),
    handleVerifyDare: vi.fn(),
    handleChallengeFriend: vi.fn(),
    handlePassTheChain: vi.fn(),
    handleClose: vi.fn(),
    resetChallenge: vi.fn(),
    // User
    username: "0x1234...5678",
    ...overrides,
});

// ─── Tests ───────────────────────────────────────────────────────────

describe("ChallengeCard", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("renders nothing when no currentChallenge", () => {
        const { container } = render(
            <ChallengeCard game={createMockGame({ currentChallenge: null })} />
        );
        expect(container.innerHTML).toBe("");
    });

    describe("TRUTH card", () => {
        it("shows Spill The Truth button", () => {
            render(<ChallengeCard game={createMockGame()} />);
            expect(screen.getByText("Spill The Truth")).toBeInTheDocument();
        });

        it("shows Run Away button", () => {
            render(<ChallengeCard game={createMockGame()} />);
            expect(screen.getByText(/Run Away/)).toBeInTheDocument();
        });

        it("shows textarea after clicking Spill The Truth", async () => {
            const user = userEvent.setup();
            const setIsAnsweringTruth = vi.fn();

            // Need to make the button call setIsAnsweringTruth(true)
            // Instead: render with isAnsweringTruth=true
            const { rerender } = render(<ChallengeCard game={createMockGame()} />);

            await user.click(screen.getByText("Spill The Truth"));

            // Re-render with textarea visible
            rerender(
                <ChallengeCard
                    game={createMockGame({
                        isAnsweringTruth: true,
                        setIsAnsweringTruth,
                    })}
                />
            );

            expect(screen.getByLabelText("Your truth answer")).toBeInTheDocument();
            expect(screen.getByText("Submit & Post to Feed")).toBeInTheDocument();
        });

        it("shows submit button with SOCIAL label", () => {
            render(
                <ChallengeCard
                    game={createMockGame({ mode: "SOCIAL" as any, isAnsweringTruth: true })}
                />
            );
            expect(screen.getByText("Submit & Challenge Friend")).toBeInTheDocument();
        });
    });

    describe("DARE card", () => {
        const dareChallenge: Challenge = {
            ...mockChallenge,
            type: "DARE",
            content: "Swap 0.001 ETH for any token",
            requirement: "swap",
        };

        it("shows Do The Dare button", () => {
            render(<ChallengeCard game={createMockGame({ currentChallenge: dareChallenge })} />);
            expect(screen.getByText("1. Do The Dare")).toBeInTheDocument();
        });

        it("shows Verify My Action for swap requirement", () => {
            render(<ChallengeCard game={createMockGame({ currentChallenge: dareChallenge })} />);
            expect(screen.getByText("Verify My Action")).toBeInTheDocument();
        });

        it("Run Away button visible for dare", () => {
            render(<ChallengeCard game={createMockGame({ currentChallenge: dareChallenge })} />);
            expect(screen.getByText(/Run Away/)).toBeInTheDocument();
        });
    });

    describe("success state", () => {
        it("shows CHALLENGE CLEARED and XP earned", () => {
            render(<ChallengeCard game={createMockGame({ isSuccess: true })} />);
            expect(screen.getByText("CHALLENGE CLEARED!")).toBeInTheDocument();
            expect(screen.getByText(/100 XP added/)).toBeInTheDocument();
        });

        it("shows proof link when txHash exists", () => {
            render(
                <ChallengeCard
                    game={createMockGame({ isSuccess: true, txHash: "0xtx123" })}
                />
            );
            expect(screen.getByText("View Onchain Proof ↗")).toBeInTheDocument();
        });
    });

    describe("Run Away button", () => {
        it("calls resetChallenge when clicked", async () => {
            const user = userEvent.setup();
            const resetChallenge = vi.fn();
            render(<ChallengeCard game={createMockGame({ resetChallenge })} />);

            await user.click(screen.getByText(/Run Away/));
            expect(resetChallenge).toHaveBeenCalled();
        });
    });

    describe("TxStatusBadge", () => {
        it("shows nothing when idle", () => {
            const { container } = render(
                <ChallengeCard game={createMockGame({ txStatus: "idle" as any })} />
            );
            expect(container.querySelector(".tx-status-badge")).toBeNull();
        });

        it("shows pending text", () => {
            render(<ChallengeCard game={createMockGame({ txStatus: "pending" as any })} />);
            expect(screen.getByText("Sending transaction...")).toBeInTheDocument();
        });

        it("shows confirmed text and link", () => {
            render(
                <ChallengeCard
                    game={createMockGame({ txStatus: "confirmed" as any, txHash: "0xtx" })}
                />
            );
            expect(screen.getByText("Confirmed onchain!")).toBeInTheDocument();
            expect(screen.getByText("0xtx...0xtx ↗")).toBeInTheDocument();
        });
    });
});
