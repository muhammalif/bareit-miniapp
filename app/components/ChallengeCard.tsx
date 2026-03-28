import { CATEGORY_MAP, DIFFICULTY_MAP, MODE_MAP } from "@/app/lib/constants";

import type { GameState } from "@/app/hooks/useGame";

interface Props {
    game: GameState;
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
        handleTruthSubmit,
        handleDareAction,
        handleVerifyDare,
        handleChallengeFriend,
        handlePassTheChain,
        resetChallenge,
    } = game;

    if (!currentChallenge) return null;

    const isT = currentChallenge.type === 'TRUTH';
    const cardClass = isT ? 'truth-card' : 'dare-card';
    const headerClass = isT ? 'truth-header' : 'dare-header';
    const actionClass = isT ? 'truth-action' : 'dare-action';

    return (
        <main
            className="bareit-bg flex flex-col items-center p-6 pt-20 pb-[100px] relative overflow-auto min-h-screen"
        >


            <div className={`challenge-card ${cardClass} z-10 w-full max-w-[380px]`}>

                {/* SUCCESS STATE */}
                {isSuccess ? (
                    <div className="text-center py-5 animate-bounce">
                        <h2 className="text-[3rem] mb-4">🎉</h2>
                        {/* /harden: use semantic color token instead of hardcoded hex */}
                        <h3 className="text-[1.5rem] font-bold mb-2" style={{ color: 'var(--success-color)' }}>CHALLENGE CLEARED!</h3>
                        {mode === "SOCIAL" && !isIncomingMode && isT ? (
                            <p className="text-ref-text/60 mb-6 text-sm">🎯 XP will be awarded when your friend completes the challenge!</p>
                        ) : (
                            <p className="text-ref-text/60 mb-6">+{mode === "SOLO" || (isIncomingMode && isT) ? 100 : 50} XP added to your profile.</p>
                        )}
                        {mode === "SOCIAL" && !isIncomingMode && isT && pendingTruthChallenge && (
                            <button onClick={handleChallengeFriend} className="btn-action truth-action mb-3">
                                🎯 Challenge a Friend
                            </button>
                        )}
                        {mode === "SOCIAL" && !isIncomingMode && !isT && pendingDareChain && (
                            <button onClick={handlePassTheChain} className="btn-action dare-action mb-3">
                                🔗 Pass the Chain
                            </button>
                        )}
                        {mode === "SOCIAL" && isIncomingMode && !isT && pendingDareChain && (
                            <button onClick={handlePassTheChain} className="btn-action dare-action mb-3">
                                🔗 Continue the Chain
                            </button>
                        )}
                        <button onClick={resetChallenge} className="btn-action bg-white! text-black!">
                            🔄 Play Again
                        </button>
                    </div>
                ) : (
                    <>
                        {/* Header ribbon */}
                        <div className={`challenge-header ${headerClass}`}>
                            <span className="text-[1.1rem]">{isT ? '🗣️' : '⚡'}</span>
                            {currentChallenge.type} TIME
                            <span className="text-[1.1rem]">{isT ? '🗣️' : '⚡'}</span>
                        </div>

                        {/* Tag */}
                        <div className="mt-12 mb-6 text-center">
                            <span className="challenge-tag">
                                {CATEGORY_MAP[currentChallenge.category]?.emoji} {currentChallenge.category}
                                <span className="text-ref-text/30 mx-1.5">•</span>
                                {DIFFICULTY_MAP[currentChallenge.difficulty]?.emoji} {currentChallenge.difficulty}
                            </span>
                            <div className="mt-2">
                                <span className={`mode-badge ${mode === 'SOCIAL' ? 'mode-badge-social' : 'mode-badge-solo'}`}>
                                    {MODE_MAP[mode]?.emoji} {MODE_MAP[mode]?.label}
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
                                        ? "⚔️ Your answer will be sent to a friend for showdown"
                                        : "🔗 Complete this dare to start a chain"}
                                </p>
                            )}
                        </div>

                        {/* ACTION BLOCKS */}
                        <div className="flex flex-col gap-3">

                            {isT ? (
                                /* TRUTH ACTIONS */
                                !isAnsweringTruth ? (
                                    <button onClick={() => setIsAnsweringTruth(true)} className={`btn-action ${actionClass}`}>
                                        Spill The Truth
                                    </button>
                                ) : (
                                    <div className="flex flex-col gap-2">
                                        {/* /harden H-4: aria-label ensures screen readers can identify field purpose */}
                                        <textarea
                                            value={truthAnswer}
                                            onChange={(e) => setTruthAnswer(e.target.value)}
                                            placeholder="Be honest, we won't judge... much 😬"
                                            aria-label="Your truth answer"
                                            aria-required="true"
                                            className="w-full p-3 rounded-xl bg-ref-bg-warm border border-ref-text/20 text-ref-text resize-none min-h-[80px]"
                                        />
                                        <button onClick={handleTruthSubmit} disabled={isVerifying} className={`btn-action ${actionClass}`}>
                                            {isVerifying
                                                ? "Submitting..."
                                                : mode === "SOCIAL"
                                                    ? "Submit & Challenge Friend"
                                                    : "Submit & Post to Feed"}
                                        </button>
                                    </div>
                                )
                            ) : (
                                /* DARE ACTIONS */
                                <>
                                    <button onClick={handleDareAction} className={`btn-action ${actionClass}`}>
                                        1. Do The Dare
                                    </button>
                                    {!['none', 'cast'].includes(currentChallenge.requirement) && (
                                        <button onClick={handleVerifyDare} disabled={isVerifying} className="btn-secondary border-[#8b5cf6]! text-[#7c3aed]!">
                                            {isVerifying ? "Verifying Onchain 🔍..." : "2. Verify My Action 🛡️"}
                                        </button>
                                    )}
                                </>
                            )}

                            {/* Run Away button */}
                            {!isAnsweringTruth && (
                                <button onClick={resetChallenge} className="btn-secondary">
                                    <span className="wiggle inline-block">🐔</span> Run Away (Coward)
                                </button>
                            )}
                        </div>
                    </>
                )}
            </div>
        </main>
    );
}
