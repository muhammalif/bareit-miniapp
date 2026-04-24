import { useCallback, useMemo } from "react";
import toast from "react-hot-toast";

export type Platform = "x" | "warpcast" | "copy" | "native";

export function useSocialShare() {
  // Detect if native share API is available (mobile devices)
  const canNativeShare = useMemo(() => {
    if (typeof navigator === "undefined") return false;
    return "share" in navigator && typeof navigator.share === "function";
  }, []);

  const shareToPlatform = useCallback(
    async (platform: Platform, text: string, url?: string) => {
      // Native share (mobile OS share sheet) - best UX on mobile
      if (platform === "native") {
        if (canNativeShare) {
          try {
            await navigator.share({
              title: "BareIt - Truth or Dare",
              text,
              url: url || window.location.origin,
            });
            toast.success("Shared!");
          } catch (err) {
            // User cancelled or share failed - don't show error
            if ((err as Error).name !== "AbortError") {
              console.error("Share failed:", err);
            }
          }
        } else {
          toast.error("Native sharing not supported on this device");
        }
        return;
      }

      // Basic cleanup of text for intent URLs
      const encodedText = encodeURIComponent(text);

      if (platform === "x") {
        // Twitter Web Intent
        const intentUrl = `https://twitter.com/intent/tweet?text=${encodedText}`;
        window.open(intentUrl, "_blank", "noopener,noreferrer");
      } else if (platform === "warpcast") {
        // Warpcast Compose Intent
        const intentUrl = `https://warpcast.com/~/compose?text=${encodedText}`;
        window.open(intentUrl, "_blank", "noopener,noreferrer");
      } else if (platform === "copy") {
        // Fallback to copy clipboard
        if (typeof navigator !== "undefined" && navigator.clipboard) {
          navigator.clipboard.writeText(text).then(
            () => {
              toast.success("Copied to clipboard!");
            },
            () => {
              toast.error("Failed to copy");
            }
          );
        } else {
          toast.error("Clipboard API not supported");
        }
      }
    },
    [canNativeShare]
  );

  return { shareToPlatform, canNativeShare };
}
