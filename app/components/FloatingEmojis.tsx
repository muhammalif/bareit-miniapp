export function FloatingEmojis() {
    const emojis = ['🔥', '💀', '🎲', '⚡', '🌪️', '🎰', '🤪', '💣'];
    return (
        <div className="floating-emojis" aria-hidden="true">
            {emojis.map((emoji, i) => (
                <span
                    key={i}
                    className="floating-emoji"
                    style={{
                        left: `${8 + (i * 12)}%`,
                        top: `${5 + (i * 11) % 80}%`,
                        animationDelay: `${i * 0.5}s`,
                        animationDuration: `${3 + (i % 3)}s`,
                    }}
                >
                    {emoji}
                </span>
            ))}
        </div>
    );
}
