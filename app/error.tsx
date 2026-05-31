"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  console.error("Page error:", error);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-4 p-6 text-center">
      <h2 className="text-2xl font-bold">Something went wrong</h2>
      <p className="text-ref-text/60 max-w-md">
        BareIt hit an unexpected error. Try refreshing the page.
      </p>
      <button onClick={reset} className="btn-ref-primary">
        Try Again
      </button>
    </div>
  );
}
