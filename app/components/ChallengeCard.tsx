import { CATEGORY_MAP, DIFFICULTY_MAP } from "@/app/lib/constants";
import { FloatingEmojis } from "./FloatingEmojis";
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
        handleTruthSubmit,
        handleDareAction,
        handleVerifyDare,
        resetChallenge,
    } = game;

    if (!currentChallenge) return null;

    const isT = currentChallenge.type === 'TRUTH';
    const cardClass = isT ? 'truth-card' : 'dare-card';
    const headerClass = isT ? 'truth-header' : 'dare-header';
    const actionClass = isT ? 'truth-action' : 'dare-action';

    return (
        <main
            className="bareit-bg"
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px', position: 'relative', overflow: 'hidden' }}
        >
            <FloatingEmojis />

            <div className={`challenge-card ${cardClass}`} style={{ zIndex: 10, width: '100%', maxWidth: '380px' }}>

                {/* SUCCESS STATE */}
                {isSuccess ? (
                    <div style={{ textAlign: 'center', padding: '20px 0', animation: 'bounce 1s infinite' }}>
                        <h2 style={{ fontSize: '3rem', marginBottom: '16px' }}>🎉</h2>
                        <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#4ade80', marginBottom: '8px' }}>CHALLENGE CLEARED!</h3>
                        <p style={{ color: 'rgba(255,255,255,0.6)', marginBottom: '24px' }}>+100 XP added to your profile.</p>
                        <button onClick={resetChallenge} className="btn-action" style={{ background: '#fff', color: '#000' }}>
                            🔄 Play Again
                        </button>
                    </div>
                ) : (
                    <>
                        {/* Header ribbon */}
                        <div className={`challenge-header ${headerClass}`}>
                            <span style={{ fontSize: '1.1rem' }}>{isT ? '🗣️' : '⚡'}</span>
                            {currentChallenge.type} TIME
                            <span style={{ fontSize: '1.1rem' }}>{isT ? '🗣️' : '⚡'}</span>
                        </div>

                        {/* Tag */}
                        <div style={{ marginTop: '48px', marginBottom: '24px', textAlign: 'center' }}>
                            <span className="challenge-tag">
                                {CATEGORY_MAP[currentChallenge.category]?.emoji} {currentChallenge.category}
                                <span style={{ color: 'rgba(255,255,255,0.3)', margin: '0 6px' }}>•</span>
                                {DIFFICULTY_MAP[currentChallenge.difficulty]?.emoji} {currentChallenge.difficulty}
                            </span>
                        </div>

                        {/* Challenge content */}
                        <div style={{ marginBottom: '32px' }}>
                            <h2 className="challenge-content">
                                &ldquo;{currentChallenge.content}&rdquo;
                            </h2>
                        </div>

                        {/* ACTION BLOCKS */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>

                            {isT ? (
                                /* TRUTH ACTIONS */
                                !isAnsweringTruth ? (
                                    <button onClick={() => setIsAnsweringTruth(true)} className={`btn-action ${actionClass}`}>
                                        ✍️ Spill The Truth
                                    </button>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                        <textarea
                                            value={truthAnswer}
                                            onChange={(e) => setTruthAnswer(e.target.value)}
                                            placeholder="Be honest, we won't judge... much 😬"
                                            style={{ width: '100%', padding: '12px', borderRadius: '12px', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.2)', color: 'white', resize: 'none', minHeight: '80px' }}
                                        />
                                        <button onClick={handleTruthSubmit} disabled={isVerifying} className={`btn-action ${actionClass}`}>
                                            {isVerifying ? "Submitting..." : "🚀 Submit & Post to Feed"}
                                        </button>
                                    </div>
                                )
                            ) : (
                                /* DARE ACTIONS */
                                <>
                                    <button onClick={handleDareAction} className={`btn-action ${actionClass}`}>
                                        1. Do The Dare ⚡
                                    </button>
                                    {!['none', 'cast'].includes(currentChallenge.requirement) && (
                                        <button onClick={handleVerifyDare} disabled={isVerifying} className="btn-secondary" style={{ border: '1px solid #8b5cf6', color: '#c4b5fd' }}>
                                            {isVerifying ? "Verifying Onchain 🔍..." : "2. Verify My Action 🛡️"}
                                        </button>
                                    )}
                                </>
                            )}

                            {/* Run Away button */}
                            {!isAnsweringTruth && (
                                <button onClick={resetChallenge} className="btn-secondary">
                                    <span className="wiggle" style={{ display: 'inline-block' }}>🐔</span> Run Away (Coward)
                                </button>
                            )}
                        </div>
                    </>
                )}
            </div>
        </main>
    );
}
