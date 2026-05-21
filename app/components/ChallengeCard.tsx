import { MODE_MAP, BASESCAN_TX_URL } from "@/app/lib/constants";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import { useEffect } from "react";
import { Loader2, Search, CheckCircle, XCircle, PartyPopper, RotateCw, Shield, Target, Link2, Bird } from "lucide-react";
import { ShareDrawer } from "@/app/components/ShareDrawer";

import type { GameState } from "@/app/hooks/useGame";

interface Props {
    game: GameState;
}

function TxStatusBadge({ game }: { game: GameState }) {
    const { txStatus, txHash } = game;

    if (txStatus === "idle") return null;

    const statusConfig = {
        pending: { icon: Loader2, text: "Sending transaction...", className: "tx-pending" },
        confirming: { icon: Search, text: "Confirming on Base...", className: "tx-confirming" },
        confirmed: { icon: CheckCircle, text: "Confirmed onchain!", className: "tx-confirmed" },
        error: { icon: XCircle, text: "Transaction failed", className: "tx-error" },
    } as const;

    const config = statusConfig[txStatus as keyof typeof statusConfig];
    if (!config) return null;

    const IconComponent = config.icon;

    return (
        <div className={`tx-status-badge ${config.className}`}>
            <span className="text-sm flex items-center gap-1.5">
                <IconComponent className="w-4 h-4" />
                {config.text}
            </span>
            {txHash && txStatus === "confirmed" && (
                <a
                    href={`${BASESCAN_TX_URL}${txHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tx-hash-link"
                >
                    {`${txHash.slice(0, 6)}...${txHash.slice(-4)}`} ↗
                </a>
            )}
        </div>
    );
}

export function ChallengeCard({ game }: Props) {
    const {
        currentChallenge,
        isAnsweringTruth, setIsAnsweringTruth,
        truthAnswer, setTruthAnswer,
        isVerifying,
        isSuccess,
        mode,
        isIncomingMode,
        pendingTruthChallenge,
        pendingDareChain,
        txStatus,
        txHash,
        handleTruthSubmit,
        handleDareAction,
        handleVerifyDare,
        handleChallengeFriend,
        handlePassTheChain,
        resetChallenge,
    } = game;

    useEffect(() => {
        if (isSuccess) {
            confetti({
                particleCount: 100,
                spread: 70,
                origin: { y: 0.6 },
                colors: ['#ff7800', '#f97316', '#fbbf24', '#fff']
            });
        }
    }, [isSuccess]);

    if (!currentChallenge) return null;

    const isT = currentChallenge.type === 'TRUTH';
    const cardClass = isT ? 'truth-card' : 'dare-card';
    const headerClass = isT ? 'truth-header' : 'dare-header';
    const actionClass = isT ? 'truth-action' : 'dare-action';
    const isTxBusy = txStatus === "pending" || txStatus === "confirming";

    return (
        <main
            className="bareit-bg flex flex-col items-center p-6 pt-20 pb-[100px] relative overflow-auto min-h-screen"
        >


            <div className={`challenge-card ${cardClass} z-10 w-full max-w-[380px]`}>

                {/* SUCCESS STATE */}
                {isSuccess ? (
                    <div className="text-center py-5">
                        <motion.div 
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ type: "spring", stiffness: 260, damping: 20 }}
                            className="mb-4"
                        >
                            <PartyPopper className="w-12 h-12 mx-auto text-green-500" />
                        </motion.div>
                        <h3 className="text-[1.5rem] font-bold mb-2" style={{ color: 'var(--success-color)' }}>CHALLENGE CLEARED!</h3>
                        {mode === "SOCIAL" && !isIncomingMode && isT ? (
                            <p className="text-ref-text/60 mb-4 text-sm">XP will be awarded when your friend completes the challenge!</p>
                        ) : (
                            <p className="text-ref-text/60 mb-4">+{mode === "SOLO" || (isIncomingMode && isT) ? 100 : 50} XP added to your profile.</p>
                        )}
                        {/* Tx proof link */}
                        {txHash && (
                            <div className="mb-4">
                                <a
                                    href={`${BASESCAN_TX_URL}${txHash}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="tx-proof-link flex items-center justify-center gap-1.5"
                                >
                                    <Shield className="w-4 h-4" />
                                    View Onchain Proof ↗
                                </a>
                            </div>
                        )}
                        {mode === "SOCIAL" && !isIncomingMode && isT && pendingTruthChallenge && (
                            <motion.button whileTap={{ scale: 0.95 }} onClick={handleChallengeFriend} className="btn-action truth-action mb-3 flex items-center justify-center gap-2">
                                <Target className="w-4 h-4" />
                                Challenge a Friend
                            </motion.button>
                        )}
                        {mode === "SOCIAL" && !isIncomingMode && !isT && pendingDareChain && (
                            <motion.button whileTap={{ scale: 0.95 }} onClick={handlePassTheChain} className="btn-action dare-action mb-3 flex items-center justify-center gap-2">
                                <Link2 className="w-4 h-4" />
                                Pass the Chain
                            </motion.button>
                        )}
                        {mode === "SOCIAL" && isIncomingMode && !isT && pendingDareChain && (
                            <motion.button whileTap={{ scale: 0.95 }} onClick={handlePassTheChain} className="btn-action dare-action mb-3 flex items-center justify-center gap-2">
                                <Link2 className="w-4 h-4" />
                                Continue the Chain
                            </motion.button>
                        )}
                        <motion.button whileTap={{ scale: 0.95 }} onClick={resetChallenge} className="btn-action bg-white! text-black! flex items-center justify-center gap-2">
                            <RotateCw className="w-4 h-4" />
                            Play Again
                        </motion.button>
                    </div>
                ) : (
                    <>
                        {/* Header ribbon */}
                        <div className={`challenge-header ${headerClass}`}>
                            {currentChallenge.type} TIME
                        </div>

                        {/* Tag */}
                        <div className="mt-12 mb-6 text-center">
                            <span className="challenge-tag">
                                {currentChallenge.category}
                                <span className="text-ref-text/30 mx-1.5">•</span>
                                {currentChallenge.difficulty}
                            </span>
                            <div className="mt-2">
                                <span className={`mode-badge ${mode === 'SOCIAL' ? 'mode-badge-social' : 'mode-badge-solo'}`}>
                                    {MODE_MAP[mode]?.label}
                                </span>
                            </div>
                        </div>

                        {/* Challenge content */}
                        <div className="mb-8">
                            <h2 className="challenge-content">
                                &ldquo;{currentChallenge.content}&rdquo;
                            </h2>
                            {mode === "SOCIAL" && (
                                <p className="social-hint">
                                    {isT
                                    ? "Your answer will be sent to a friend for showdown"
                                    : "Complete this dare to start a chain"}
                                </p>
                            )}
                        </div>

                        {/* Tx Status Badge */}
                        <TxStatusBadge game={game} />

                        {/* ACTION BLOCKS */}
                        <div className="flex flex-col gap-3">

                            {isT ? (
                                /* TRUTH ACTIONS */
                                !isAnsweringTruth ? (
                                    <motion.button whileTap={{ scale: 0.95 }} onClick={() => setIsAnsweringTruth(true)} className={`btn-action ${actionClass}`}>
                                        Spill The Truth
                                    </motion.button>
                                ) : (
                                    <div className="flex flex-col gap-2">
                                        <textarea
                                            value={truthAnswer}
                                            onChange={(e) => setTruthAnswer(e.target.value)}
                                            placeholder="Be honest, we won't judge... much"
                                            aria-label="Your truth answer"
                                            aria-required="true"
                                            className="w-full p-3 rounded-xl bg-ref-bg-warm border border-ref-text/20 text-ref-text resize-none min-h-[80px]"
                                            disabled={isTxBusy}
                                        />
                                        <motion.button whileTap={{ scale: 0.95 }} onClick={handleTruthSubmit} disabled={isVerifying || isTxBusy} className={`btn-action ${actionClass} flex items-center justify-center gap-2`}>
                                            {isTxBusy ? (
                                                <><Loader2 className="w-4 h-4 animate-spin" /> Submitting onchain...</>
                                            ) : isVerifying ? (
                                                "Submitting..."
                                            ) : mode === "SOCIAL" ? (
                                                "Submit & Challenge Friend"
                                            ) : (
                                                "Submit & Post to Feed"
                                            )}
                                        </motion.button>
                                    </div>
                                )
                            ) : (
                                /* DARE ACTIONS */
                                <>
                                    <motion.button whileTap={{ scale: 0.95 }} onClick={handleDareAction} className={`btn-action ${actionClass} flex items-center justify-center gap-2`} disabled={isTxBusy || isVerifying}>
                                        {isTxBusy || isVerifying ? (
                                            <><Loader2 className="w-4 h-4 animate-spin" /> Submitting onchain...</>
                                        ) : (
                                            "1. Do The Dare"
                                        )}
                                    </motion.button>
                                    {['swap', 'follow'].includes(currentChallenge.requirement) && (
                                        <motion.button whileTap={{ scale: 0.95 }} onClick={handleVerifyDare} disabled={isVerifying || isTxBusy} className="btn-secondary border-[#8b5cf6]! text-[#7c3aed]! flex items-center justify-center gap-2">
                                            {isTxBusy ? (
                                                <><Loader2 className="w-4 h-4 animate-spin" /> Verifying onchain...</>
                                            ) : isVerifying ? (
                                                <><Search className="w-4 h-4" /> Verifying Onchain...</>
                                            ) : (
                                                <><Shield className="w-4 h-4" /> Verify My Action</>
                                            )}
                                        </motion.button>
                                    )}
                                </>
                            )}

                            {/* Run Away button */}
                            {!isAnsweringTruth && (
                                <motion.button whileTap={{ scale: 0.95 }} onClick={resetChallenge} className="btn-secondary" disabled={isTxBusy}>
                                    <span className="wiggle inline-block"><Bird className="w-4 h-4" /></span> Run Away (Coward)
                                </motion.button>
                            )}
                        </div>
                    </>
                )}
            </div>

            {/* Share Drawer */}
            <ShareDrawer 
                isOpen={!!game.pendingShareText} 
                onClose={() => game.setPendingShareText(null)} 
                shareText={game.pendingShareText || ""} 
            />
        </main>
    );
}
