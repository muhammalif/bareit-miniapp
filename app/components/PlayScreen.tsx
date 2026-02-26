import { ChallengeCard } from "./ChallengeCard";
import { Lobby } from "./Lobby";
import type { GameState } from "@/app/hooks/useGame";

interface Props {
    game: GameState;
}

export function PlayScreen({ game }: Props) {
    if (game.currentChallenge) return <ChallengeCard game={game} />;
    return <Lobby game={game} />;
}
