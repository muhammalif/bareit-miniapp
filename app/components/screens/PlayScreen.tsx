import { ChallengeCard } from "@/app/components/ChallengeCard";
import { IncomingChallengeScreen } from "@/app/components/screens/IncomingChallengeScreen";
import { Lobby } from "@/app/components/Lobby";
import type { GameState } from "@/app/hooks/useGame";

interface Props {
    game: GameState;
}

export function PlayScreen({ game }: Props) {
    if (game.incomingChallenge && game.isIncomingMode) return <IncomingChallengeScreen game={game} />;
    if (game.currentChallenge) return <ChallengeCard game={game} />;
    return <Lobby game={game} />;
}
