"use client";

import { useState, useEffect } from "react";
import { CATEGORY_MAP, DIFFICULTY_MAP } from "@/app/lib/constants";
import { ChallengeCategory, ChallengeDifficulty } from "@/app/lib/queries";
import type { GameState } from "@/app/hooks/useGame";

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

    // We no longer need the step-by-step state for the main flow
    // but we can still show the "fork" screen if they just played
    const [showFork, setShowFork] = useState(false);

    useEffect(() => {
        if (hasPlayedBefore) {
            setShowFork(true);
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

    return (
        <main className="bareit-bg" style={{ display: 'flex', flexDirection: 'column', padding: '20px', paddingTop: '40px', paddingBottom: '140px', position: 'relative', minHeight: '100vh', overflowX: 'hidden' }}>

            <div style={{ flex: 1, width: '100%', maxWidth: '420px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '32px' }}>

                {/* ===== FORK SCREEN ===== */}
                {showFork ? (
                    <div className="slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '40px' }}>
                        <div style={{ textAlign: 'center', marginBottom: '8px' }}>
                            <p style={{ fontSize: '1.4rem', fontWeight: 800, color: 'white', marginBottom: '8px' }}>Ready for more? 🔥</p>
                            <p className="fork-summary" style={{ fontSize: '0.9rem' }}>
                                Last vibes: <br />
                                <strong style={{ color: '#FFD93D' }}>{MODE_LABELS[mode]} · {CATEGORY_LABELS[category]} · {DIFFICULTY_LABELS[difficulty]}</strong>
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
                                <><span style={{ fontSize: '1.4rem' }}>⚡</span> Keep Same Vibes</>
                            )}
                        </button>

                        {/* New Vibes */}
                        <button
                            onClick={() => setShowFork(false)}
                            className="fork-btn fork-btn-secondary"
                        >
                            <span style={{ fontSize: '1.4rem' }}>🔀</span> Change Vibes
                        </button>
                    </div>
                ) : (
                    /* ===== MAIN HORIZONTAL SCROLL LOBBY ===== */
                    <div className="slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '36px' }}>

                        {/* SECTION 1: Choose Your Vibe */}
                        <section>
                            <h3 className="section-title">
                                <span style={{ fontSize: '0.9rem' }}>1️⃣</span> Choose Your Vibe
                            </h3>
                            <div className="horizontal-scroll-container">
                                <button
                                    onClick={() => setMode('SOLO')}
                                    className={`scroll-item mode-card mode-card-scroll ${mode === 'SOLO' ? 'active-solo' : ''}`}
                                >
                                    <span className={`mode-emoji ${mode === 'SOLO' ? 'wiggle' : ''}`}>🪞</span>
                                    <span className="mode-label" style={{ fontSize: '1rem' }}>Self-Roast</span>
                                    <span className="mode-sublabel" style={{ fontSize: '0.75rem' }}>expose yourself lol</span>
                                </button>
                                <button
                                    onClick={() => setMode('SOCIAL')}
                                    className={`scroll-item mode-card mode-card-scroll ${mode === 'SOCIAL' ? 'active-social' : ''}`}
                                >
                                    <span className={`mode-emoji ${mode === 'SOCIAL' ? 'wiggle' : ''}`}>⚔️</span>
                                    <span className="mode-label" style={{ fontSize: '1rem' }}>Chaos Dealer</span>
                                    <span className="mode-sublabel" style={{ fontSize: '0.75rem' }}>destroy your friends</span>
                                </button>
                            </div>
                        </section>

                        {/* SECTION 2: Pick Your Poison */}
                        <section>
                            <h3 className="section-title">
                                <span style={{ fontSize: '0.9rem' }}>2️⃣</span> Pick Your Poison
                            </h3>
                            <div className="horizontal-scroll-container">
                                {(['DEGEN', 'BUILDER', 'SOCIAL', 'CHAOS'] as ChallengeCategory[]).map((cat) => {
                                    const cfg = CATEGORY_MAP[cat];
                                    const isActive = category === cat;
                                    return (
                                        <button
                                            key={cat}
                                            onClick={() => setCategory(cat)}
                                            className={`scroll-item cat-pill cat-pill-lg cat-pill-scroll ${isActive ? cfg.activeClass : ''}`}
                                        >
                                            <span className={`cat-emoji ${isActive ? 'emoji-bounce' : ''}`} style={{ fontSize: '2.2rem', marginBottom: '8px' }}>{cfg.emoji}</span>
                                            <span className="cat-label" style={{ fontSize: '0.95rem' }}>{cfg.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </section>

                        {/* SECTION 3: How Brave Are You? */}
                        <section>
                            <h3 className="section-title">
                                <span style={{ fontSize: '0.9rem' }}>3️⃣</span> How Brave Are You?
                            </h3>
                            <div className="horizontal-scroll-container">
                                {(['EASY', 'MEDIUM', 'HARD'] as ChallengeDifficulty[]).map((diff) => {
                                    const cfg = DIFFICULTY_MAP[diff];
                                    const isActive = difficulty === diff;
                                    return (
                                        <button
                                            key={diff}
                                            onClick={() => setDifficulty(diff)}
                                            className={`scroll-item diff-card diff-card-scroll ${isActive ? cfg.activeClass : ''}`}
                                            style={{ padding: '20px 12px' }}
                                        >
                                            <span className={`diff-emoji ${isActive ? 'emoji-bounce' : ''}`} style={{ fontSize: '2rem', marginBottom: '8px' }}>{cfg.emoji}</span>
                                            <span className="diff-label" style={{ fontSize: '0.95rem' }}>{cfg.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </section>

                    </div>
                )}
            </div>

            {/* ===== STICKY CTA BUTTON ===== */}
            {/* Show CTA when not on the fork screen */}
            {!showFork && (
                <div className="bottom-bar slide-up" style={{ animationDelay: '0.2s', paddingBottom: '32px' }}>
                    <button
                        onClick={handleStartGame}
                        disabled={isLoadingGame}
                        className="btn-cta"
                        style={{ maxWidth: '340px' }}
                    >
                        {isLoadingGame ? (
                            <span className="loading-text">{loadingMsg}</span>
                        ) : (
                            <><span style={{ fontSize: '1.4rem' }}>🚀</span> LET&apos;S F*CKING GO</>
                        )}
                    </button>
                </div>
            )}
        </main>
    );
}
