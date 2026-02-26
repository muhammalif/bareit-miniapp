import { X } from "lucide-react";
import { farcasterConfig } from "../../farcaster.config";
import { CATEGORY_MAP, DIFFICULTY_MAP } from "@/app/lib/constants";
import { ChallengeCategory, ChallengeDifficulty } from "@/app/lib/queries";
import { FloatingEmojis } from "./FloatingEmojis";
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
        handleStartGame,
        handleClose,
        username,
    } = game;

    return (
        <main className="bareit-bg" style={{ display: 'flex', flexDirection: 'column', padding: '20px', paddingBottom: '112px', position: 'relative', overflow: 'hidden', minHeight: '100vh' }}>
            <FloatingEmojis />

            <button onClick={handleClose} className="btn-close" style={{ position: 'absolute', top: '16px', right: '16px', zIndex: 50 }}>
                <X size={18} />
            </button>

            {/* HEADER */}
            <div className="slide-up" style={{ textAlign: 'center', marginTop: '24px', marginBottom: '32px', zIndex: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '8px' }}>
                    <h1 className="bareit-title">{farcasterConfig.miniapp.name}</h1>
                    <span className="wiggle" style={{ fontSize: '2.2rem', display: 'inline-block' }}>🎲</span>
                </div>
                <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.875rem' }}>
                    Yo, <span className="username-highlight">@{username}</span>! <span className="wave-hand">👋</span>
                </p>
                <p className="subtitle-muted" style={{ marginTop: '4px' }}>pick your chaos below 👇</p>
            </div>

            {/* CONTENT */}
            <div style={{ flex: 1, width: '100%', maxWidth: '380px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px', zIndex: 10 }}>

                {/* MODE SELECTION */}
                <section className="slide-up-1">
                    <h3 className="section-title"><span style={{ fontSize: '0.85rem' }}>1️⃣</span> Choose Your Vibe</h3>
                    <div className="grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        <button onClick={() => setMode('SOLO')} className={`mode-card ${mode === 'SOLO' ? 'active-solo' : ''}`}>
                            <span className={`mode-emoji ${mode === 'SOLO' ? 'wiggle' : ''}`}>🪞</span>
                            <span className="mode-label">Self-Roast</span>
                            <span className="mode-sublabel">expose yourself lol</span>
                        </button>
                        <button onClick={() => setMode('SOCIAL')} className={`mode-card ${mode === 'SOCIAL' ? 'active-social' : ''}`}>
                            <span className={`mode-emoji ${mode === 'SOCIAL' ? 'wiggle' : ''}`}>⚔️</span>
                            <span className="mode-label">Chaos Dealer</span>
                            <span className="mode-sublabel">destroy your friends</span>
                        </button>
                    </div>
                </section>

                {/* CATEGORY SELECTION */}
                <section className="slide-up-2">
                    <h3 className="section-title"><span style={{ fontSize: '0.85rem' }}>2️⃣</span> Pick Your Poison</h3>
                    <div className="grid-4" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                        {(['DEGEN', 'BUILDER', 'SOCIAL', 'CHAOS'] as ChallengeCategory[]).map((cat) => {
                            const cfg = CATEGORY_MAP[cat];
                            const isActive = category === cat;
                            return (
                                <button key={cat} onClick={() => setCategory(cat)} className={`cat-pill ${isActive ? cfg.activeClass : ''}`}>
                                    <span className={`cat-emoji ${isActive ? 'emoji-bounce' : ''}`}>{cfg.emoji}</span>
                                    <span className="cat-label">{cfg.label}</span>
                                </button>
                            );
                        })}
                    </div>
                </section>

                {/* DIFFICULTY SELECTION */}
                <section className="slide-up-3">
                    <h3 className="section-title"><span style={{ fontSize: '0.85rem' }}>3️⃣</span> How Brave Are You?</h3>
                    <div className="grid-3" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                        {(['EASY', 'MEDIUM', 'HARD'] as ChallengeDifficulty[]).map((diff) => {
                            const cfg = DIFFICULTY_MAP[diff];
                            const isActive = difficulty === diff;
                            return (
                                <button key={diff} onClick={() => setDifficulty(diff)} className={`diff-card ${isActive ? cfg.activeClass : ''}`}>
                                    <span className={`diff-emoji ${isActive ? 'emoji-bounce' : ''}`}>{cfg.emoji}</span>
                                    <span className="diff-label">{cfg.label}</span>
                                </button>
                            );
                        })}
                    </div>
                </section>
            </div>

            {/* CTA BUTTON */}
            <div className="bottom-bar" style={{ position: 'fixed', bottom: 0, left: 0, width: '100%', padding: '24px', background: 'linear-gradient(to top, #000 70%, transparent)', zIndex: 20 }}>
                <button onClick={handleStartGame} disabled={isLoadingGame} className="btn-cta" style={{ width: '100%', maxWidth: '380px', margin: '0 auto', display: 'block' }}>
                    {isLoadingGame ? (
                        <span className="loading-text" style={{ animation: 'pulse 1.5s ease-in-out infinite' }}>{loadingMsg}</span>
                    ) : (
                        <><span style={{ fontSize: '1.3rem', marginRight: '8px' }}>🚀</span> LET&apos;S F*CKING GO</>
                    )}
                </button>
            </div>
        </main>
    );
}
