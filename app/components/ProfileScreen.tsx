
import type { ProfileState } from "@/app/hooks/useProfile";

interface Props {
    profile: ProfileState;
}

export function ProfileScreen({ profile }: Props) {
    const { userProfile, leaderboard, isLoading } = profile;

    return (
        <main className="bareit-bg" style={{ display: 'flex', flexDirection: 'column', padding: '20px', paddingTop: '80px', paddingBottom: '40px', position: 'relative', overflow: 'hidden', minHeight: '100vh' }}>

            {/* PAGE HEADER */}
            <div className="slide-up" style={{ textAlign: 'center', marginTop: '24px', marginBottom: '24px', zIndex: 10 }}>
                <h1 style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--ref-text)', marginBottom: '4px' }}>Your Profile</h1>
                <p style={{ color: 'var(--ref-orange)', fontSize: '0.85rem', fontWeight: 600 }}>flex your chaos stats 💪</p>
            </div>

            <div style={{ flex: 1, width: '100%', maxWidth: '380px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px', zIndex: 10 }}>

                {/* PROFILE CARD */}
                <section className="profile-card slide-up-1">
                    {isLoading ? (
                        <div className="skeleton-block" style={{ height: '120px' }} />
                    ) : (
                        <>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
                                <div className="profile-avatar">
                                    {userProfile?.avatar_url ? (
                                        <img src={userProfile.avatar_url} alt="avatar" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                                    ) : (
                                        <span style={{ fontSize: '2rem' }}>🎭</span>
                                    )}
                                </div>
                                <div>
                                    <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--ref-text)' }}>@{userProfile?.username}</h2>
                                    <p style={{ fontSize: '0.75rem', color: 'rgba(68, 57, 52, 0.5)' }}>FID: {userProfile?.fid || '—'}</p>
                                </div>
                            </div>

                            {/* STATS */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                                <div className="stat-box">
                                    <span className="stat-value" style={{ color: 'var(--ref-orange)' }}>{userProfile?.xp || 0}</span>
                                    <span className="stat-label">Total XP</span>
                                </div>
                                <div className="stat-box">
                                    <span className="stat-value" style={{ color: 'var(--ref-orange)' }}>{userProfile?.games_played || 0}</span>
                                    <span className="stat-label">Games</span>
                                </div>
                                <div className="stat-box">
                                    <span className="stat-value" style={{ color: 'var(--ref-orange)' }}>{userProfile?.rank || '—'}</span>
                                    <span className="stat-label">Rank</span>
                                </div>
                            </div>
                        </>
                    )}
                </section>

                {/* LEADERBOARD */}
                <section className="slide-up-2">
                    <h3 className="section-title" style={{ color: 'var(--ref-text)' }}>
                        <span style={{ fontSize: '0.85rem' }}>🏆</span> Global Leaderboard
                    </h3>

                    <div className="leaderboard-container">
                        {isLoading ? (
                            Array.from({ length: 5 }).map((_, i) => (
                                <div key={i} className="skeleton-row" />
                            ))
                        ) : leaderboard.length === 0 ? (
                            <div className="leaderboard-empty">
                                <span style={{ fontSize: '2.5rem', marginBottom: '12px', display: 'block' }}>🏜️</span>
                                <p style={{ color: 'rgba(68, 57, 52, 0.5)', fontSize: '0.875rem' }}>No players yet. Be the first degen!</p>
                            </div>
                        ) : (
                            leaderboard.map((entry) => {
                                const isCurrentUser = entry.fid === userProfile?.fid;
                                const rankEmoji = entry.rank === 1 ? '👑' : entry.rank === 2 ? '🥈' : entry.rank === 3 ? '🥉' : null;
                                return (
                                    <div key={entry.fid} className={`leaderboard-row ${isCurrentUser ? 'leaderboard-you' : ''}`}>
                                        <div className="lb-rank">
                                            {rankEmoji ? <span style={{ fontSize: '1.1rem' }}>{rankEmoji}</span> : <span>#{entry.rank}</span>}
                                        </div>
                                        <div className="lb-user">
                                            <span className="lb-username">@{entry.username}</span>
                                            {isCurrentUser && <span className="lb-you-badge">YOU</span>}
                                        </div>
                                        <div className="lb-xp">
                                            <span style={{ fontWeight: 700, color: 'var(--ref-orange)' }}>{entry.xp}</span>
                                            <span style={{ fontSize: '0.6rem', color: 'rgba(68, 57, 52, 0.4)' }}>XP</span>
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
