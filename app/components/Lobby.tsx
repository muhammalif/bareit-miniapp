"use client";

import { useState, useEffect } from "react";
import { CATEGORY_MAP, DIFFICULTY_MAP } from "@/app/lib/constants";
import { ChallengeCategory, ChallengeDifficulty } from "@/app/lib/queries";
import type { GameState } from "@/app/hooks/useGame";
import { ChevronLeft } from "lucide-react";

type LobbyStep = 'fork' | 1 | 2 | 3;

interface Props {
    game: GameState;
}

export function Lobby({ game }: Props) {
    const {
        mode, setMode,
        category, setCategory,
        difficulty, setDifficulty,
        isLoadingGame,
        loadingMsg,
        hasPlayedBefore,
        handleStartGame,
    } = game;

    const [step, setStep] = useState<LobbyStep>(1);

    useEffect(() => {
        if (hasPlayedBefore) {
            setStep('fork');
        }
    }, [hasPlayedBefore]);

    const CATEGORY_LABELS: Record<string, string> = {
        DEGEN: 'Degen', BUILDER: 'Builder', SOCIAL: 'Social', CHAOS: 'Chaos',
    };
    const DIFFICULTY_LABELS: Record<string, string> = {
        EASY: 'Chill', MEDIUM: 'Spicy', HARD: 'Unhinged',
    };
    const MODE_LABELS: Record<string, string> = {
        SOLO: 'Self-Roast', SOCIAL: 'Chaos Dealer',
    };

    const handleBack = () => {
        if (step === 2) setStep(1);
        if (step === 3) setStep(2);
    };

    return (
        <main className="bareit-bg" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', overflowX: 'hidden' }}>

            <div style={{ flex: 1, width: '100%', maxWidth: '420px', margin: '0 auto', display: 'flex', flexDirection: 'column', paddingTop: '80px', paddingBottom: '140px' }}>

                {/* ===== FORK SCREEN ===== */}
                {step === 'fork' && (
                    <div className="slide-up" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px', padding: '0 20px' }}>
                        <h1 className="ref-title" style={{ marginBottom: '16px' }}>Ready for more?</h1>
                        <p style={{ fontSize: '1.1rem', color: 'var(--ref-text)', textAlign: 'center', fontWeight: 600, marginBottom: '24px' }}>
                            Last vibes: <br />
                            <span style={{ color: 'var(--ref-orange)' }}>{MODE_LABELS[mode]} · {CATEGORY_LABELS[category]} · {DIFFICULTY_LABELS[difficulty]}</span>
                        </p>

                        <button
                            onClick={handleStartGame}
                            disabled={isLoadingGame}
                            className="btn-ref-primary"
                            style={{ marginBottom: '12px' }}
                        >
                            {isLoadingGame ? loadingMsg : "Last Vibes"}
                        </button>

                        <button
                            onClick={() => setStep(1)}
                            className="btn-ref-primary"
                            style={{ background: 'var(--ref-gray)', color: 'var(--ref-text)', boxShadow: 'none' }}
                        >
                            New Vibes
                        </button>
                    </div>
                )}

                {/* ===== STEP 1: Choose Your Vibe ===== */}
                {step === 1 && (
                    <div className="slide-up step-container">
                        <h1 className="ref-title">Choose Your Vibe?</h1>

                        <div className="horizontal-scroll-container" style={{ padding: '20px', gap: '24px' }}>
                            {/* Option 1: SOLO */}
                            <div className="ref-card-container scroll-item">
                                <button
                                    onClick={() => setMode('SOLO')}
                                    className={`ref-card ${mode === 'SOLO' ? 'active' : ''}`}
                                >
                                    <span className="emoji-3d">🪞</span>
                                </button>
                                <span className="ref-card-label">Self-Roast</span>
                            </div>

                            {/* Option 2: SOCIAL */}
                            <div className="ref-card-container scroll-item">
                                <button
                                    onClick={() => setMode('SOCIAL')}
                                    className={`ref-card ${mode === 'SOCIAL' ? 'active' : ''}`}
                                >
                                    <span className="emoji-3d">⚔️</span>
                                </button>
                                <span className="ref-card-label">Chaos Dealer</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* ===== STEP 2: Pick Your Poison ===== */}
                {step === 2 && (
                    <div className="slide-up step-container">
                        <button className="lobby-back-btn" onClick={handleBack}>
                            <ChevronLeft size={20} /> Back
                        </button>
                        <h1 className="ref-title">Pick your poison?</h1>

                        <div className="horizontal-scroll-container" style={{ padding: '20px', gap: '16px' }}>
                            {(['DEGEN', 'BUILDER', 'SOCIAL', 'CHAOS'] as ChallengeCategory[]).map((cat) => {
                                const cfg = CATEGORY_MAP[cat];
                                const isActive = category === cat;
                                return (
                                    <div key={cat} className="ref-card-container scroll-item">
                                        <button
                                            onClick={() => setCategory(cat)}
                                            className={`ref-card ${isActive ? 'active' : ''}`}
                                        >
                                            <span className="emoji-3d">{cfg.emoji}</span>
                                        </button>
                                        <span className="ref-card-label">{cfg.label}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* ===== STEP 3: How Brave Are You? ===== */}
                {step === 3 && (
                    <div className="slide-up step-container">
                        <button className="lobby-back-btn" onClick={handleBack}>
                            <ChevronLeft size={20} /> Back
                        </button>
                        <h1 className="ref-title">How brave are you?</h1>

                        <div className="horizontal-scroll-container" style={{ padding: '20px', gap: '16px' }}>
                            {(['EASY', 'MEDIUM', 'HARD'] as ChallengeDifficulty[]).map((diff) => {
                                const cfg = DIFFICULTY_MAP[diff];
                                const isActive = difficulty === diff;
                                return (
                                    <div key={diff} className="ref-card-container scroll-item">
                                        <button
                                            onClick={() => setDifficulty(diff)}
                                            className={`ref-card ${isActive ? 'active' : ''}`}
                                        >
                                            <span className="emoji-3d">{cfg.emoji}</span>
                                        </button>
                                        <span className="ref-card-label">{cfg.label}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>

            {/* ===== BOTTOM CONFIRM BUTTON ===== */}
            {step !== 'fork' && (
                <div className="bottom-bar slide-up" style={{ background: 'transparent', paddingBottom: '40px', display: 'flex', justifyContent: 'center' }}>
                    {step === 1 && (
                        <button onClick={() => setStep(2)} className="btn-ref-primary">Next</button>
                    )}
                    {step === 2 && (
                        <button onClick={() => setStep(3)} className="btn-ref-primary">Next</button>
                    )}
                    {step === 3 && (
                        <button onClick={handleStartGame} disabled={isLoadingGame} className="btn-ref-primary">
                            {isLoadingGame ? loadingMsg : "Let's Go! 🔥"}
                        </button>
                    )}
                </div>
            )}
        </main>
    );
}
