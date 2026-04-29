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
import { ChallengeSession } from "@/app/lib/types";
import { DEEP_LINK_BASE, LOADING_MESSAGES, XP_CHALLENGER, XP_TARGET, BASESCAN_TX_URL } from "@/app/lib/constants";

/**
 * useGame — Core game logic hook
 *
 * Phase 2 Migration:
 * - Removed legacy mini-app SDK auth and action helpers
 * - Replaced with wallet-based auth and standard browser actions
 * - Added: useAuth() hook for SIWE-based authentication
 *
 * Phase 4 TODO:
 * - All `authData.user.fid` references need to migrate to `authData.user.address`
 * - DB queries using `fid` need to be updated to use `address`
 */

export function useGame(incomingChallengeId?: string | null) {
    const { authData, isAuthLoading, isSigningIn, isConnected, address, signIn } = useAuth();
    const onchain = useOnchainSubmit();
    const activeWallet = authData?.user?.address ?? address;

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

    // --- Share state (Phase 3: will be replaced by Share Drawer) ---
    const [pendingShareText, setPendingShareText] = useState<string | null>(null);

    // --- EFFECT: Loading message cycle ---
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

    // --- HANDLERS ---

    const handleStartGame = async () => {
        if (!activeWallet || !isConnected) {
            toast("Connect your wallet to play!", { icon: "👛" });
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
        if (!currentChallenge || !activeWallet) return;

        const userAddress = activeWallet;

        setIsVerifying(true);
        try {
            const profileReady = await ensureProfileExists(
                userAddress,
                address ? `${address.slice(0, 6)}...${address.slice(-4)}` : "degen",
                undefined,
                undefined
            );
            if (!profileReady) {
                toast.error("Failed to register profile. Please try again.");
                return;
            }

            // ⭐ Submit Truth onchain → get tx hash
            const txHash = await onchain.submitTruthOnchain(0, truthAnswer.trim());
            if (!txHash) {
                console.warn("Onchain tx failed — proceeding without proof. Contract may not be deployed on this chain yet.");
            }

            if (isIncomingMode && incomingChallenge?.session_type === "truth_showdown") {
                const completed = await completeTruthChallenge(incomingChallenge.id, {
                    targetWallet: userAddress,
                    targetUsername: address ? `${address.slice(0, 6)}...${address.slice(-4)}` : undefined,
                    targetAnswer: truthAnswer.trim(),
                    proofTxHash: txHash ?? undefined,
                });
                if (!completed) {
                    toast.error("Failed to submit challenge response.");
                    return;
                }
                setIsSuccess(true);
                // Phase 3 TODO: Replace with Share Drawer
                setPendingShareText(
                    txHash
                        ? `⚔️ Truth Showdown!\n\nQ: ${currentChallenge.content}\n${completed.challenger_username || "challenger"}: ${completed.challenger_answer}\n${completed.target_username || "friend"}: ${completed.target_answer}\n\n🔗 Proof: ${BASESCAN_TX_URL}${txHash}\n\nPlayed on ${DEEP_LINK_BASE}`
                        : `⚔️ Truth Showdown!\n\nQ: ${currentChallenge.content}\n${completed.challenger_username || "challenger"}: ${completed.challenger_answer}\n${completed.target_username || "friend"}: ${completed.target_answer}\n\nPlayed on ${DEEP_LINK_BASE}`
                );
                return;
            }

            if (mode === "SOCIAL") {
                const session = await createTruthChallenge({
                    contentId: currentChallenge.id,
                    category: currentChallenge.category,
                    difficulty: currentChallenge.difficulty,
                    challengerWallet: userAddress,
                    challengerUsername: address ? `${address.slice(0, 6)}...${address.slice(-4)}` : undefined,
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
                wallet: userAddress,
                username: address ? `${address.slice(0, 6)}...${address.slice(-4)}` : undefined,
                answer: truthAnswer.trim(),
                xpChallenger: XP_TARGET,
                proofTxHash: txHash ?? undefined,
            });

            setIsSuccess(true);
            // Phase 3 TODO: Replace with Share Drawer
            setPendingShareText(
                txHash
                    ? `Spilling the TRUTH on BareIt 🎭\n\nQ: ${currentChallenge.content}\nA: ${truthAnswer}\n\n🔗 Proof: ${BASESCAN_TX_URL}${txHash}\n\nDare to play? ${DEEP_LINK_BASE}`
                    : `Spilling the TRUTH on BareIt 🎭\n\nQ: ${currentChallenge.content}\nA: ${truthAnswer}\n\nDare to play? ${DEEP_LINK_BASE}`
            );
        } catch (error) {
            console.error("Truth submit failed", error);
        } finally {
            setIsVerifying(false);
        }
    };

    const finalizeDareSession = async (txHash?: string): Promise<boolean> => {
        if (!currentChallenge || !activeWallet) return false;

        const userAddress = activeWallet;

        const profileReady = await ensureProfileExists(
            userAddress,
            address ? `${address.slice(0, 6)}...${address.slice(-4)}` : "degen",
            undefined,
            undefined
        );
        if (!profileReady) {
            toast.error("Failed to register profile. Please try again.");
            return false;
        }

        if (mode === "SOLO") {
            const session = await createSoloSession({
                contentId: currentChallenge.id,
                category: currentChallenge.category,
                difficulty: currentChallenge.difficulty,
                wallet: userAddress,
                username: address ? `${address.slice(0, 6)}...${address.slice(-4)}` : undefined,
                xpChallenger: XP_TARGET,
                proofTxHash: txHash,
            });
            return !!session;
        }

        if (isIncomingMode && incomingChallenge?.session_type === "dare_chain") {
            const child = await createDareChainEntry({
                contentId: currentChallenge.id,
                category: currentChallenge.category,
                difficulty: currentChallenge.difficulty,
                challengerWallet: userAddress,
                challengerUsername: address ? `${address.slice(0, 6)}...${address.slice(-4)}` : undefined,
                chainRootId: incomingChallenge.chain_root_id || incomingChallenge.id,
                parentId: incomingChallenge.id,
                chainDepth: (incomingChallenge.chain_depth || 1) + 1,
                xpChallenger: XP_CHALLENGER,
                xpTarget: XP_TARGET,
                proofTxHash: txHash,
            });
            if (child) setPendingDareChain(child);
            return !!child;
        }

        const root = await createDareChainEntry({
            contentId: currentChallenge.id,
            category: currentChallenge.category,
            difficulty: currentChallenge.difficulty,
            challengerWallet: userAddress,
            challengerUsername: address ? `${address.slice(0, 6)}...${address.slice(-4)}` : undefined,
            chainDepth: 1,
            xpChallenger: XP_CHALLENGER,
            xpTarget: XP_TARGET,
            proofTxHash: txHash,
        });
        if (root) setPendingDareChain(root);
        return !!root;
    };

    const handleDareAction = async () => {
        if (!currentChallenge || !activeWallet) return;
        const req = currentChallenge.requirement;

        switch (req) {
            case "swap":
                // Open the swap page in a new browser tab
                window.open("https://app.uniswap.org/swap?chain=base", "_blank");
                break;

            case "cast": {
                setIsVerifying(true);
                try {
                    const txHashCast = await onchain.submitDareOnchain(0, currentChallenge.content);
                    if (!txHashCast) {
                        console.warn("Onchain tx failed for cast dare — proceeding without proof.");
                    }
                    const saved = await finalizeDareSession(txHashCast ?? undefined);
                    if (!saved) {
                        toast.error("Failed to save challenge result.");
                        return;
                    }
                    setIsSuccess(true);
                    // Phase 3 TODO: Replace with Share Drawer
                    setPendingShareText(
                        txHashCast
                            ? `Doing a DARE on BareIt ⚡\n\n"${currentChallenge.content}"\n\n#BaseWarrior\n\n🔗 Proof: ${BASESCAN_TX_URL}${txHashCast}`
                            : `Doing a DARE on BareIt ⚡\n\n"${currentChallenge.content}"\n\n#BaseWarrior`
                    );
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
                        const saved = await finalizeDareSession();
                        if (!saved) {
                            toast.error("Failed to save challenge result.");
                            return;
                        }
                        setIsSuccess(true);
                        break;
                    }
                    if (!txHashMint) {
                        console.warn("Mint tx failed — proceeding without proof.");
                    }
                    const saved = await finalizeDareSession(txHashMint ?? undefined);
                    if (!saved) {
                        toast.error("Failed to save challenge result.");
                        return;
                    }
                    setIsSuccess(true);
                    // Phase 3 TODO: Replace with Share Drawer
                    setPendingShareText(
                        txHashMint
                            ? `I just minted the "BareIt Coward" NFT on Base. I couldn't handle the truth. 🐔\n\n🔗 Proof: ${BASESCAN_TX_URL}${txHashMint}\n\nDare to play? ${DEEP_LINK_BASE}`
                            : `I just minted the "BareIt Coward" NFT on Base. I couldn't handle the truth. 🐔\n\nDare to play? ${DEEP_LINK_BASE}`
                    );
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
                    const saved = await finalizeDareSession(txHashTransfer ?? undefined);
                    if (!saved) {
                        toast.error("Failed to save challenge result.");
                        return;
                    }
                    setIsSuccess(true);
                    // Phase 3 TODO: Replace with Share Drawer
                    setPendingShareText(
                        txHashTransfer
                            ? `Doing a DARE on BareIt ⚡\n\n"${currentChallenge.content}"\n\n#BaseWarrior\n\n🔗 Proof: ${BASESCAN_TX_URL}${txHashTransfer}`
                            : `Doing a DARE on BareIt ⚡\n\n"${currentChallenge.content}"\n\n#BaseWarrior`
                    );
                } catch (err) {
                    console.error("Dare transfer failed:", err);
                    toast.error("Something went wrong with the transfer. Please try again.");
                } finally {
                    setIsVerifying(false);
                }
                break;
            }

            case "follow":
                // Open the follow target in a new browser tab
                window.open("https://warpcast.com/jessepollak", "_blank");
                break;

            case "none": {
                setIsVerifying(true);
                try {
                    const txHashNone = await onchain.submitDareOnchain(0, currentChallenge.content);
                    if (!txHashNone) {
                        console.warn("Onchain tx failed for none dare — proceeding without proof.");
                    }
                    const saved = await finalizeDareSession(txHashNone ?? undefined);
                    if (!saved) {
                        toast.error("Failed to save challenge result.");
                        return;
                    }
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
        if (!currentChallenge || !activeWallet) return;

        setIsVerifying(true);
        try {
            const txHash = await onchain.submitDareOnchain(
                0,
                currentChallenge.content
            );
            if (!txHash) {
                console.warn("Onchain tx failed for verify dare — proceeding without proof.");
            }

            const saved = await finalizeDareSession(txHash ?? undefined);
            if (!saved) {
                toast.error("Failed to save challenge result.");
                return;
            }
            setIsSuccess(true);
            // Phase 3 TODO: Replace with Share Drawer
            setPendingShareText(
                txHash
                    ? `Just cleared an insane DARE on BareIt: "${currentChallenge.content}" ⚡\n\n🔗 Proof: ${BASESCAN_TX_URL}${txHash}\n\nVerified on Base 🛡️`
                    : `Just cleared an insane DARE on BareIt: "${currentChallenge.content}" ⚡\n\nVerified on Base 🛡️`
            );
        } catch (error) {
            console.error("Dare verify failed", error);
        } finally {
            setIsVerifying(false);
        }
    };

    const handleChallengeFriend = async () => {
        if (!pendingTruthChallenge) return;
        const link = `${DEEP_LINK_BASE}?challenge=${pendingTruthChallenge.id}`;
        // Phase 3 TODO: Replace with Share Drawer (Viral Invite mode)
        setPendingShareText(`🎯 I answered this truth. Can you handle the same one?\n\n${link}`);
    };

    const handlePassTheChain = async () => {
        if (!pendingDareChain) return;
        const link = `${DEEP_LINK_BASE}?challenge=${pendingDareChain.id}`;
        // Phase 3 TODO: Replace with Share Drawer (Viral Invite mode)
        setPendingShareText(`🔗 You're next in my dare chain. Keep it going!\n\n${link}`);
    };

    const handleClose = () => {
        // Standard web app flow does not need a close action here
        // Could navigate home or close modal in the future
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

    const resetChallenge = () => {
        setCurrentChallenge(null);
        setIncomingChallenge(null);
        setIsIncomingMode(false);
        setPendingTruthChallenge(null);
        setPendingDareChain(null);
        setPendingShareText(null);
        onchain.resetTx();
    };

    const username = address
        ? `${address.slice(0, 6)}...${address.slice(-4)}`
        : "degen";

    return {
        // Auth
        isAuthLoading,
        isSigningIn,
        isConnected,
        signIn,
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
        // Share state (Phase 3: will be consumed by Share Drawer)
        pendingShareText,
        setPendingShareText,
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
