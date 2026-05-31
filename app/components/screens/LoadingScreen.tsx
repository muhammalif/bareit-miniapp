import Image from "next/image";

export function LoadingScreen() {
    return (
        <main className="bareit-bg flex items-center justify-center relative overflow-hidden">
            <div className="flex flex-col items-center z-10">
                <Image src="/bareit-logo.png" alt="BareIt" width={140} height={140} className="mb-6" priority />
                <div className="loading-spinner mb-6" />
                <p className="text-ref-text text-[1.1rem] font-bold">Getting ready for chaos...</p>
            </div>
        </main>
    );
}
