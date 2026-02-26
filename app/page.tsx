"use client";

import { useGame } from "./hooks/useGame";
import { LoadingScreen } from "./components/LoadingScreen";
import { ChallengeCard } from "./components/ChallengeCard";
import { Lobby } from "./components/Lobby";

export default function Home() {
  const game = useGame();

  if (game.isAuthLoading) return <LoadingScreen />;
  if (game.currentChallenge) return <ChallengeCard game={game} />;
  return <Lobby game={game} />;
}