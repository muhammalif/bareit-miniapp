"use client";

import { AlertTriangle, RefreshCcw } from "lucide-react";

export default function GlobalError({
  error: _error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body>
        <div className="flex h-[100dvh] flex-col items-center justify-center bg-zinc-950 p-6 text-center text-zinc-100">
          <div className="mb-6 rounded-full bg-red-500/20 p-4 shadow-[0_0_30px_rgba(239,68,68,0.3)]">
            <AlertTriangle className="h-12 w-12 text-red-500" />
          </div>

          <h2 className="mb-3 text-2xl font-bold tracking-tight text-white drop-shadow-md">
            Critical App Error
          </h2>
          
          <p className="mb-8 max-w-[300px] text-sm text-zinc-400">
            Something went terribly wrong at the root level.
          </p>

          <button
            onClick={() => reset()}
            className="group relative flex w-full max-w-[200px] items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 px-6 py-3 font-semibold text-white shadow-lg transition-all hover:scale-[1.02] active:scale-95"
          >
            <RefreshCcw className="h-4 w-4 transition-transform group-hover:rotate-180" />
            <span>Restart App</span>
          </button>
        </div>
      </body>
    </html>
  );
}
