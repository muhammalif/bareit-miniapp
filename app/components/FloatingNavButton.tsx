"use client";

import Image from "next/image";
import type { TabId } from "@/app/lib/types";

interface Props {
    activeTab: TabId;
    onSwitch: (tab: TabId) => void;
    avatarUrl?: string;
    xp?: number;
}

export function FloatingNavButton({ activeTab, onSwitch, avatarUrl, xp }: Props) {
    const isPlay = activeTab === "play";
    const isProfile = activeTab === "profile";
    const isHistory = activeTab === "history";

    return (
        <>
            {isPlay ? (
                <button
                    className="floating-avatar-only"
                    onClick={() => onSwitch("profile")}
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
                        <span className="floating-nav-avatar-fallback">👤</span>
                    )}
                </button>
            ) : isProfile ? (
                /* Profile screen: Play button on the left */
                <button
                    className="floating-nav-btn"
                    onClick={() => onSwitch("play")}
                >
                    <span className="text-[1.2rem]">🎮</span>
                    <span className="floating-nav-label">Play</span>
                </button>
            ) : isHistory ? (
                /* History screen: no floating nav — header has its own back button */
                null
            ) : null}

            {/* XP badge — play screen only */}
            {isPlay && (
                <div className="xp-badge" aria-label={`${xp ?? 0} XP earned`} role="status">
                    <span aria-hidden="true">⚡</span>
                    <span>{xp ?? 0}</span>
                </div>
            )}

            {/* History button — profile screen only, on the right */}
            {isProfile && (
                <button
                    className="floating-history-btn"
                    onClick={() => onSwitch("history")}
                    aria-label="Challenge History"
                >
                    <span className="text-[1.1rem]">📜</span>
                    <span className="floating-nav-label">History</span>
                </button>
            )}
        </>
    );
}

