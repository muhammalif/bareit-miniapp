"use client";

import type { TabId } from "@/app/lib/types";

interface Props {
    activeTab: TabId;
    onSwitch: (tab: TabId) => void;
    avatarUrl?: string;
    username?: string;
    xp?: number;
}

export function FloatingNavButton({ activeTab, onSwitch, avatarUrl, username, xp }: Props) {
    const isPlay = activeTab === "play";

    return (
        <>
            <button
                className="floating-nav-btn"
                onClick={() => onSwitch(isPlay ? "profile" : "play")}
            >
                {isPlay ? (
                    <>
                        {avatarUrl ? (
                            <img
                                src={avatarUrl}
                                alt="Profile"
                                className="floating-nav-avatar"
                            />
                        ) : (
                            <span className="floating-nav-avatar-fallback">👤</span>
                        )}
                        {username && <span className="floating-nav-label">{username}</span>}
                    </>
                ) : (
                    <>
                        <span style={{ fontSize: '1.2rem' }}>🎮</span>
                        <span className="floating-nav-label">Play</span>
                    </>
                )}
            </button>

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
