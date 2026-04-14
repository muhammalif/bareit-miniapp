"use client";

import { useState, useEffect } from "react";
import sdk from "@farcaster/miniapp-sdk";
import toast from "react-hot-toast";
import { useMiniApp } from "@/app/providers/MiniAppProvider";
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
import { AuthResponse, ChallengeSession } from "@/app/lib/types";
import { DEEP_LINK_BASE, LOADING_MESSAGES, XP_CHALLENGER, XP_TARGET, BASESCAN_TX_URL } from "@/app/lib/constants";

export function useGame(incomingChallengeId?: string | null) {
    const { context, isReady } = useMiniApp();
    const onchain = useOnchainSubmit();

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
    const [incomingChallenge, setIncomingChallenge] = useState<ChallengeSession | null>(null);
    const [isIncomingMode, setIsIncomingMode] = useState(false);
    const [pendingTruthChallenge, setPendingTruthChallenge] = useState<ChallengeSession | null>(null);
    const [pendingDareChain, setPendingDareChain] = useState<ChallengeSession | null>(null);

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

    useEffect(() => {
        if (!incomingChallengeId || !authData?.success) return;
        void loadIncomingChallenge(incomingChallengeId);
    }, [incomingChallengeId, authData?.success]);

    // --- HANDLERS ---

    const handleStartGame = async () => {
        if (!authData?.success) {
            toast("Wait a moment, verifying your Farcaster account!", { icon: "⏳" });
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
            } else {
                toast.error("This combination is empty in the database. Try changing the difficulty or category, bro!");
            }
        } catch (error) {
            console.error("Error:", error);
            toast.error("Failed to connect database. Please try again later.");
        } finally {
            setIsLoadingGame(false);
        }
    };

    const handleTruthSubmit = async () => {
        if (!truthAnswer.trim()) {
            toast.error("Bro, don't leave it blank! Scared? 🐔");
            return;
        }
        if (!currentChallenge) return;
        if (!authData?.user?.fid) return;

        setIsVerifying(true);
        try {
            await ensureProfileExists(
                authData.user.fid,
                context?.user?.username || "degen",
                context?.user?.displayName,
                context?.user?.pfpUrl
            );

            // ⭐ Submit Truth onchain → get tx hash
            const txHash = await onchain.submitTruthOnchain(authData.user.fid, truthAnswer.trim());
            if (!txHash) {
                console.warn("Onchain tx failed — proceeding without proof. Contract may not be deployed on this chain yet.");
            }

            if (isIncomingMode && incomingChallenge?.session_type === "truth_showdown") {
                const completed = await completeTruthChallenge(incomingChallenge.id, {
                    targetFid: authData.user.fid,
                    targetUsername: context?.user?.username,
                    targetAnswer: truthAnswer.trim(),
                    proofTxHash: txHash ?? undefined,
                });
                if (!completed) {
                    toast.error("Failed to submit challenge response.");
                    return;
                }
                setIsSuccess(true);
                await sdk.actions.composeCast({
                    text: txHash 
                        ? `⚔️ Truth Showdown!\n\nQ: ${currentChallenge.content}\n@${completed.challenger_username || "challenger"}: ${completed.challenger_answer}\n@${completed.target_username || "friend"}: ${completed.target_answer}\n\n🔗 Proof: ${BASESCAN_TX_URL}${txHash}\n\nPlayed on ${DEEP_LINK_BASE}`
                        : `⚔️ Truth Showdown!\n\nQ: ${currentChallenge.content}\n@${completed.challenger_username || "challenger"}: ${completed.challenger_answer}\n@${completed.target_username || "friend"}: ${completed.target_answer}\n\nPlayed on ${DEEP_LINK_BASE}`,
                });
                return;
            }

            if (mode === "SOCIAL") {
                const session = await createTruthChallenge({
                    contentId: currentChallenge.id,
                    category: currentChallenge.category,
                    difficulty: currentChallenge.difficulty,
                    challengerFid: authData.user.fid,
                    challengerUsername: context?.user?.username,
                    challengerAnswer: truthAnswer.trim(),
                    xpChallenger: XP_CHALLENGER,
                    xpTarget: XP_TARGET,
                    proofTxHash: txHash ?? undefined,
                });
                if (!session) {
                    toast.error("Failed to create social truth session.");
                    return;
                }
                setPendingTruthChallenge(session);
                setIsSuccess(true);
                return;
            }

            // SOLO MODE
            await createSoloSession({
                contentId: currentChallenge.id,
                category: currentChallenge.category,
                difficulty: currentChallenge.difficulty,
                fid: authData.user.fid,
                username: context?.user?.username,
                answer: truthAnswer.trim(),
                xpChallenger: XP_TARGET,
                proofTxHash: txHash ?? undefined,
            });

            setIsSuccess(true);
            await sdk.actions.composeCast({
                text: txHash
                    ? `Spilling the TRUTH on BareIt 🎭\n\nQ: ${currentChallenge.content}\nA: ${truthAnswer}\n\n🔗 Proof: ${BASESCAN_TX_URL}${txHash}\n\nDare to play? ${DEEP_LINK_BASE}`
                    : `Spilling the TRUTH on BareIt 🎭\n\nQ: ${currentChallenge.content}\nA: ${truthAnswer}\n\nDare to play? ${DEEP_LINK_BASE}`,
            });
        } catch (error) {
            console.error("Cast failed", error);
        } finally {
            setIsVerifying(false);
        }
    };

    const finalizeDareSession = async (txHash?: string) => {
        if (!currentChallenge || !authData?.user?.fid) return;

        await ensureProfileExists(
            authData.user.fid,
            context?.user?.username || "degen",
            context?.user?.displayName,
            context?.user?.pfpUrl
        );

        if (mode === "SOLO") {
            await createSoloSession({
                contentId: currentChallenge.id,
                category: currentChallenge.category,
                difficulty: currentChallenge.difficulty,
                fid: authData.user.fid,
                username: context?.user?.username,
                xpChallenger: XP_TARGET,
                proofTxHash: txHash,
            });
            return;
        }

        if (isIncomingMode && incomingChallenge?.session_type === "dare_chain") {
            const child = await createDareChainEntry({
                contentId: currentChallenge.id,
                category: currentChallenge.category,
                difficulty: currentChallenge.difficulty,
                challengerFid: authData.user.fid,
                challengerUsername: context?.user?.username,
                chainRootId: incomingChallenge.chain_root_id || incomingChallenge.id,
                parentId: incomingChallenge.id,
                chainDepth: (incomingChallenge.chain_depth || 1) + 1,
                xpChallenger: XP_CHALLENGER,
                xpTarget: XP_TARGET,
                proofTxHash: txHash,
            });
            if (child) setPendingDareChain(child);
            return;
        }

        const root = await createDareChainEntry({
            contentId: currentChallenge.id,
            category: currentChallenge.category,
            difficulty: currentChallenge.difficulty,
            challengerFid: authData.user.fid,
            challengerUsername: context?.user?.username,
            chainDepth: 1,
            xpChallenger: XP_CHALLENGER,
            xpTarget: XP_TARGET,
            proofTxHash: txHash,
        });
        if (root) setPendingDareChain(root);
    };

    const handleDareAction = async () => {
        if (!currentChallenge || !authData?.user?.fid) return;
        const req = currentChallenge.requirement;
        const fid = authData.user.fid;

        switch (req) {
            case "swap":
                sdk.actions.openUrl("https://app.uniswap.org/swap?chain=base");
                break;

            case "cast": {
                setIsVerifying(true);
                try {
                    const txHashCast = await onchain.submitDareOnchain(fid, currentChallenge.content);
                    if (!txHashCast) {
                        console.warn("Onchain tx failed for cast dare — proceeding without proof.");
                    }
                    await finalizeDareSession(txHashCast ?? undefined);
                    setIsSuccess(true);
                    await sdk.actions.composeCast({
                        text: txHashCast
                            ? `Doing a DARE on BareIt ⚡\n\n"${currentChallenge.content}"\n\n#BaseWarrior\n\n🔗 Proof: ${BASESCAN_TX_URL}${txHashCast}`
                            : `Doing a DARE on BareIt ⚡\n\n"${currentChallenge.content}"\n\n#BaseWarrior`,
                    });
                } catch (err) {
                    console.error("Dare cast failed:", err);
                    toast.error("Something went wrong. Please try again.");
                } finally {
                    setIsVerifying(false);
                }
                break;
            }

            case "mint": {
                setIsVerifying(true);
                try {
                    const txHashMint = await onchain.submitMintCowardOnchain();
                    if (txHashMint === "ALREADY_MINTED") {
                        // User already owns it! Auto-complete the dare for free.
                        await finalizeDareSession();
                        setIsSuccess(true);
                        break;
                    }
                    if (!txHashMint) {
                        console.warn("Mint tx failed — proceeding without proof.");
                    }
                    await finalizeDareSession(txHashMint ?? undefined);
                    setIsSuccess(true);
                    await sdk.actions.composeCast({
                        text: txHashMint
                            ? `I just minted the "BareIt Coward" NFT on Base. I couldn't handle the truth. 🐔\n\n🔗 Proof: ${BASESCAN_TX_URL}${txHashMint}\n\nDare to play? ${DEEP_LINK_BASE}`
                            : `I just minted the "BareIt Coward" NFT on Base. I couldn't handle the truth. 🐔\n\nDare to play? ${DEEP_LINK_BASE}`,
                    });
                } catch (err) {
                    console.error("Dare mint failed:", err);
                    toast.error("Something went wrong with the mint. Please try again.");
                } finally {
                    setIsVerifying(false);
                }
                break;
            }

            case "transfer": {
                setIsVerifying(true);
                try {
                    const txHashTransfer = await onchain.submitTransferOnchain();
                    if (!txHashTransfer) {
                        console.warn("Transfer tx failed — proceeding without proof.");
                    }
                    await finalizeDareSession(txHashTransfer ?? undefined);
                    setIsSuccess(true);
                    await sdk.actions.composeCast({
                        text: txHashTransfer
                            ? `Doing a DARE on BareIt ⚡\n\n"${currentChallenge.content}"\n\n#BaseWarrior\n\n🔗 Proof: ${BASESCAN_TX_URL}${txHashTransfer}`
                            : `Doing a DARE on BareIt ⚡\n\n"${currentChallenge.content}"\n\n#BaseWarrior`,
                    });
                } catch (err) {
                    console.error("Dare transfer failed:", err);
                    toast.error("Something went wrong with the transfer. Please try again.");
                } finally {
                    setIsVerifying(false);
                }
                break;
            }

            case "follow":
                sdk.actions.openUrl("https://warpcast.com/jessepollak");
                break;

            case "none": {
                setIsVerifying(true);
                try {
                    const txHashNone = await onchain.submitDareOnchain(fid, currentChallenge.content);
                    if (!txHashNone) {
                        console.warn("Onchain tx failed for none dare — proceeding without proof.");
                    }
                    await finalizeDareSession(txHashNone ?? undefined);
                    setIsSuccess(true);
                } catch (err) {
                    console.error("Dare none failed:", err);
                    toast.error("Failed to save challenge result. Please try again.");
                } finally {
                    setIsVerifying(false);
                }
                break;
            }

            default:
                toast("Get your wallet ready! Onchain action coming soon.", { icon: "👛" });
                break;
        }
    };

    const handleVerifyDare = async () => {
        if (!currentChallenge || !authData?.user?.fid) return;

        setIsVerifying(true);
        try {
            // ⭐ Submit Dare onchain → get tx hash
            const txHash = await onchain.submitDareOnchain(
                authData.user.fid,
                currentChallenge.content
            );
            if (!txHash) {
                console.warn("Onchain tx failed for verify dare — proceeding without proof.");
            }

            await finalizeDareSession(txHash ?? undefined);
            setIsSuccess(true);
            sdk.actions.composeCast({
                text: txHash
                    ? `Just cleared an insane DARE on BareIt: "${currentChallenge.content}" ⚡\n\n🔗 Proof: ${BASESCAN_TX_URL}${txHash}\n\nVerified on Base 🛡️`
                    : `Just cleared an insane DARE on BareIt: "${currentChallenge.content}" ⚡\n\nVerified on Base 🛡️`,
            });
        } catch (error) {
            console.error("Dare verify failed", error);
        } finally {
            setIsVerifying(false);
        }
    };

    const handleChallengeFriend = async () => {
        if (!pendingTruthChallenge) return;
        try {
            const link = `${DEEP_LINK_BASE}?challenge=${pendingTruthChallenge.id}`;
            await sdk.actions.composeCast({
                text: `🎯 I answered this truth. Can you handle the same one?\n\n${link}`,
            });
        } catch (error) {
            console.error("Failed to compose challenge cast", error);
        }
    };

    const handlePassTheChain = async () => {
        if (!pendingDareChain) return;
        try {
            const link = `${DEEP_LINK_BASE}?challenge=${pendingDareChain.id}`;
            await sdk.actions.composeCast({
                text: `🔗 You're next in my dare chain. Keep it going!\n\n${link}`,
            });
        } catch (error) {
            console.error("Failed to compose chain cast", error);
        }
    };

    const loadIncomingChallenge = async (challengeId: string) => {
        const session = await fetchChallenge(challengeId);
        if (!session) return;
        if (session.status === "EXPIRED") {
            toast.error("This challenge has expired.");
            return;
        }
        if (session.session_type === "truth_showdown" && session.status === "COMPLETED") {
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

        if (!session.content_id) {
            toast.error("Invalid challenge content.");
            return;
        }

        if (session.session_type === "truth_showdown") {
            const truth = await fetchChallengeContentById(session.content_id);
            if (!truth) {
                toast.error("Challenge content not found.");
                return;
            }
            setCurrentChallenge(truth);
            return;
        }

        const newDare = await fetchRandomChallenge(
            "SOCIAL",
            session.difficulty as ChallengeDifficulty,
            session.category as ChallengeCategory,
            "DARE"
        );
        if (!newDare) {
            toast.error("No follow-up dare found for this chain.");
            return;
        }
        setCurrentChallenge(newDare);
    };

    const handleClose = () => {
        sdk.actions.close();
    };

    const resetChallenge = () => {
        setCurrentChallenge(null);
        setIncomingChallenge(null);
        setIsIncomingMode(false);
        setPendingTruthChallenge(null);
        setPendingDareChain(null);
        onchain.resetTx();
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
        incomingChallenge,
        isIncomingMode,
        pendingTruthChallenge,
        pendingDareChain,
        // Onchain state
        txHash: onchain.txHash,
        txStatus: onchain.status,
        txError: onchain.txError,
        // Handlers
        handleStartGame,
        handleTruthSubmit,
        handleDareAction,
        handleVerifyDare,
        handleChallengeFriend,
        handlePassTheChain,
        handleClose,
        resetChallenge,
        // User
        username,
    };
}

export type GameState = ReturnType<typeof useGame>;
