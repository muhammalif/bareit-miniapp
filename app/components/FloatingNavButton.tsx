"use client";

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
                        <img
                            src={avatarUrl}
                            alt="Profile"
                            className="floating-nav-avatar"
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
                    <span style={{ fontSize: '1.2rem' }}>🎮</span>
                    <span className="floating-nav-label">Play</span>
                </button>
            )}

            {/* XP Badge — only on Play screen */}
            {isPlay && (
                <div className="xp-badge">
                    <span>⚡</span>
                    <span>{xp ?? 0}</span>
                </div>
            )}
        </>
    );
}
