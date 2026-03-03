"use client";

import { useState } from "react";
import { useGame } from "./hooks/useGame";
import { useProfile } from "./hooks/useProfile";
import { LoadingScreen } from "./components/LoadingScreen";
import { PlayScreen } from "./components/PlayScreen";
import { ProfileScreen } from "./components/ProfileScreen";
import { FloatingNavButton } from "./components/FloatingNavButton";
import type { TabId } from "./lib/types";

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
        avatarUrl={profile.userProfile?.avatar_url}
        username={profile.userProfile?.username}
        xp={profile.userProfile?.xp}
      />
      {activeTab === "play" && <PlayScreen game={game} />}
      {activeTab === "profile" && <ProfileScreen profile={profile} />}
    </>
  );
}