"use client";

import { useState, useEffect } from "react";
import sdk from "@farcaster/miniapp-sdk";
import { useMiniApp } from "@/app/providers/MiniAppProvider";
import {
    fetchRandomChallenge,
    ChallengeMode,
    ChallengeCategory,
    ChallengeDifficulty,
    Challenge,
} from "@/app/lib/queries";
import { AuthResponse } from "@/app/lib/types";
import { LOADING_MESSAGES } from "@/app/lib/constants";

export function useGame() {
    const { context, isReady } = useMiniApp();

    // --- AUTH ---
    const [authData, setAuthData] = useState<AuthResponse | null>(null);
    const [isAuthLoading, setIsAuthLoading] = useState(true);

    // --- GAME ---
    const [mode, setMode] = useState<ChallengeMode>("SOLO");
    const [category, setCategory] = useState<ChallengeCategory>("DEGEN");
    const [difficulty, setDifficulty] = useState<ChallengeDifficulty>("MEDIUM");
    const [currentChallenge, setCurrentChallenge] = useState<Challenge | null>(null);
    const [isLoadingGame, setIsLoadingGame] = useState(false);
    const [loadingMsg, setLoadingMsg] = useState(LOADING_MESSAGES[0]);
    const [hasPlayedBefore, setHasPlayedBefore] = useState(false);

    // --- ACTIONS (Truth & Dare) ---
    const [isAnsweringTruth, setIsAnsweringTruth] = useState(false);
    const [truthAnswer, setTruthAnswer] = useState("");
    const [isVerifying, setIsVerifying] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);

    // --- EFFECT: Farcaster Auth ---
    useEffect(() => {
        const authenticate = async () => {
            try {
                const response = await sdk.quickAuth.fetch("/api/auth");
                const data = await response.json();
                setAuthData(data);
            } catch {
                // Auth error silently handled; user sees lobby without auth
            } finally {
                setIsAuthLoading(false);
            }
        };

        if (isReady) {
            authenticate();
        }
    }, [isReady]);

    // --- EFFECT: Loading message cycle ---
    useEffect(() => {
        if (!isLoadingGame) return;
        const interval = setInterval(() => {
            setLoadingMsg(LOADING_MESSAGES[Math.floor(Math.random() * LOADING_MESSAGES.length)]);
        }, 1200);
        return () => clearInterval(interval);
    }, [isLoadingGame]);

    // --- HANDLERS ---

    const handleStartGame = async () => {
        if (!authData?.success) {
            alert("Wait a moment, verifying your Farcaster account!");
            return;
        }

        setIsLoadingGame(true);
        try {
            const challenge = await fetchRandomChallenge(mode, difficulty, category);
            if (challenge) {
                setCurrentChallenge(challenge);
                setIsSuccess(false);
                setIsAnsweringTruth(false);
                setTruthAnswer("");
                setHasPlayedBefore(true);
            } else {
                alert("This combination is empty in the database. Try changing the difficulty or category, bro!");
            }
        } catch (error) {
            console.error("Error:", error);
            alert("Failed to connect database. Please try again later.");
        } finally {
            setIsLoadingGame(false);
        }
    };

    const handleTruthSubmit = async () => {
        if (!truthAnswer.trim()) {
            alert("Bro, don't leave it blank! Scared? 🐔");
            return;
        }

        setIsVerifying(true);
        try {
            await sdk.actions.composeCast({
                text: `Spilling the TRUTH on BareIt 🎭\n\nQ: ${currentChallenge?.content}\nA: ${truthAnswer}\n\nDare to play? Frame: [Insert App Link Here]`,
            });
            setIsSuccess(true);
        } catch (error) {
            console.error("Cast failed", error);
        } finally {
            setIsVerifying(false);
        }
    };

    const handleDareAction = () => {
        if (!currentChallenge) return;
        const req = currentChallenge.requirement;

        switch (req) {
            case "swap":
                sdk.actions.openUrl("https://app.uniswap.org/swap?chain=base");
                break;
            case "cast":
                sdk.actions.composeCast({
                    text: `Doing a DARE on BareIt ⚡\n\n"${currentChallenge.content}"\n\n#BaseWarrior`,
                });
                setIsSuccess(true);
                break;
            case "follow":
                sdk.actions.openUrl("https://warpcast.com/jessepollak");
                break;
            case "none":
                setIsSuccess(true);
                break;
            default:
                alert("Get your wallet ready! Onchain action coming soon.");
                break;
        }
    };

    const handleVerifyDare = async () => {
        setIsVerifying(true);
        setTimeout(() => {
            setIsVerifying(false);
            setIsSuccess(true);
            sdk.actions.composeCast({
                text: `Just cleared an insane DARE on BareIt: "${currentChallenge?.content}" ⚡\n\nVerified on Base 🛡️`,
            });
        }, 2000);
    };

    const handleClose = () => {
        sdk.actions.close();
    };

    const resetChallenge = () => {
        setCurrentChallenge(null);
    };

    const username = context?.user?.username || "degen";

    return {
        // Auth
        isAuthLoading,
        // Repeat play
        hasPlayedBefore,
        // Game config
        mode, setMode,
        category, setCategory,
        difficulty, setDifficulty,
        // Game state
        currentChallenge,
        isLoadingGame,
        loadingMsg,
        // Actions state
        isAnsweringTruth, setIsAnsweringTruth,
        truthAnswer, setTruthAnswer,
        isVerifying,
        isSuccess,
        // Handlers
        handleStartGame,
        handleTruthSubmit,
        handleDareAction,
        handleVerifyDare,
        handleClose,
        resetChallenge,
        // User
        username,
    };
}

export type GameState = ReturnType<typeof useGame>;
