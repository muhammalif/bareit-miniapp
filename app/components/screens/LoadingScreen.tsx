


export function LoadingScreen() {
    return (
        <main
            className="bareit-bg flex items-center justify-center relative overflow-hidden"
        >

            <div className="flex flex-col items-center z-10">
                <div className="loading-spinner mb-6" />
                <p className="bareit-gradient-text text-[1.1rem]">Getting ready for chaos...</p>
            </div>
        </main>
    );
}
