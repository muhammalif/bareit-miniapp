import { ChallengeCard } from "@/app/components/ChallengeCard";
import { Lobby } from "@/app/components/Lobby";
import type { GameState } from "@/app/hooks/useGame";

interface Props {
    game: GameState;
}

export function PlayScreen({ game }: Props) {
    if (game.currentChallenge) return <ChallengeCard game={game} />;
    return <Lobby game={game} />;
}
