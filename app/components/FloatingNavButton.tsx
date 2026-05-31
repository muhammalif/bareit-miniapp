"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { Gamepad2, Zap, ScrollText } from "lucide-react";
import type { TabId } from "@/app/lib/types";
import { AnimatedNumber } from "@/app/components/AnimatedNumber";
import { ProfileDropdown } from "@/app/components/ProfileDropdown";

interface Props {
    activeTab: TabId;
    onSwitch: (tab: TabId) => void;
    avatarUrl?: string;
    xp?: number;
    isConnected: boolean;
    isSigningIn?: boolean;
    onConnectWallet: () => void;
    onDisconnect: () => void;
}

export function FloatingNavButton({
    activeTab,
    onSwitch,
    avatarUrl,
    xp,
    isConnected,
    isSigningIn,
    onConnectWallet,
    onDisconnect,
}: Props) {
    const isPlay = activeTab === "play";
    const isProfile = activeTab === "profile";
    const isHistory = activeTab === "history";

    return (
        <>
            {isPlay ? (
                isConnected ? (
                    <ProfileDropdown
                        onProfile={() => onSwitch("profile")}
                        profileLabel="Profile"
                        onDisconnect={onDisconnect}
                        trigger={
                            <motion.div
                                whileTap={{ scale: 0.9 }}
                                className={avatarUrl ? "floating-avatar-only" : "floating-nav-btn"}
                            >
                                {avatarUrl ? (
                                    <Image
                                        src={avatarUrl}
                                        alt="Profile"
                                        className="floating-nav-avatar"
                                        width={44}
                                        height={44}
                                    />
                                ) : (
                                    <div className="floating-nav-avatar-fallback">👤</div>
                                )}
                            </motion.div>
                        }
                    />
                ) : (
                    <motion.button
                        whileTap={{ scale: 0.9 }}
                        className="floating-nav-btn floating-nav-btn--pill"
                        onClick={onConnectWallet}
                    >
                        <span className="floating-nav-label">
                            {isSigningIn ? "Connecting..." : "Connect Wallet"}
                        </span>
                    </motion.button>
                )
            ) : isProfile ? (
                <ProfileDropdown
                    onProfile={() => onSwitch("play")}
                    profileLabel="Lobby"
                    onDisconnect={onDisconnect}
                    trigger={
                        <motion.div
                            whileTap={{ scale: 0.9 }}
                            className="floating-nav-btn"
                        >
                            <Gamepad2 className="w-5 h-5" />
                        </motion.div>
                    }
                />
            ) : isHistory ? (
                /* History screen: no floating nav — header has its own back button */
                null
            ) : null}

            {/* XP badge — play screen only */}
            {isPlay && (
                <div className="xp-badge" aria-label={`${xp ?? 0} XP earned`} role="status">
                    <Zap className="w-4 h-4" />
                    <AnimatedNumber value={xp ?? 0} />
                </div>
            )}

            {/* History button — profile screen only, on the right */}
            {isProfile && (
                <motion.button
                    whileTap={{ scale: 0.9 }}
                    className="floating-history-btn"
                    onClick={() => onSwitch("history")}
                    aria-label="Challenge History"
                >
                    <ScrollText className="w-5 h-5" />
                </motion.button>
            )}
        </>
    );
}
