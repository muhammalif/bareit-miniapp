


export function LoadingScreen() {
    return (
        <main
            className="bareit-bg flex items-center justify-center relative overflow-hidden"
        >

            <div className="flex flex-col items-center z-10">
                <div className="flex gap-4 mb-6">
                    {['🔥', '🎲', '🤪'].map((emoji, i) => (
                        <span key={i} className="loading-emoji" style={{ animationDelay: `${i * 0.2}s` }}>{emoji}</span>
                    ))}
                </div>
                <p className="bareit-gradient-text text-[1.1rem]">Getting ready for chaos...</p>
                <p className="text-[0.75rem] text-white/35 mt-2">verifying your farcaster identity 🔐</p>
            </div>
        </main>
    );
}
