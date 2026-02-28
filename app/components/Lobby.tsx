"use client";

import { useState, useEffect } from "react";
import { X, ArrowLeft } from "lucide-react";
import { CATEGORY_MAP, DIFFICULTY_MAP } from "@/app/lib/constants";
import { ChallengeCategory, ChallengeDifficulty } from "@/app/lib/queries";
import type { GameState } from "@/app/hooks/useGame";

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
        handleClose,
        username,
    } = game;

    const [step, setStep] = useState<LobbyStep>(1);
    const [animKey, setAnimKey] = useState(0);

    // When coming back from a challenge, show fork screen
    useEffect(() => {
        if (hasPlayedBefore) {
            setStep('fork');
            setAnimKey(k => k + 1);
        }
    }, [hasPlayedBefore]);

    const goToStep = (s: LobbyStep) => {
        setStep(s);
        setAnimKey(k => k + 1);
    };

    const CATEGORY_LABELS: Record<string, string> = {
        DEGEN: 'Degen', BUILDER: 'Builder', SOCIAL: 'Social', CHAOS: 'Chaos',
    };
    const DIFFICULTY_LABELS: Record<string, string> = {
        EASY: 'Chill', MEDIUM: 'Spicy', HARD: 'Unhinged',
    };
    const MODE_LABELS: Record<string, string> = {
        SOLO: 'Self-Roast', SOCIAL: 'Chaos Dealer',
    };

    return (
        <main className="bareit-bg" style={{ display: 'flex', flexDirection: 'column', padding: '20px', paddingTop: '68px', paddingBottom: '112px', position: 'relative', minHeight: '100vh' }}>

            {/* Close button */}
            <button onClick={handleClose} className="btn-close" style={{ position: 'absolute', top: '76px', right: '16px', zIndex: 50 }}>
                <X size={18} />
            </button>

            {/* Greeting */}
            <div style={{ textAlign: 'center', marginTop: '12px', marginBottom: '28px' }}>
                <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.875rem' }}>
                    Yo, <span className="username-highlight">@{username}</span>! <span className="wave-hand">👋</span>
                </p>
            </div>

            {/* Step Indicator — shown on steps 1/2/3 only */}
            {step !== 'fork' && (
                <div className="step-indicator">
                    {[1, 2, 3].map(n => (
                        <div key={n} className={`step-dot ${step === n ? 'step-dot-active' : (typeof step === 'number' && step > n) ? 'step-dot-done' : ''}`} />
                    ))}
                </div>
            )}

            {/* Content area */}
            <div key={animKey} className="step-container" style={{ flex: 1, width: '100%', maxWidth: '380px', margin: '0 auto' }}>

                {/* ===== FORK SCREEN ===== */}
                {step === 'fork' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <div style={{ textAlign: 'center', marginBottom: '8px' }}>
                            <p style={{ fontSize: '1.2rem', fontWeight: 700, color: 'white', marginBottom: '4px' }}>Ready for more? 🔥</p>
                            <p className="fork-summary">
                                Last: {MODE_LABELS[mode]} · {CATEGORY_LABELS[category]} · {DIFFICULTY_LABELS[difficulty]}
                            </p>
                        </div>

                        {/* Last Vibes */}
                        <button
                            onClick={handleStartGame}
                            disabled={isLoadingGame}
                            className="fork-btn fork-btn-primary"
                        >
                            {isLoadingGame ? (
                                <span className="loading-text">{loadingMsg}</span>
                            ) : (
                                <><span style={{ fontSize: '1.3rem' }}>⚡</span> Last Vibes</>
                            )}
                        </button>

                        {/* New Vibes */}
                        <button
                            onClick={() => goToStep(1)}
                            className="fork-btn fork-btn-secondary"
                        >
                            <span style={{ fontSize: '1.3rem' }}>🔀</span> New Vibes
                        </button>
                    </div>
                )}

                {/* ===== STEP 1: Choose Your Vibe ===== */}
                {step === 1 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <h2 className="step-title">Choose Your Vibe</h2>
                        <div className="grid-2">
                            <button
                                onClick={() => { setMode('SOLO'); goToStep(2); }}
                                className={`mode-card ${mode === 'SOLO' ? 'active-solo' : ''}`}
                            >
                                <span className="mode-emoji">🪞</span>
                                <span className="mode-label">Self-Roast</span>
                                <span className="mode-sublabel">expose yourself lol</span>
                            </button>
                            <button
                                onClick={() => { setMode('SOCIAL'); goToStep(2); }}
                                className={`mode-card ${mode === 'SOCIAL' ? 'active-social' : ''}`}
                            >
                                <span className="mode-emoji">⚔️</span>
                                <span className="mode-label">Chaos Dealer</span>
                                <span className="mode-sublabel">destroy your friends</span>
                            </button>
                        </div>
                    </div>
                )}

                {/* ===== STEP 2: Pick Your Poison ===== */}
                {step === 2 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <button className="btn-back" onClick={() => goToStep(1)}>
                            <ArrowLeft size={16} /> Back
                        </button>
                        <h2 className="step-title">Pick Your Poison</h2>
                        <div className="grid-2">
                            {(['DEGEN', 'BUILDER', 'SOCIAL', 'CHAOS'] as ChallengeCategory[]).map((cat) => {
                                const cfg = CATEGORY_MAP[cat];
                                const isActive = category === cat;
                                return (
                                    <button
                                        key={cat}
                                        onClick={() => { setCategory(cat); goToStep(3); }}
                                        className={`cat-pill cat-pill-lg ${isActive ? cfg.activeClass : ''}`}
                                    >
                                        <span className="cat-emoji" style={{ fontSize: '1.8rem' }}>{cfg.emoji}</span>
                                        <span className="cat-label" style={{ fontSize: '0.85rem' }}>{cfg.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* ===== STEP 3: How Brave Are You? ===== */}
                {step === 3 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <button className="btn-back" onClick={() => goToStep(2)}>
                            <ArrowLeft size={16} /> Back
                        </button>
                        <h2 className="step-title">How Brave Are You?</h2>
                        <div className="grid-3">
                            {(['EASY', 'MEDIUM', 'HARD'] as ChallengeDifficulty[]).map((diff) => {
                                const cfg = DIFFICULTY_MAP[diff];
                                const isActive = difficulty === diff;
                                return (
                                    <button
                                        key={diff}
                                        onClick={() => setDifficulty(diff)}
                                        className={`diff-card ${isActive ? cfg.activeClass : ''}`}
                                    >
                                        <span className="diff-emoji">{cfg.emoji}</span>
                                        <span className="diff-label">{cfg.label}</span>
                                    </button>
                                );
                            })}
                        </div>

                        {/* CTA */}
                        <button
                            onClick={handleStartGame}
                            disabled={isLoadingGame}
                            className="btn-cta"
                            style={{ marginTop: '8px' }}
                        >
                            {isLoadingGame ? (
                                <span className="loading-text">{loadingMsg}</span>
                            ) : (
                                <><span style={{ fontSize: '1.3rem', marginRight: '8px' }}>🚀</span> LET&apos;S F*CKING GO</>
                            )}
                        </button>
                    </div>
                )}
            </div>
        </main>
    );
}
