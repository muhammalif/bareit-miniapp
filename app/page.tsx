"use client";

import { useState } from "react";
import { useGame } from "./hooks/useGame";
import { useProfile } from "./hooks/useProfile";
import { LoadingScreen } from "./components/LoadingScreen";
import { PlayScreen } from "./components/PlayScreen";
import { ProfileScreen } from "./components/ProfileScreen";

import { BottomTabs } from "./components/BottomTabs";
import { NavHeader } from "./components/NavHeader";
import type { TabId } from "./lib/types";

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabId>("play");
  const game = useGame();
  const profile = useProfile();

  if (game.isAuthLoading) return <LoadingScreen />;

  return (
    <>
      <NavHeader />
      {activeTab === "play" && <PlayScreen game={game} />}
      {activeTab === "profile" && <ProfileScreen profile={profile} />}

      <BottomTabs activeTab={activeTab} onTabChange={setActiveTab} avatarUrl={profile.userProfile?.avatar_url} />
    </>
  );
}