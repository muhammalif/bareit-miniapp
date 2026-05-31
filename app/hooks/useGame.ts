"use client";

import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { useAuth } from "@/app/hooks/useAuth";
import { useOnchainSubmit } from "@/app/hooks/useOnchainSubmit";
import {
    withRetry,
    ensureProfileExists,
    fetchRandomChallenge,
    fetchChallengeContentById,
    fetchChallenge,
    createTruthChallenge,
    completeTruthChallenge,
    createDareChainEntry,
    createSoloSession,
    ChallengeMode,
    ChallengeCategory,
    ChallengeDifficulty,
    Challenge,
} from "@/app/lib/queries";
import { ChallengeSession, RateLimitError } from "@/app/lib/types";
import { LOADING_MESSAGES, XP_CHALLENGER, XP_TARGET } from "@/app/lib/constants";
import {
    deriveUsername,
    generateTruthSoloShareText,
    generateTruthShowdownShareText,
    generateDareShareText,
    generateDareVerifyShareText,
    generateCowardShareText,
    generateChallengeInviteText,
    generateChainPassText,
    isTruthShowdown,
    isSessionExpired,
    isSessionCompleted,
} from "@/app/lib/game-helpers";


// useGame — Core game logic hook for SOLO/SOCIAL gameplay flow


export function useGame(incomingChallengeId?: string | null) {
    const { authData, isAuthLoading, isSigningIn, isConnected, address, signIn, signOut, getAccessToken } = useAuth();
    const onchain = useOnchainSubmit();
    const activeWallet = authData?.user?.address ?? address;
    const username = deriveUsername(address);

    // State
    const [mode, setMode] = useState<ChallengeMode>("SOLO");
    const [category, setCategory] = useState<ChallengeCategory>("DEGEN");
    const [difficulty, setDifficulty] = useState<ChallengeDifficulty>("MEDIUM");
    const [currentChallenge, setCurrentChallenge] = useState<Challenge | null>(null);
    const [isLoadingGame, setIsLoadingGame] = useState(false);
    const [loadingMsg, setLoadingMsg] = useState(LOADING_MESSAGES[0]);
    const [hasPlayedBefore, setHasPlayedBefore] = useState(false);
    const [isAnsweringTruth, setIsAnsweringTruth] = useState(false);
    const [truthAnswer, setTruthAnswer] = useState("");
    const [isVerifying, setIsVerifying] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [incomingChallenge, setIncomingChallenge] = useState<ChallengeSession | null>(null);
    const [isIncomingMode, setIsIncomingMode] = useState(false);
    const [pendingTruthChallenge, setPendingTruthChallenge] = useState<ChallengeSession | null>(null);
    const [pendingDareChain, setPendingDareChain] = useState<ChallengeSession | null>(null);
    const [pendingShareText, setPendingShareText] = useState<string | null>(null);

    // Effects
    useEffect(() => {
        if (!isLoadingGame) return;
        const interval = setInterval(() => {
            setLoadingMsg(LOADING_MESSAGES[Math.floor(Math.random() * LOADING_MESSAGES.length)]);
        }, 1200);
        return () => clearInterval(interval);
    }, [isLoadingGame]);

    useEffect(() => {
        if (!incomingChallengeId || !activeWallet) return;
        void loadIncomingChallenge(incomingChallengeId);
    }, [incomingChallengeId, activeWallet]);

    // Finalize session after dare onchain
    const finalizeDareSession = async (txHash?: string, accessToken?: string): Promise<boolean> => {
        if (!currentChallenge || !activeWallet) return false;

        if (!(await ensureProfileExists(activeWallet, username, undefined, undefined))) {
            toast.error("Failed to register profile. Please try again.");
            return false;
        }

        const sessionPayload = {
            contentId: currentChallenge.id,
            category: currentChallenge.category,
            difficulty: currentChallenge.difficulty,
            challengerWallet: activeWallet,
            challengerUsername: username,
            proofTxHash: txHash,
        };

        if (mode === "SOLO") {
            if (!accessToken) { toast.error("Session expired"); return false; }
            const session = await createSoloSession({
                ...sessionPayload,
                wallet: activeWallet,
                xpChallenger: XP_TARGET,
            }, accessToken);
            return !!session;
        }

        if (isIncomingMode && incomingChallenge?.session_type === "dare_chain") {
            if (!accessToken) { toast.error("Session expired"); return false; }
            const child = await createDareChainEntry({
                ...sessionPayload,
                chainRootId: incomingChallenge.chain_root_id || incomingChallenge.id,
                parentId: incomingChallenge.id,
                chainDepth: (incomingChallenge.chain_depth || 1) + 1,
                xpChallenger: XP_CHALLENGER,
                xpTarget: XP_TARGET,
            }, accessToken);
            if (child) setPendingDareChain(child);
            return !!child;
        }

        // SOCIAL (non-incoming)
        if (!accessToken) { toast.error("Session expired"); return false; }
        const root = await createDareChainEntry({
            ...sessionPayload,
            chainDepth: 1,
            xpChallenger: XP_CHALLENGER,
            xpTarget: XP_TARGET,
        }, accessToken);
        if (root) setPendingDareChain(root);
        return !!root;
    };

    // Load incoming challenge from deep link
    const loadIncomingChallenge = async (challengeId: string) => {
        const session = await fetchChallenge(challengeId);
        if (!session) return;
        if (isSessionExpired(session)) { toast.error("This challenge has expired."); return; }
        if (isTruthShowdown(session) && isSessionCompleted(session)) {
            toast.error("This truth challenge is already completed.");
            return;
        }

        setMode("SOCIAL");
        setIncomingChallenge(session);
        setIsIncomingMode(true);
        setIsSuccess(false);
        setPendingTruthChallenge(null);
        setPendingDareChain(null);
        setIsAnsweringTruth(false);
        setTruthAnswer("");

        if (!session.content_id) { toast.error("Invalid challenge content."); return; }

        if (isTruthShowdown(session)) {
            const truth = await fetchChallengeContentById(session.content_id);
            if (!truth) { toast.error("Challenge content not found."); return; }
            setCurrentChallenge(truth);
            return;
        }

        const newDare = await fetchRandomChallenge(
            "SOCIAL", session.difficulty as ChallengeDifficulty,
            session.category as ChallengeCategory, "DARE"
        );
        if (!newDare) { toast.error("No follow-up dare found for this chain."); return; }
        setCurrentChallenge(newDare);
    };

    // Handlers

    const handleStartGame = async () => {
        if (!activeWallet || !isConnected) {
            toast("Connect your wallet to play!");
            return;
        }

        setIsLoadingGame(true);
        onchain.resetTx();
        try {
            const challenge = await withRetry(() => fetchRandomChallenge(mode, difficulty, category), 3, 1000);
            if (challenge) {
                setCurrentChallenge(challenge);
                setIsSuccess(false);
                setIsAnsweringTruth(false);
                setTruthAnswer("");
                setHasPlayedBefore(true);
                setIncomingChallenge(null);
                setIsIncomingMode(false);
                setPendingTruthChallenge(null);
                setPendingDareChain(null);
                setPendingShareText(null);
            } else {
                toast.error("This combination is empty in the database. Try changing the difficulty or category, bro!");
            }
        } catch {
            toast.error("Failed to connect database. Please try again later.");
        } finally {
            setIsLoadingGame(false);
        }
    };

    const handleTruthSubmit = async () => {
        if (!truthAnswer.trim()) { toast.error("Bro, don't leave it blank! Scared?"); return; }
        if (!currentChallenge || !activeWallet) return;

        setIsVerifying(true);
        try {
            if (!(await ensureProfileExists(activeWallet, username, undefined, undefined))) {
                toast.error("Failed to register profile. Please try again.");
                return;
            }

            const txHash = await onchain.submitTruthOnchain(truthAnswer.trim());
            if (!txHash) {
                console.warn("Onchain tx failed — proceeding without proof. Contract may not be deployed on this chain yet.");
            }

            // SOCIAL: incoming truth showdown → complete challenge
            if (isIncomingMode && isTruthShowdown(incomingChallenge!)) {
                const accessToken = await getAccessToken();
                if (!accessToken) { toast.error("Session expired. Please reconnect."); return; }
                const completed = await completeTruthChallenge(incomingChallenge!.id, {
                    targetWallet: activeWallet,
                    targetUsername: username,
                    targetAnswer: truthAnswer.trim(),
                    proofTxHash: txHash ?? undefined,
                }, accessToken);
                if (!completed) { toast.error("Failed to submit challenge response."); return; }

                setIsSuccess(true);
                setPendingShareText(
                    generateTruthShowdownShareText(
                        currentChallenge.content,
                        completed.challenger_username || "challenger",
                        completed.challenger_answer || "",
                        completed.target_username || "friend",
                        completed.target_answer || "",
                        txHash
                    )
                );
                return;
            }

            // SOCIAL: new truth challenge
            if (mode === "SOCIAL") {
                const accessToken = await getAccessToken();
                if (!accessToken) { toast.error("Session expired. Please reconnect."); return; }
                const session = await createTruthChallenge({
                    contentId: currentChallenge.id,
                    category: currentChallenge.category,
                    difficulty: currentChallenge.difficulty,
                    challengerWallet: activeWallet,
                    challengerUsername: username,
                    challengerAnswer: truthAnswer.trim(),
                    xpChallenger: XP_CHALLENGER,
                    xpTarget: XP_TARGET,
                    proofTxHash: txHash ?? undefined,
                }, accessToken);
                if (!session) { toast.error("Failed to create social truth session."); return; }
                setPendingTruthChallenge(session);
                setIsSuccess(true);
                return;
            }

            // SOLO
            const soloAccessToken = await getAccessToken();
            if (!soloAccessToken) { toast.error("Session expired. Please reconnect."); return; }
            await createSoloSession({
                contentId: currentChallenge.id,
                category: currentChallenge.category,
                difficulty: currentChallenge.difficulty,
                wallet: activeWallet,
                username,
                answer: truthAnswer.trim(),
                xpChallenger: XP_TARGET,
                proofTxHash: txHash ?? undefined,
            }, soloAccessToken);

            setIsSuccess(true);
            setPendingShareText(generateTruthSoloShareText(currentChallenge.content, truthAnswer.trim(), txHash));
        } catch (error) {
            if (error instanceof RateLimitError) {
                toast.error(error.message);
            } else {
                console.error("Truth submit failed", error);
            }
        } finally {
            setIsVerifying(false);
        }
    };

    // Execute dare by requirement type
    const executeDareByRequirement = async (req: string, skipOnchainProof?: boolean): Promise<void> => {
        if (!currentChallenge || !activeWallet) return;

        setIsVerifying(true);
        try {
            const needsOnchain = !skipOnchainProof && !["swap", "follow", "cast"].includes(req);
            let txHash: string | null = null;

            if (needsOnchain) {
                txHash = await onchain.submitDareOnchain(currentChallenge.content);
                if (!txHash) console.warn("Onchain tx failed — proceeding without proof.");
            }

            const accessToken = await getAccessToken();
            const saved = await finalizeDareSession(txHash ?? undefined, accessToken ?? undefined);
            if (!saved) { toast.error("Failed to save challenge result."); return; }

            setIsSuccess(true);
            const shareText = req === "mint" && txHash
                ? generateCowardShareText(txHash)
                : generateDareShareText(currentChallenge.content, txHash);
            setPendingShareText(shareText);
        } catch (err) {
            console.error(`Dare ${req} failed:`, err);
            toast.error("Something went wrong. Please try again.");
        } finally {
            setIsVerifying(false);
        }
    };

    const handleDareAction = async () => {
        if (!currentChallenge || !activeWallet) return;
        const req = currentChallenge.requirement;

        // External actions (no onchain needed, just open URL)
        if (req === "swap") { window.open("https://app.uniswap.org/swap?chain=base", "_blank"); return; }
        if (req === "follow") { window.open("https://warpcast.com/jessepollak", "_blank"); return; }

        // Onchain actions
        if (req === "cast") {
            setIsVerifying(true);
            try {
                const txHash = await onchain.submitDareOnchain(currentChallenge.content);
                if (!txHash) console.warn("Onchain tx failed for cast dare — proceeding without proof.");
                const saved = await finalizeDareSession(txHash ?? undefined);
                if (!saved) { toast.error("Failed to save challenge result."); setIsVerifying(false); return; }
                setIsSuccess(true);
                setPendingShareText(generateDareShareText(currentChallenge.content, txHash));
            } catch (err) {
                console.error("Dare cast failed:", err);
                toast.error("Something went wrong. Please try again.");
            } finally {
                setIsVerifying(false);
            }
            return;
        }

        if (req === "mint") {
            setIsVerifying(true);
            try {
                const txHash = await onchain.submitMintCowardOnchain();
                if (txHash === "ALREADY_MINTED") {
                    await finalizeDareSession();
                    setIsSuccess(true);
                    return;
                }
                if (!txHash) console.warn("Mint tx failed — proceeding without proof.");
                const accessToken = await getAccessToken();
                await finalizeDareSession(txHash ?? undefined, accessToken ?? undefined);
                setIsSuccess(true);
                setPendingShareText(generateCowardShareText(txHash));
            } catch (err) {
                console.error("Dare mint failed:", err);
                toast.error("Something went wrong with the mint. Please try again.");
            } finally {
                setIsVerifying(false);
            }
            return;
        }

        // transfer, none → execute with onchain
        await executeDareByRequirement(req);
    }

    const handleVerifyDare = async () => {
        if (!currentChallenge || !activeWallet) return;

        setIsVerifying(true);
        try {
            const txHash = await onchain.submitDareOnchain(currentChallenge.content);
            if (!txHash) console.warn("Onchain tx failed for verify dare — proceeding without proof.");

            const accessToken = await getAccessToken();
            const saved = await finalizeDareSession(txHash ?? undefined, accessToken ?? undefined);
            if (!saved) { toast.error("Failed to save challenge result."); return; }

            setIsSuccess(true);
            setPendingShareText(generateDareVerifyShareText(currentChallenge.content, txHash));
        } catch (error) {
            if (error instanceof RateLimitError) {
                toast.error(error.message);
            } else {
                console.error("Dare verify failed", error);
            }
        } finally {
            setIsVerifying(false);
        }
    };

    const handleChallengeFriend = () => {
        if (!pendingTruthChallenge) return;
        setPendingShareText(generateChallengeInviteText(pendingTruthChallenge));
    };

    const handlePassTheChain = () => {
        if (!pendingDareChain) return;
        setPendingShareText(generateChainPassText(pendingDareChain));
    };

    const handleClose = () => { /* placeholder — no-op */ };

    const resetChallenge = () => {
        setCurrentChallenge(null);
        setIncomingChallenge(null);
        setIsIncomingMode(false);
        setPendingTruthChallenge(null);
        setPendingDareChain(null);
        setPendingShareText(null);
        onchain.resetTx();
    };

    // Return
    return {
        isAuthLoading,
        isSigningIn,
        isConnected,
        signIn,
        signOut,
        hasPlayedBefore,
        mode, setMode,
        category, setCategory,
        difficulty, setDifficulty,
        currentChallenge,
        isLoadingGame,
        loadingMsg,
        isAnsweringTruth, setIsAnsweringTruth,
        truthAnswer, setTruthAnswer,
        isVerifying,
        isSuccess,
        incomingChallenge,
        isIncomingMode,
        pendingTruthChallenge,
        pendingDareChain,
        pendingShareText,
        setPendingShareText,
        txHash: onchain.txHash,
        txStatus: onchain.status,
        txError: onchain.txError,
        handleStartGame,
        handleTruthSubmit,
        handleDareAction,
        handleVerifyDare,
        handleChallengeFriend,
        handlePassTheChain,
        handleClose,
        resetChallenge,
        username,
    };
}

export type GameState = ReturnType<typeof useGame>;
