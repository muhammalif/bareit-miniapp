"use client";

import { useState, useEffect } from "react";
import sdk from "@farcaster/miniapp-sdk";
import { useMiniApp } from "./providers/MiniAppProvider";
import { farcasterConfig } from "../farcaster.config";
import {
  fetchRandomChallenge,
  ChallengeMode,
  ChallengeCategory,
  ChallengeDifficulty,
  Challenge
} from "@/app/lib/queries"
import { X } from "lucide-react"

interface AuthResponse {
  success: boolean;
  user?: {
    fid: number;
    issuedAt?: number;
    expiresAt?: number;
  };
  message?: string;
}

// Floating background emojis for fun vibe
function FloatingEmojis() {
  const emojis = ['🔥', '💀', '🎲', '⚡', '🌪️', '🎰', '🤪', '💣'];
  return (
    <div className="floating-emojis" aria-hidden="true">
      {emojis.map((emoji, i) => (
        <span
          key={i}
          className="floating-emoji"
          style={{
            left: `${8 + (i * 12)}%`,
            top: `${5 + (i * 11) % 80}%`,
            animationDelay: `${i * 0.5}s`,
            animationDuration: `${3 + (i % 3)}s`,
          }}
        >
          {emoji}
        </span>
      ))}
    </div>
  );
}

// Category configs
const CATEGORY_MAP: Record<ChallengeCategory, { emoji: string; label: string; activeClass: string }> = {
  DEGEN: { emoji: '🎰', label: 'Degen', activeClass: 'active-degen' },
  BUILDER: { emoji: '💻', label: 'Builder', activeClass: 'active-builder' },
  SOCIAL: { emoji: '📢', label: 'Social', activeClass: 'active-social' },
  CHAOS: { emoji: '🌪️', label: 'Chaos', activeClass: 'active-chaos' },
};

// Difficulty configs
const DIFFICULTY_MAP: Record<ChallengeDifficulty, { emoji: string; label: string; activeClass: string }> = {
  EASY: { emoji: '😇', label: 'Chill', activeClass: 'active-easy' },
  MEDIUM: { emoji: '🔥', label: 'Spicy', activeClass: 'active-medium' },
  HARD: { emoji: '💀', label: 'Unhinged', activeClass: 'active-hard' },
};

// Fun loading messages
const LOADING_MESSAGES = [
  "Summoning chaos... 🌀",
  "Shuffling the deck of doom... 🃏",
  "Loading embarrassment... 😬",
  "Consulting the chaos gods... 🔮",
  "Preparing maximum cringe... 😅",
];

export default function Home() {
  const { context, isReady } = useMiniApp();

  // --- AUTH STATES ---
  const [authData, setAuthData] = useState<AuthResponse | null>(null)
  const [isAuthLoading, setIsAuthLoading] = useState(true)
  const [_authError, setAuthError] = useState<Error | null>(null)

  // --- GAMES STATE ---
  const [mode, setMode] = useState<ChallengeMode>('SOLO')
  const [category, setCategory] = useState<ChallengeCategory>('DEGEN')
  const [difficulty, setDifficulty] = useState<ChallengeDifficulty>('MEDIUM')
  const [currentChallenge, setCurrentChallenge] = useState<Challenge | null>(null);
  const [isLoadingGame, setIsLoadingGame] = useState(false)
  const [loadingMsg, setLoadingMsg] = useState(LOADING_MESSAGES[0])

  // --- ACTIONS STATE (TRUTH & DARE) ---
  const [isAnsweringTruth, setIsAnsweringTruth] = useState(false);
  const [truthAnswer, setTruthAnswer] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // --- EFFECT: FARCASTER AUTH ---
  useEffect(() => {
    const authenticate = async () => {
      try {
        const response = await sdk.quickAuth.fetch('/api/auth')
        const data = await response.json()
        setAuthData(data)
      } catch (err) {
        setAuthError(err as Error)
      } finally {
        setIsAuthLoading(false)
      }
    }

    if (isReady) {
      authenticate()
    }
  }, [isReady])

  // --- EFFECT: LOADING MESSAGE CYCLE ---
  useEffect(() => {
    if (!isLoadingGame) return
    const interval = setInterval(() => {
      setLoadingMsg(LOADING_MESSAGES[Math.floor(Math.random() * LOADING_MESSAGES.length)])
    }, 1200)
    return () => clearInterval(interval)
  }, [isLoadingGame])

  // --- ACTION: START GAME ---
  const handleStartGame = async () => {
    if (!authData?.success) {
      alert("Wait a moment, verifying your Farcaster account!")
      return
    }

    setIsLoadingGame(true)
    try {
      const challenge = await fetchRandomChallenge(mode, difficulty, category)
      if (challenge) {
        setCurrentChallenge(challenge)
        // Reset action states when new game starts
        setIsSuccess(false);
        setIsAnsweringTruth(false);
        setTruthAnswer("");
      } else {
        alert("This combination is empty in the database. Try changing the difficulty or category, bro!")
      }
    } catch (error) {
      console.error("Error:", error)
      alert("Failed to connect database. Please try again later.")
    } finally {
      setIsLoadingGame(false)
    }
  }

  // --- LOGIC: TRUTH SUBMIT ---
  const handleTruthSubmit = async () => {
    if (!truthAnswer.trim()) {
      alert("Bro, don't leave it blank! Scared? 🐔");
      return;
    }

    setIsVerifying(true);
    try {
      // Buka popup Farcaster untuk memamerkan kejujuran
      await sdk.actions.composeCast({
        text: `Spilling the TRUTH on BareIt 🎭\n\nQ: ${currentChallenge?.content}\nA: ${truthAnswer}\n\nDare to play? Frame: [Insert App Link Here]`,
      });
      setIsSuccess(true);
    } catch (error) {
      console.error("Cast failed", error);
    } finally {
      setIsVerifying(false);
    }
  };

  // --- LOGIC: DARE ACTION (Based on CSV Requirement) ---
  const handleDareAction = () => {
    if (!currentChallenge) return;
    const req = currentChallenge.requirement;

    switch (req) {
      case 'swap':
        sdk.actions.openUrl('https://app.uniswap.org/swap?chain=base');
        break;
      case 'cast':
        sdk.actions.composeCast({
          text: `Doing a DARE on BareIt ⚡\n\n"${currentChallenge.content}"\n\n#BaseWarrior`,
        });
        setIsSuccess(true);
        break;
      case 'follow':
        sdk.actions.openUrl('https://warpcast.com/jessepollak');
        break;
      case 'none':
        setIsSuccess(true);
        break;
      default:
        alert("Get your wallet ready! Onchain action coming soon.");
        break;
    }
  };

  // --- LOGIC: VERIFY DARE ---
  const handleVerifyDare = async () => {
    setIsVerifying(true);
    // Simulasi loading verifikasi ke Alchemy (Nanti kita ganti dengan real API call)
    setTimeout(() => {
      setIsVerifying(false);
      setIsSuccess(true);
      sdk.actions.composeCast({
        text: `Just cleared an insane DARE on BareIt: "${currentChallenge?.content}" ⚡\n\nVerified on Base 🛡️`,
      });
    }, 2000);
  };

  // --- ACTION: CLOSE APP ---
  const handleClose = () => {
    sdk.actions.close()
  }

  const username = context?.user?.username || "degen";

  // ========================================
  // RENDER 1: LOADING SCREEN
  // ========================================
  if (isAuthLoading) {
    return (
      <main className="bareit-bg" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' }}>
        <FloatingEmojis />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 10 }}>
          <div style={{ display: 'flex', gap: '16px', marginBottom: '24px' }}>
            {['🔥', '🎲', '🤪'].map((emoji, i) => (
              <span key={i} className="loading-emoji" style={{ animationDelay: `${i * 0.2}s` }}>{emoji}</span>
            ))}
          </div>
          <p className="bareit-gradient-text" style={{ fontSize: '1.1rem' }}>Getting ready for chaos...</p>
          <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.35)', marginTop: '8px' }}>verifying your farcaster identity 🔐</p>
        </div>
      </main>
    )
  }

  // ========================================
  // RENDER 2: CHALLENGE CARD
  // ========================================
  if (currentChallenge) {
    const isT = currentChallenge.type === 'TRUTH';
    const cardClass = isT ? 'truth-card' : 'dare-card';
    const headerClass = isT ? 'truth-header' : 'dare-header';
    const actionClass = isT ? 'truth-action' : 'dare-action';

    return (
      <main className="bareit-bg" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px', position: 'relative', overflow: 'hidden' }}>
        <FloatingEmojis />

        <div className={`challenge-card ${cardClass}`} style={{ zIndex: 10, width: '100%', maxWidth: '380px' }}>

          {/* JIKA SUKSES MENYELESAIKAN TANTANGAN */}
          {isSuccess ? (
            <div style={{ textAlign: 'center', padding: '20px 0', animation: 'bounce 1s infinite' }}>
              <h2 style={{ fontSize: '3rem', marginBottom: '16px' }}>🎉</h2>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#4ade80', marginBottom: '8px' }}>CHALLENGE CLEARED!</h3>
              <p style={{ color: 'rgba(255,255,255,0.6)', marginBottom: '24px' }}>+100 XP added to your profile.</p>
              <button
                onClick={() => setCurrentChallenge(null)}
                className="btn-action" style={{ background: '#fff', color: '#000' }}
              >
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

              {/* ACTION BLOCKS BERDASARKAN TIPE */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>

                {isT ? (
                  /* --- TRUTH ACTIONS --- */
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
                  /* --- DARE ACTIONS --- */
                  <>
                    <button onClick={handleDareAction} className={`btn-action ${actionClass}`}>
                      1. Do The Dare ⚡
                    </button>
                    {/* Munculkan tombol verify jika requirement bukan 'none' atau 'cast' */}
                    {!['none', 'cast'].includes(currentChallenge.requirement) && (
                      <button onClick={handleVerifyDare} disabled={isVerifying} className="btn-secondary" style={{ border: '1px solid #8b5cf6', color: '#c4b5fd' }}>
                        {isVerifying ? "Verifying Onchain 🔍..." : "2. Verify My Action 🛡️"}
                      </button>
                    )}
                  </>
                )}

                {/* Tombol Run Away (Hilang kalau lagi ngetik Truth biar ga gampang kabur) */}
                {!isAnsweringTruth && (
                  <button onClick={() => setCurrentChallenge(null)} className="btn-secondary">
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

  // ========================================
  // RENDER 3: LOBBY UI — THE MAIN EVENT 🎉
  // ========================================
  return (
    <main className="bareit-bg" style={{ display: 'flex', flexDirection: 'column', padding: '20px', paddingBottom: '112px', position: 'relative', overflow: 'hidden', minHeight: '100vh' }}>
      <FloatingEmojis />

      <button onClick={handleClose} className="btn-close" style={{ position: 'absolute', top: '16px', right: '16px', zIndex: 50 }}>
        <X size={18} />
      </button>

      {/* ===== HEADER ===== */}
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

      {/* ===== CONTENT ===== */}
      <div style={{ flex: 1, width: '100%', maxWidth: '380px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px', zIndex: 10 }}>

        {/* ===== MODE SELECTION ===== */}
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

        {/* ===== CATEGORY SELECTION ===== */}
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

        {/* ===== DIFFICULTY SELECTION ===== */}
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

      {/* ===== CTA BUTTON ===== */}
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