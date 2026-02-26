import { FloatingEmojis } from "./FloatingEmojis";

export function ChaosScreen() {
    return (
        <main className="bareit-bg" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px', paddingBottom: '112px', position: 'relative', overflow: 'hidden', minHeight: '100vh' }}>
            <FloatingEmojis />

            <div className="slide-up" style={{ textAlign: 'center', zIndex: 10, maxWidth: '320px' }}>
                <span style={{ fontSize: '4rem', display: 'block', marginBottom: '20px', animation: 'wiggle 2s ease-in-out infinite' }}>⚔️</span>
                <h1 className="bareit-gradient-text" style={{ fontSize: '2rem', marginBottom: '12px' }}>Chaos Mode</h1>
                <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '24px' }}>
                    Tag your friends. Send them dares. Watch them suffer.
                </p>

                <div className="coming-soon-card">
                    <span style={{ fontSize: '1.5rem', marginBottom: '8px', display: 'block' }}>🚧</span>
                    <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#FFD93D', marginBottom: '6px' }}>Coming Soon</h3>
                    <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.35)', lineHeight: 1.5 }}>
                        Challenge your Farcaster mutuals directly. Pick a friend, send them a dare, and see if they survive.
                    </p>
                </div>

                <div style={{ marginTop: '24px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div className="chaos-feature-item">
                        <span>🎯</span> <span>Target specific friends</span>
                    </div>
                    <div className="chaos-feature-item">
                        <span>📢</span> <span>Public dare challenges</span>
                    </div>
                    <div className="chaos-feature-item">
                        <span>🏅</span> <span>Earn bonus XP for social dares</span>
                    </div>
                </div>
            </div>
        </main>
    );
}
