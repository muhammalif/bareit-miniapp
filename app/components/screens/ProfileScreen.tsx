
import type { ProfileState } from "@/app/hooks/useProfile";

interface Props {
    profile: ProfileState;
}

export function ProfileScreen({ profile }: Props) {
    const { userProfile, leaderboard, isLoading } = profile;

    return (
        <main className="bareit-bg flex flex-col p-5 pt-20 pb-10 relative overflow-hidden min-h-screen">

            {/* PAGE HEADER */}
            <div className="slide-up text-center mt-6 mb-6 z-10">
                <h1 className="text-[2rem] font-[900] text-ref-text mb-1">Your Profile</h1>
                <p className="text-ref-orange text-[0.85rem] font-semibold">flex your chaos stats 💪</p>
            </div>

            <div className="flex-1 w-full max-w-[380px] mx-auto flex flex-col gap-5 z-10">

                {/* PROFILE CARD */}
                <section className="profile-card slide-up-1">
                    {isLoading ? (
                        <div className="skeleton-block h-[120px]" />
                    ) : (
                        <>
                            <div className="flex items-center gap-4 mb-5">
                                <div className="profile-avatar">
                                    {userProfile?.avatar_url ? (
                                        <img src={userProfile.avatar_url} alt="avatar" className="w-full h-full rounded-full object-cover" />
                                    ) : (
                                        <span className="text-[2rem]">🎭</span>
                                    )}
                                </div>
                                <div>
                                    <h2 className="text-[1.2rem] font-bold text-ref-text">@{userProfile?.username}</h2>
                                    <p className="text-[0.75rem] text-ref-text/50">FID: {userProfile?.fid || '—'}</p>
                                </div>
                            </div>

                            {/* STATS */}
                            <div className="grid grid-cols-3 gap-3">
                                <div className="stat-box">
                                    <span className="stat-value text-ref-orange">{userProfile?.xp || 0}</span>
                                    <span className="stat-label">Total XP</span>
                                </div>
                                <div className="stat-box">
                                    <span className="stat-value text-ref-orange">{userProfile?.games_played || 0}</span>
                                    <span className="stat-label">Games</span>
                                </div>
                                <div className="stat-box">
                                    <span className="stat-value text-ref-orange">{userProfile?.rank || '—'}</span>
                                    <span className="stat-label">Rank</span>
                                </div>
                            </div>
                        </>
                    )}
                </section>

                {/* LEADERBOARD */}
                <section className="slide-up-2">
                    <h3 className="section-title text-ref-text!">
                        <span className="text-[0.85rem]">🏆</span> Global Leaderboard
                    </h3>

                    <div className="leaderboard-container">
                        {isLoading ? (
                            Array.from({ length: 5 }).map((_, i) => (
                                <div key={i} className="skeleton-row" />
                            ))
                        ) : leaderboard.length === 0 ? (
                            <div className="leaderboard-empty">
                                <span className="text-[2.5rem] mb-3 block">🏜️</span>
                                <p className="text-ref-text/50 text-[0.875rem]">No players yet. Be the first degen!</p>
                            </div>
                        ) : (
                            leaderboard.map((entry) => {
                                const isCurrentUser = entry.fid === userProfile?.fid;
                                const rankEmoji = entry.rank === 1 ? '👑' : entry.rank === 2 ? '🥈' : entry.rank === 3 ? '🥉' : null;
                                return (
                                    <div key={entry.fid} className={`leaderboard-row ${isCurrentUser ? 'leaderboard-you' : ''}`}>
                                        <div className="lb-rank">
                                            {rankEmoji ? <span className="text-[1.1rem]">{rankEmoji}</span> : <span>#{entry.rank}</span>}
                                        </div>
                                        <div className="lb-user">
                                            <span className="lb-username">@{entry.username}</span>
                                            {isCurrentUser && <span className="lb-you-badge">YOU</span>}
                                        </div>
                                        <div className="lb-xp">
                                            <span className="font-bold text-ref-orange">{entry.xp}</span>
                                            <span className="text-[0.6rem] text-ref-text/40">XP</span>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </section>
            </div>
        </main>
    );
}
