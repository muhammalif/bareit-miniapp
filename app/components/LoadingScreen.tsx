import { FloatingEmojis } from "./FloatingEmojis";

export function LoadingScreen() {
    return (
        <main
            className="bareit-bg"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' }}
        >
            <FloatingEmojis />
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 10 }}>
                <div style={{ display: 'flex', gap: '16px', marginBottom: '24px' }}>
                    {['🔥', '🎲', '🤪'].map((emoji, i) => (
                        <span key={i} className="loading-emoji" style={{ animationDelay: `${i * 0.2}s` }}>{emoji}</span>
                    ))}
                </div>
                <p className="bareit-gradient-text" style={{ fontSize: '1.1rem' }}>Getting ready for chaos...</p>
                <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.35)', marginTop: '8px' }}>verifying your farcaster identity 🔐</p>
            </div>
        </main>
    );
}
