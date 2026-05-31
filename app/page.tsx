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

import { motion, AnimatePresence } from "framer-motion";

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.isSuccess, profile.refetch]);

  if (game.isAuthLoading) return <LoadingScreen />;

  const pageVariants = {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -10 },
  };

  return (
    <>
      <FloatingNavButton
        activeTab={activeTab}
        onSwitch={setActiveTab}
        avatarUrl={profile.userProfile?.pfp_url}
        xp={profile.userProfile?.total_xp}
        isConnected={game.isConnected}
        isSigningIn={game.isSigningIn}
        onConnectWallet={game.signIn}
        onDisconnect={game.signOut}
      />
      <AnimatePresence mode="wait">
        {activeTab === "play" && (
          <motion.div
            key="play"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.2 }}
            className="w-full h-full"
          >
            <PlayScreen game={game} />
          </motion.div>
        )}
        {activeTab === "profile" && (
          <motion.div
            key="profile"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.2 }}
            className="w-full h-full"
          >
            <ProfileScreen profile={profile} />
          </motion.div>
        )}
        {activeTab === "history" && (
          <motion.div
            key="history"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.2 }}
            className="w-full h-full"
          >
            <ChallengeHistoryScreen onBack={() => setActiveTab("profile")} />
          </motion.div>
        )}
      </AnimatePresence>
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
