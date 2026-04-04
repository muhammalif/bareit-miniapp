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
    const avatarUrl = context?.user?.pfpUrl; // From Farcaster SDK (always fresh)

    const loadData = useCallback(async () => {
        setIsLoading(true);
        try {
            const [profileData, lbData] = await Promise.all([
                fid ? fetchUserProfile(fid) : Promise.resolve(null),
                fetchLeaderboard(20),
            ]);

            // Map leaderboard with ranks — avatar from Supabase for other users
            const mappedLeaderboard = lbData.map((entry, i) => ({
                rank: i + 1,
                fid: entry.fid,
                username: entry.username,
                display_name: entry.display_name,
                total_xp: entry.total_xp,
                pfp_url: entry.pfp_url,
            }));

            setLeaderboard(mappedLeaderboard);

            // Find user rank from leaderboard, or undefined if not in top X
            const userRank = mappedLeaderboard.find(e => e.fid === fid)?.rank;

            // Build user profile — avatar from SDK, data from Supabase
            setUserProfile({
                fid: fid || 0,
                username,
                display_name: profileData?.display_name,
                pfp_url: avatarUrl, // SDK avatar for current user
                total_xp: profileData?.total_xp || 0,
                streak_count: profileData?.streak_count || 0,
                rank: userRank,
            });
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
