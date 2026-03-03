"use client";

import { useState, useEffect, useCallback } from "react";
import { useMiniApp } from "@/app/providers/MiniAppProvider";
import { fetchUserProfile, fetchLeaderboard } from "@/app/lib/queries";
import type { UserProfile, LeaderboardEntry } from "@/app/lib/types";

export function useProfile() {
    const { context } = useMiniApp();

    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
    const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const fid = context?.user?.fid;
    const username = context?.user?.username || "degen";
    const avatarUrl = context?.user?.pfpUrl;

    const loadData = useCallback(async () => {
        setIsLoading(true);
        try {
            const [profileData, lbData] = await Promise.all([
                fid ? fetchUserProfile(fid) : Promise.resolve(null),
                fetchLeaderboard(20),
            ]);

            // Build user profile
            setUserProfile({
                fid: fid || 0,
                username,
                avatar_url: avatarUrl,
                xp: profileData?.xp || 0,
                games_played: profileData?.games_played || 0,
            });

            // Map leaderboard with ranks
            setLeaderboard(
                lbData.map((entry, i) => ({
                    rank: i + 1,
                    fid: entry.fid,
                    username: entry.username,
                    xp: entry.xp,
                    avatar_url: entry.avatar_url,
                }))
            );
        } catch (error) {
            console.error("Failed to load profile data:", error);
        } finally {
            setIsLoading(false);
        }
    }, [fid, username, avatarUrl]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    return {
        userProfile,
        leaderboard,
        isLoading,
        refetch: loadData,
    };
}

export type ProfileState = ReturnType<typeof useProfile>;
