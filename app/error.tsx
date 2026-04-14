"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCcw } from "lucide-react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error
    console.error("Crash recovered by ErrorBoundary:", error);
  }, [error]);

  return (
    <div className="flex h-[100dvh] flex-col items-center justify-center bg-zinc-950 p-6 text-center text-zinc-100">
      <div className="mb-6 rounded-full bg-red-500/20 p-4 shadow-[0_0_30px_rgba(239,68,68,0.3)]">
        <AlertTriangle className="h-12 w-12 text-red-500" />
      </div>

      <h2 className="mb-3 text-2xl font-bold tracking-tight text-white drop-shadow-md">
        Oh snap! We hit a snag.
      </h2>
      
      <p className="mb-8 max-w-[300px] text-sm text-zinc-400">
        Our code just tripped and fell. Don&apos;t worry, even the best degens make mistakes.
      </p>

      <button
        onClick={() => reset()}
        className="group relative flex w-full max-w-[200px] items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 px-6 py-3 font-semibold text-white shadow-lg transition-all hover:scale-[1.02] active:scale-95"
      >
        <RefreshCcw className="h-4 w-4 transition-transform group-hover:rotate-180" />
        <span>Try Again</span>
      </button>

      <span className="mt-8 text-xs text-zinc-600">
        If this persists, try restarting the Mini App.
      </span>
    </div>
  );
}
