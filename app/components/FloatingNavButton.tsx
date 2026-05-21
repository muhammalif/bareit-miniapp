"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { User, Gamepad2, Zap, ScrollText } from "lucide-react";
import type { TabId } from "@/app/lib/types";
import { AnimatedNumber } from "@/app/components/AnimatedNumber";

interface Props {
    activeTab: TabId;
    onSwitch: (tab: TabId) => void;
    avatarUrl?: string;
    xp?: number;
    isConnected: boolean;
    isSigningIn?: boolean;
    onConnectWallet: () => void;
}

export function FloatingNavButton({
    activeTab,
    onSwitch,
    avatarUrl,
    xp,
    isConnected,
    isSigningIn,
    onConnectWallet,
}: Props) {
    const isPlay = activeTab === "play";
    const isProfile = activeTab === "profile";
    const isHistory = activeTab === "history";

    return (
        <>
            {isPlay ? (
                <motion.button
                    whileTap={{ scale: 0.9 }}
                    className={isConnected && avatarUrl ? "floating-avatar-only" : isConnected ? "floating-nav-btn" : "floating-nav-btn floating-nav-btn--pill"}
                    onClick={isConnected ? () => onSwitch("profile") : onConnectWallet}
                >
                    {isConnected ? (
                        <>
                            {avatarUrl ? (
                                <Image
                                    src={avatarUrl}
                                    alt="Profile"
                                    className="floating-nav-avatar"
                                    width={44}
                                    height={44}
                                />
                            ) : (
                                <User className="w-5 h-5" />
                            )}
                        </>
                    ) : (
                        <>
                            <span className="floating-nav-label">
                                {isSigningIn ? "Connecting..." : "Connect Wallet"}
                            </span>
                        </>
                    )}
                </motion.button>
            ) : isProfile ? (
                /* Profile screen: Play button on the left */
                <motion.button
                    whileTap={{ scale: 0.9 }}
                    className="floating-nav-btn"
                    onClick={() => onSwitch("play")}
                >
                    <Gamepad2 className="w-5 h-5" />
                </motion.button>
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
