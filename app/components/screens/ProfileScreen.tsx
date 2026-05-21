
import Image from "next/image";
import { Flame, Trophy, Dices, Crown, Medal } from "lucide-react";
import type { ProfileState } from "@/app/hooks/useProfile";
import { AnimatedNumber } from "@/app/components/AnimatedNumber";

interface Props {
    profile: ProfileState;
}

export function ProfileScreen({ profile }: Props) {
    const { userProfile, leaderboard, isLoading } = profile;

    const avatarUrl = userProfile?.pfp_url;

    return (
        <main className="flex flex-col min-h-screen relative overflow-hidden" style={{ background: 'var(--ref-bg-warm)' }}>

            {/* ===== HERO SECTION ===== */}
            <div className="profile-hero">
                {/* Blurred avatar as background */}
                {avatarUrl && (
                    <div
                        className="profile-hero-bg"
                        style={{ backgroundImage: `url(${avatarUrl})` }}
                    />
                )}

                {/* Gradient overlay for text readability */}
                <div className="profile-hero-overlay" />

                {/* Hero content */}
                <div className="profile-hero-content">
                    {/* Avatar circle — /optimize M-7: Next.js Image for CLS prevention + lazy loading */}
                    <div className="profile-hero-avatar slide-up">
                        {avatarUrl ? (
                            <Image
                                src={avatarUrl}
                                alt={`Profile picture for ${userProfile?.display_name || userProfile?.username || 'user'}`}
                                width={90}
                                height={90}
                                className="w-full h-full object-cover rounded-full"
                                priority
                            />
                        ) : (
                            <Dices className="w-16 h-16 text-white/50" />
                        )}
                    </div>

                    {/* Username */}
                    <h1 className="profile-hero-name slide-up">
                        {isLoading ? '...' : userProfile?.display_name || `@${userProfile?.username || 'anonymous'}`}
                    </h1>
                    {userProfile?.display_name && (
                        <p style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.4)', marginTop: '4px' }} className="slide-up">
                            @{userProfile.username}
                        </p>
                    )}

                    {/* /critique H-3: Stats are character attributes, not a KPI dashboard.
                        Labels simplified to "XP" (not "Total XP") to feel less corporate. */}
                    <div className="profile-stats-bar slide-up-1">
                        <div className="profile-stat-cell profile-stat-xp">
                            <span className="profile-stat-big"><AnimatedNumber value={userProfile?.total_xp ?? 0} /></span>
                            <span className="profile-stat-label">XP</span>
                        </div>
                        <div className="profile-stat-divider" />
                        <div className="profile-stat-cell">
                            <span className="profile-stat-medium">
                                {userProfile?.rank ? `#${userProfile.rank}` : '—'}
                            </span>
                            <span className="profile-stat-label">Rank</span>
                        </div>
                        <div className="profile-stat-divider" />
                        <div className="profile-stat-cell">
                            <span className="profile-stat-medium flex items-center justify-center gap-1">
                                <Flame className={(userProfile?.streak_count ?? 0) > 0 ? "w-4 h-4 icon-flame-glow text-orange-500" : "w-4 h-4 text-ref-text/40"} />
                                {userProfile?.streak_count ?? 0}
                            </span>
                            <span className="profile-stat-label">Streak</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* ===== BOTTOM CARD — LEADERBOARD ===== */}
            <div className="profile-bottom-card slide-up-2">
                <h3 className="text-ref-text font-bold text-[1.1rem] mb-4 flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-yellow-500" /> Leaderboard
                </h3>

                <div className="flex flex-col gap-2">
                    {isLoading ? (
                        Array.from({ length: 5 }).map((_, i) => (
                            <div key={i} className="skeleton-row" />
                        ))
                    ) : leaderboard.length === 0 ? (
                        <div className="leaderboard-empty">
                            <Dices className="w-10 h-10 mx-auto mb-3 text-ref-text/30" />
                            <p className="text-ref-text/50 text-[0.875rem]">No players yet. Be the first degen!</p>
                        </div>
                    ) : (
                        leaderboard.map((entry) => {
                            const entryWallet = entry.wallet_address?.toLowerCase();
                            const currentWallet = userProfile?.wallet_address?.toLowerCase();
                            const isCurrentUser = !!entryWallet && !!currentWallet && entryWallet === currentWallet;
                            const rowKey = entry.wallet_address
                                ? `wallet-${entry.wallet_address.toLowerCase()}`
                                : `legacy-${entry.fid ?? "unknown"}-${entry.rank}`;
                            const RankIcon = entry.rank === 1 ? Crown : entry.rank <= 3 ? Medal : null;
                            const rankColor = entry.rank === 1 ? 'text-yellow-500' : entry.rank === 2 ? 'text-gray-400' : entry.rank === 3 ? 'text-amber-600' : '';
                            return (
                                <div key={rowKey} className={`leaderboard-row ${isCurrentUser ? 'leaderboard-you' : ''}`}>
                                    <div className="lb-rank">
                                        {RankIcon ? <RankIcon className={`w-5 h-5 ${rankColor}`} /> : <span>#{entry.rank}</span>}
                                    </div>
                                    <div className="lb-user">
                                        <span className="lb-username">@{entry.username}</span>
                                        {isCurrentUser && <span className="lb-you-badge">YOU</span>}
                                    </div>
                                    <div className="lb-xp">
                                        <span className="font-bold text-ref-orange">{entry.total_xp}</span>
                                        <span className="text-[0.6rem] text-ref-text/40">XP</span>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </main>
    );
}
