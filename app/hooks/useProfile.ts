"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/app/hooks/useAuth";
import { fetchUserProfile } from "@/app/lib/queries";
import { fetchUserChallengeHistory, type ChallengeHistoryEntry } from "@/app/lib/queries";
import type { UserProfile, LeaderboardEntry } from "@/app/lib/types";

export function useProfile() {
  const { isConnected, address } = useAuth();
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [challengeHistory, setChallengeHistory] = useState<ChallengeHistoryEntry[]>([]);

  const fetchProfile = useCallback(async () => {
    if (!isConnected || !address) {
      setIsLoading(false);
      return;
    }

    try {
      const profile = await fetchUserProfile(address);

      if (profile) {
        setUserProfile({
          wallet_address: address,
          username: profile.username || address.slice(2, 8),
          display_name: profile.display_name,
          pfp_url: profile.pfp_url,
          total_xp: profile.total_xp,
          streak_count: profile.streak_count,
          rank: undefined,
        });
      }

      const history = await fetchUserChallengeHistory(address);
      setChallengeHistory(history);
    } catch (error) {
      console.error("Profile fetch failed:", error);
    } finally {
      setIsLoading(false);
    }
  }, [isConnected, address]);

  useEffect(() => {
    setUserProfile(null);
    setLeaderboard([]);
    setIsLoading(true);
    void fetchProfile();
  }, [fetchProfile]);

  return {
    userProfile,
    leaderboard,
    isLoading,
    refetch: fetchProfile,
    challengeHistory,
  };
}

export type ProfileState = ReturnType<typeof useProfile>;
