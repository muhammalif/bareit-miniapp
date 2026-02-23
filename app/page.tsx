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
import { Flame, Skull, Baby, Swords, User, Shuffle, X } from "lucide-react"

interface AuthResponse {
  success: boolean;
  user?: {
    fid: number; // FID is the unique identifier for the user
    issuedAt?: number;
    expiresAt?: number;
  };
  message?: string; // Error messages come as 'message' not 'error'
}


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

  // --- EFFECT: FARCASTER AUTH ---
  useEffect(() => {
    const authenticate = async () => {
      try {
        const response = await sdk.quickAuth.fetch('/api/auth')
        const data = await response.json()
        setAuthData(data)
      } catch (err) {
        setAuthError(err as Error) // _authError prefix suppresses unused-var lint
      } finally {
        setIsAuthLoading(false)
      }
    }

    if (isReady) {
      authenticate()
    }
  }, [isReady])

  // --- ACTION GAME: START GAME ---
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

  // --- ACTION: CLOSE APP ---
  const handleClose = () => {
    sdk.actions.close()
  }

  // --- RENDER 1: LOADING SCREEN ---
  if (isAuthLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-black text-white">
        <div className="flex flex-col items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mb-4"></div>
          <p className="text-blue-500 font-bold animate-pulse">Verifying Farcaster Identity...</p>
        </div>
      </main>
    )
  }

  // --- RENDER 2: CHALLENGE CARD ---
  if (currentChallenge) {
    return (
      <main className="flex flex-col items-center justify-center min-h-screen bg-black text-white p-6">
        <div className="w-full max-w-sm bg-gray-900 border-2 border-blue-500 rounded-3xl p-6 relative overflow-hidden shadow-[0_0_40px_rgba(59,130,246,0.3)]">
          <div className="absolute top-0 left-0 w-full bg-blue-600 text-center py-2 font-bold tracking-widest text-sm">
            {currentChallenge.type} TIME
          </div>

          <div className="mt-10 mb-8 text-center">
            <span className="inline-block px-3 py-1 bg-gray-800 text-gray-300 rounded-full text-xs font-semibold mb-4">
              {currentChallenge.category} • {currentChallenge.difficulty}
            </span>
            <h2 className="text-2xl font-bold leading-snug">
              &ldquo;{currentChallenge.content}&rdquo;
            </h2>
          </div>

          <div className="space-y-3">
            <button className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-all">
              {currentChallenge.type === 'TRUTH' ? 'Spill The Truth ✍️' : 'Do The Action ⚡'}
            </button>
            <button
              onClick={() => setCurrentChallenge(null)}
              className="w-full py-3 bg-transparent border border-gray-600 text-gray-400 hover:text-white font-semibold rounded-xl transition-all"
            >
              Run Away (Coward) 🐔
            </button>
          </div>
        </div>
      </main>
    );
  }

  // --- RENDER 3: LOBBY UI ---
  return (
    <main className="flex flex-col min-h-screen bg-black text-white p-6 pb-24 relative">
      <button onClick={handleClose} className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors">
        <X size={24} />
      </button>

      <div className="text-center mt-8 mb-10">
        <h1 className="text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-600 mb-2">
          {farcasterConfig.miniapp.name}
        </h1>
        <p className="text-gray-400 text-sm mt-2">
          Sup, <span className="text-blue-400 font-bold">@{context?.user?.username || "degen"}</span>.
          <br />Ready for the chaos?
        </p>
      </div>

      <div className="flex-1 w-full max-w-sm mx-auto space-y-8">

        {/* Select Mode */}
        <section>
          <h3 className="text-sm font-bold text-gray-500 mb-3 uppercase tracking-wider">1. Choose Your Vibe</h3>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setMode('SOLO')}
              className={`flex flex-col items-center justify-center py-4 rounded-2xl border-2 transition-all ${mode === 'SOLO' ? 'border-blue-500 bg-blue-500/10 text-blue-400' : 'border-gray-800 bg-gray-900 text-gray-400'}`}
            >
              <User size={24} className="mb-2" />
              <span className="font-bold">Self-Roast</span>
            </button>
            <button
              onClick={() => setMode('SOCIAL')}
              className={`flex flex-col items-center justify-center py-4 rounded-2xl border-2 transition-all ${mode === 'SOCIAL' ? 'border-purple-500 bg-purple-500/10 text-purple-400' : 'border-gray-800 bg-gray-900 text-gray-400'}`}
            >
              <Swords size={24} className="mb-2" />
              <span className="font-bold">Chaos Dealer</span>
            </button>
          </div>
        </section>

        {/* Select Category */}
        <section>
          <h3 className="text-sm font-bold text-gray-500 mb-3 uppercase tracking-wider">2. Pick Your Poison</h3>
          <div className="grid grid-cols-2 gap-3">
            {(['DEGEN', 'BUILDER', 'SOCIAL', 'CHAOS'] as ChallengeCategory[]).map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`py-3 rounded-xl border font-bold text-sm transition-all ${category === cat ? 'border-white bg-white text-black' : 'border-gray-800 bg-gray-900 text-gray-400 hover:border-gray-600'}`}
              >
                {cat === 'DEGEN' && '🎰 Degen'}
                {cat === 'BUILDER' && '💻 Builder'}
                {cat === 'SOCIAL' && '📢 Social'}
                {cat === 'CHAOS' && '🌪️ Chaos'}
              </button>
            ))}
          </div>
        </section>

        {/* Select Difficulty */}
        <section>
          <h3 className="text-sm font-bold text-gray-500 mb-3 uppercase tracking-wider">3. How Brave Are You?</h3>
          <div className="flex bg-gray-900 rounded-xl p-1 border border-gray-800">
            {(['EASY', 'MEDIUM', 'HARD'] as ChallengeDifficulty[]).map((diff) => (
              <button
                key={diff}
                onClick={() => setDifficulty(diff)}
                className={`flex-1 flex justify-center items-center py-2 rounded-lg text-sm font-bold transition-all ${difficulty === diff ? 'bg-gray-700 text-white shadow-md' : 'text-gray-500'}`}
              >
                {diff === 'EASY' && <Baby size={16} className="mr-1" />}
                {diff === 'MEDIUM' && <Flame size={16} className="mr-1" />}
                {diff === 'HARD' && <Skull size={16} className="mr-1" />}
              </button>
            ))}
          </div>
        </section>

      </div>

      <div className="fixed bottom-0 left-0 w-full p-6 bg-gradient-to-t from-black via-black to-transparent">
        <button
          onClick={handleStartGame}
          disabled={isLoadingGame}
          className="w-full max-w-sm mx-auto flex items-center justify-center py-4 bg-white text-black rounded-2xl font-extrabold text-lg shadow-[0_0_20px_rgba(255,255,255,0.3)] hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50"
        >
          {isLoadingGame ? (
            <span className="animate-pulse">Loading API...</span>
          ) : (
            <>
              <Shuffle size={20} className="mr-2" /> LET&apos;S F*CKING GO
            </>
          )}
        </button>
      </div>
    </main>
  );
}
