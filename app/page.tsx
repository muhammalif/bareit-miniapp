"use client";

import { Suspense, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useGame } from "@/app/hooks/useGame";
import { useProfile } from "@/app/hooks/useProfile";
import { LoadingScreen } from "@/app/components/screens/LoadingScreen";
import { PlayScreen } from "@/app/components/screens/PlayScreen";
import { ProfileScreen } from "@/app/components/screens/ProfileScreen";
import { ChallengeHistoryScreen } from "@/app/components/screens/ChallengeHistoryScreen";
import { FloatingNavButton } from "@/app/components/FloatingNavButton";
import type { TabId } from "@/app/lib/types";

function HomeContent() {
  const searchParams = useSearchParams();
  const challengeId = searchParams.get("challenge");
  const [activeTab, setActiveTab] = useState<TabId>("play");
  const game = useGame(challengeId);
  const profile = useProfile();

  useEffect(() => {
    if (game.isSuccess) {
      profile.refetch();
    }
  }, [game.isSuccess, profile.refetch]);

  if (game.isAuthLoading) return <LoadingScreen />;

  return (
    <>
      <FloatingNavButton
        activeTab={activeTab}
        onSwitch={setActiveTab}
        avatarUrl={profile.userProfile?.pfp_url}
        xp={profile.userProfile?.total_xp}
      />
      {activeTab === "play" && <PlayScreen game={game} />}
      {activeTab === "profile" && <ProfileScreen profile={profile} />}
      {activeTab === "history" && (
        <ChallengeHistoryScreen onBack={() => setActiveTab("profile")} />
      )}
    </>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <HomeContent />
    </Suspense>
  );
}

