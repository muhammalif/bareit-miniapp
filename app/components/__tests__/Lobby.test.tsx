import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

// Mocks
vi.mock("framer-motion", () => ({
    motion: {
        div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
        button: ({ children, ...props }: any) => <button {...props}>{children}</button>,
        span: ({ children, ...props }: any) => <span {...props}>{children}</span>,
    },
    AnimatePresence: ({ children }: any) => <>{children}</>,
}));

import { Lobby } from "@/app/components/Lobby";
import type { GameState } from "@/app/hooks/useGame";

// ─── Factory ─────────────────────────────────────────────────────────

const createMockGame = (overrides: Partial<GameState> = {}): GameState => ({
    isAuthLoading: false,
    isSigningIn: false,
    isConnected: true,
    signIn: vi.fn(),
    signOut: vi.fn(),
    hasPlayedBefore: false,
    mode: "SOLO" as any,
    setMode: vi.fn(),
    category: "DEGEN" as any,
    setCategory: vi.fn(),
    difficulty: "MEDIUM" as any,
    setDifficulty: vi.fn(),
    currentChallenge: null,
    isLoadingGame: false,
    loadingMsg: "",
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
    pendingShareText: null,
    setPendingShareText: vi.fn(),
    txHash: null,
    txStatus: "idle" as any,
    txError: null,
    handleStartGame: vi.fn(),
    handleTruthSubmit: vi.fn(),
    handleDareAction: vi.fn(),
    handleVerifyDare: vi.fn(),
    handleChallengeFriend: vi.fn(),
    handlePassTheChain: vi.fn(),
    handleClose: vi.fn(),
    resetChallenge: vi.fn(),
    username: "0x1234...5678",
    ...overrides,
});

// ─── Tests ───────────────────────────────────────────────────────────

describe("Lobby", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe("first time player", () => {
        it("shows step 1 directly when hasPlayedBefore is false", () => {
            render(<Lobby game={createMockGame({ hasPlayedBefore: false })} />);
            expect(screen.getByText("Choose Your Vibe")).toBeInTheDocument();
            expect(screen.getByText("Self-Roast")).toBeInTheDocument();
            expect(screen.getByText("Chaos Dealer")).toBeInTheDocument();
        });

        it("proceeds through steps to start game", async () => {
            const user = userEvent.setup();
            const setMode = vi.fn();
            const handleStartGame = vi.fn();
            const _setCategory = vi.fn();
            const _setDifficulty = vi.fn();

            const { rerender: _rerender } = render(
                <Lobby
                    game={createMockGame({
                        hasPlayedBefore: false,
                        setMode,
                        handleStartGame,
                        mode: "SOLO" as any,
                    })}
                />
            );

            // Step 1: Click SOLO → then Next
            await user.click(screen.getByText("Self-Roast"));
            // Click Next to go to step 2
            await user.click(screen.getByText("Next"));
            expect(screen.getByText("Pick your poison")).toBeInTheDocument();

            // Step 2: Click DEGEN → then Next
            await user.click(screen.getByText("Degen"));
            await user.click(screen.getByText("Next"));
            expect(screen.getByText("How brave are you?")).toBeInTheDocument();

            // Step 3: Click MEDIUM → Let's Go!
            await user.click(screen.getByText("Spicy"));
            await user.click(screen.getByText("Let's Go!"));
            expect(handleStartGame).toHaveBeenCalled();
        });
    });

    describe("returning player", () => {
        it("shows fork screen with last settings", () => {
            render(
                <Lobby
                    game={createMockGame({
                        hasPlayedBefore: true,
                        mode: "SOLO" as any,
                        category: "DEGEN" as any,
                        difficulty: "HARD" as any,
                    })}
                />
            );

            expect(screen.getByText("Ready for more?")).toBeInTheDocument();
            expect(screen.getByText("Last Vibes")).toBeInTheDocument();
            expect(screen.getByText("New Vibes")).toBeInTheDocument();
            expect(screen.getByText("Self-Roast · Degen · Unhinged")).toBeInTheDocument();
        });

        it("calls handleStartGame on Last Vibes", async () => {
            const user = userEvent.setup();
            const handleStartGame = vi.fn();
            render(
                <Lobby
                    game={createMockGame({ hasPlayedBefore: true, handleStartGame })}
                />
            );

            await user.click(screen.getByText("Last Vibes"));
            expect(handleStartGame).toHaveBeenCalled();
        });

        it("goes to step 1 on New Vibes", async () => {
            const user = userEvent.setup();
            render(<Lobby game={createMockGame({ hasPlayedBefore: true })} />);

            await user.click(screen.getByText("New Vibes"));
            expect(screen.getByText("Choose Your Vibe")).toBeInTheDocument();
        });
    });

    describe("loading state", () => {
        it("shows loading message when isLoadingGame", () => {
            render(
                <Lobby
                    game={createMockGame({
                        hasPlayedBefore: true,
                        isLoadingGame: true,
                        loadingMsg: "Shuffling the deck of doom...",
                    })}
                />
            );

            expect(screen.getByText("Shuffling the deck of doom...")).toBeInTheDocument();
        });
    });
});
