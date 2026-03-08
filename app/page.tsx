"use client";

import { useState } from "react";
import { useGame } from "@/app/hooks/useGame";
import { useProfile } from "@/app/hooks/useProfile";
import { LoadingScreen } from "@/app/components/screens/LoadingScreen";
import { PlayScreen } from "@/app/components/screens/PlayScreen";
import { ProfileScreen } from "@/app/components/screens/ProfileScreen";
import { FloatingNavButton } from "@/app/components/FloatingNavButton";
import type { TabId } from "@/app/lib/types";

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabId>("play");
  const game = useGame();
  const profile = useProfile();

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
    </>
  );
}