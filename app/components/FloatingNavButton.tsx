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
            ) : (
                /* Profile screen: styled Play button */
                <button
                    className="floating-nav-btn"
                    onClick={() => onSwitch("play")}
                >
                    <span className="text-[1.2rem]">🎮</span>
                    <span className="floating-nav-label">Play</span>
                </button>
            )}

            {/* /harden H-5: Descriptive aria-label on XP badge for screen readers */}
            {isPlay && (
                <div className="xp-badge" aria-label={`${xp ?? 0} XP earned`} role="status">
                    <span aria-hidden="true">⚡</span>
                    <span>{xp ?? 0}</span>
                </div>
            )}
        </>
    );
}
