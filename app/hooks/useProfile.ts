"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/app/hooks/useAuth";
import { fetchUserProfile, fetchLeaderboard } from "@/app/lib/queries";
import type { UserProfile, LeaderboardEntry } from "@/app/lib/types";

/**
 * useProfile — User profile & leaderboard hook
 *
 * Phase 4 Migration:
 * - Removed legacy mini-app context lookups for fid / username / pfpUrl
 * - Added: useAuth() for wallet address as primary identity
 * - fetchUserProfile now queries by wallet_address (not fid)
 * - fetchLeaderboard now returns wallet_address as primary identity
 */
export function useProfile() {
    const { address, isConnected } = useAuth();

    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
    const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // Derive a display username from wallet address (short form)
    // In the future this can be replaced by ENS/basename resolution
    const displayUsername = address
        ? `${address.slice(0, 6)}...${address.slice(-4)}`
        : "degen";

    const loadData = useCallback(async () => {
        setIsLoading(true);
        try {
            const [profileData, lbData] = await Promise.all([
                address ? fetchUserProfile(address) : Promise.resolve(null),
                fetchLeaderboard(20),
            ]);

            // Map leaderboard with ranks
            const mappedLeaderboard: LeaderboardEntry[] = lbData.map((entry, i) => ({
                rank: i + 1,
                wallet_address: entry.wallet_address,
                fid: entry.fid,           // backward compat for old rows
                username: entry.username || (entry.wallet_address
                    ? `${entry.wallet_address.slice(0, 6)}...${entry.wallet_address.slice(-4)}`
                    : "degen"),
                display_name: entry.display_name,
                total_xp: entry.total_xp,
                pfp_url: entry.pfp_url,
            }));

            setLeaderboard(mappedLeaderboard);

            // Find user rank in leaderboard (match by wallet_address)
            const userRank = address
                ? mappedLeaderboard.find(
                      e => e.wallet_address?.toLowerCase() === address.toLowerCase()
                  )?.rank
                : undefined;

            setUserProfile({
                wallet_address: address || "",
                username: profileData?.username || displayUsername,
                display_name: profileData?.display_name,
                pfp_url: profileData?.pfp_url || undefined,
                total_xp: profileData?.total_xp || 0,
                streak_count: profileData?.streak_count || 0,
                rank: userRank,
            });
        } catch (error) {
            console.error("Failed to load profile data:", error);
        } finally {
            setIsLoading(false);
        }
    }, [address, displayUsername]);

    useEffect(() => {
        // Load profile once we know wallet connection status
        // (even if not connected — load leaderboard at least)
        loadData();
    }, [loadData]);

    // If user disconnects, clear profile
    useEffect(() => {
        if (!isConnected) {
            setUserProfile(null);
        }
    }, [isConnected]);

    return {
        userProfile,
        leaderboard,
        isLoading,
        refetch: loadData,
    };
}

export type ProfileState = ReturnType<typeof useProfile>;
