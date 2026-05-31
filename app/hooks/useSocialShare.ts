import { useCallback, useMemo } from "react";
import toast from "react-hot-toast";

export type Platform = "x" | "warpcast" | "copy" | "native";

export function useSocialShare() {
  const canNativeShare = useMemo(() => {
    if (typeof navigator === "undefined") return false;
    return "share" in navigator && typeof navigator.share === "function";
  }, []);

  const shareToPlatform = useCallback(
    async (platform: Platform, text: string, url?: string) => {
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
            if ((err as Error).name !== "AbortError") {
              console.error("Share failed:", err);
            }
          }
        } else {
          toast.error("Native sharing not supported on this device");
        }
        return;
      }

      const encodedText = encodeURIComponent(text);

      if (platform === "x") {
        window.open(`https://twitter.com/intent/tweet?text=${encodedText}`, "_blank", "noopener,noreferrer");
      } else if (platform === "warpcast") {
        window.open(`https://warpcast.com/~/compose?text=${encodedText}`, "_blank", "noopener,noreferrer");
      } else if (platform === "copy") {
        if (typeof navigator !== "undefined" && navigator.clipboard) {
          navigator.clipboard.writeText(text).then(
            () => toast.success("Copied to clipboard!"),
            () => toast.error("Failed to copy")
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
