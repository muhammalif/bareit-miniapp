import { Target, Link2 } from "lucide-react";
import type { GameState } from "@/app/hooks/useGame";

interface Props {
    game: GameState;
}

export function IncomingChallengeScreen({ game }: Props) {
    const {
        incomingChallenge,
        currentChallenge,
        isAnsweringTruth,
        setIsAnsweringTruth,
        truthAnswer,
        setTruthAnswer,
        isVerifying,
        handleTruthSubmit,
        handleDareAction,
        handleVerifyDare,
        resetChallenge,
    } = game;

    if (!incomingChallenge || !currentChallenge) return null;

    const isTruth = incomingChallenge.session_type === "truth_showdown";

    return (
        <main className="bareit-bg flex flex-col items-center p-6 pt-20 pb-[100px] relative overflow-auto min-h-screen">
            <div className="challenge-card z-10 w-full max-w-[380px]">
                <div className="mb-6 text-center">
                    {isTruth ? (
                        <h2 className="text-[1.2rem] font-bold flex items-center justify-center gap-2">
                            <Target className="w-5 h-5 text-orange-500" />
                            @{incomingChallenge.challenger_username || "someone"} challenged you!
                        </h2>
                    ) : (
                        <h2 className="text-[1.2rem] font-bold flex items-center justify-center gap-2">
                            <Link2 className="w-5 h-5 text-purple-500" />
                            @{incomingChallenge.challenger_username || "someone"} passed the chain! (Chain #{incomingChallenge.chain_depth + 1})
                        </h2>
                    )}
                </div>

                <div className="mb-6">
                    <h3 className="challenge-content">&ldquo;{currentChallenge.content}&rdquo;</h3>
                </div>

                {isTruth ? (
                    <div className="flex flex-col gap-3">
                        {!isAnsweringTruth ? (
                            <button onClick={() => setIsAnsweringTruth(true)} className="btn-action truth-action">
                                Answer This Truth
                            </button>
                        ) : (
                            <>
                                <textarea
                                    value={truthAnswer}
                                    onChange={(e) => setTruthAnswer(e.target.value)}
                                    placeholder="Your answer..."
                                    aria-label="Your truth answer"
                                    className="w-full p-3 rounded-xl bg-ref-bg-warm border border-ref-text/20 text-ref-text resize-none min-h-[80px]"
                                />
                                <button onClick={handleTruthSubmit} disabled={isVerifying} className="btn-action truth-action">
                                    {isVerifying ? "Submitting..." : "Submit Showdown"}
                                </button>
                            </>
                        )}
                    </div>
                ) : (
                    <div className="flex flex-col gap-3">
                        <button onClick={handleDareAction} className="btn-action dare-action">
                            1. Do The Dare
                        </button>
                        {!['none', 'cast'].includes(currentChallenge.requirement) && (
                            <button onClick={handleVerifyDare} disabled={isVerifying} className="btn-secondary border-[#8b5cf6]! text-[#7c3aed]!">
                                {isVerifying ? "Verifying..." : "2. Verify My Action"}
                            </button>
                        )}
                    </div>
                )}

                {!isAnsweringTruth && (
                    <button onClick={resetChallenge} className="btn-secondary mt-3">
                        Skip
                    </button>
                )}
            </div>
        </main>
    );
}
