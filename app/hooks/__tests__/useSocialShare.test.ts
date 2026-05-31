import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useSocialShare } from "@/app/hooks/useSocialShare";
import toast from "react-hot-toast";

// Mock react-hot-toast
vi.mock("react-hot-toast", () => ({
    default: {
        success: vi.fn(),
        error: vi.fn(),
    },
}));

const mockToast = vi.mocked(toast);

describe("useSocialShare", () => {
    let originalOpen: typeof window.open;
    let originalClipboard: typeof navigator.clipboard;

    beforeEach(() => {
        originalOpen = window.open;
        originalClipboard = navigator.clipboard;
        window.open = vi.fn().mockReturnValue(null);
        vi.clearAllMocks();
    });

    afterEach(() => {
        window.open = originalOpen;
        Object.defineProperty(navigator, "clipboard", {
            value: originalClipboard,
            configurable: true,
        });
    });

    describe("canNativeShare", () => {
        it("returns false when navigator.share is not available", () => {
            const { result } = renderHook(() => useSocialShare());
            expect(result.current.canNativeShare).toBe(false);
        });

        it("returns true when navigator.share is available", () => {
            Object.defineProperty(navigator, "share", {
                value: vi.fn(),
                configurable: true,
                writable: true,
            });
            const { result } = renderHook(() => useSocialShare());
            expect(result.current.canNativeShare).toBe(true);
            delete (navigator as Record<string, unknown>).share;
        });
    });

    describe("shareToPlatform — native", () => {
        it("calls navigator.share when native share available", async () => {
            const shareMock = vi.fn().mockResolvedValue(undefined);
            Object.defineProperty(navigator, "share", {
                value: shareMock,
                configurable: true,
                writable: true,
            });

            const { result } = renderHook(() => useSocialShare());
            await act(async () => {
                await result.current.shareToPlatform("native", "test text", "https://test.com");
            });

            expect(shareMock).toHaveBeenCalledWith({
                title: "BareIt - Truth or Dare",
                text: "test text",
                url: "https://test.com",
            });
            expect(mockToast.success).toHaveBeenCalledWith("Shared!");
            delete (navigator as Record<string, unknown>).share;
        });

        it("shows error toast when native share not supported", async () => {
            const { result } = renderHook(() => useSocialShare());
            // canNativeShare = false by default in jsdom
            await act(async () => {
                await result.current.shareToPlatform("native", "text");
            });

            expect(mockToast.error).toHaveBeenCalledWith(
                "Native sharing not supported on this device"
            );
        });

        it("handles AbortError gracefully (user cancelled)", async () => {
            const shareMock = vi.fn().mockRejectedValue({ name: "AbortError" });
            Object.defineProperty(navigator, "share", {
                value: shareMock,
                configurable: true,
                writable: true,
            });

            const { result } = renderHook(() => useSocialShare());
            await act(async () => {
                await result.current.shareToPlatform("native", "text");
            });

            // No error toast for user cancellation
            expect(mockToast.error).not.toHaveBeenCalled();
            expect(mockToast.success).not.toHaveBeenCalled();
            delete (navigator as Record<string, unknown>).share;
        });
    });

    describe("shareToPlatform — X/Twitter", () => {
        it("opens Twitter intent URL with encoded text", async () => {
            const { result } = renderHook(() => useSocialShare());
            await act(async () => {
                await result.current.shareToPlatform("x", "hello world");
            });

            expect(window.open).toHaveBeenCalledWith(
                "https://twitter.com/intent/tweet?text=hello%20world",
                "_blank",
                "noopener,noreferrer"
            );
        });
    });

    describe("shareToPlatform — Warpcast", () => {
        it("opens Warpcast compose URL with encoded text", async () => {
            const { result } = renderHook(() => useSocialShare());
            await act(async () => {
                await result.current.shareToPlatform("warpcast", "test cast");
            });

            expect(window.open).toHaveBeenCalledWith(
                "https://warpcast.com/~/compose?text=test%20cast",
                "_blank",
                "noopener,noreferrer"
            );
        });
    });

    describe("shareToPlatform — copy", () => {
        it("copies text to clipboard successfully", async () => {
            const writeTextMock = vi.fn().mockResolvedValue(undefined);
            Object.defineProperty(navigator, "clipboard", {
                value: { writeText: writeTextMock },
                configurable: true,
                writable: true,
            });

            const { result } = renderHook(() => useSocialShare());
            await act(async () => {
                await result.current.shareToPlatform("copy", "copy this");
            });

            expect(writeTextMock).toHaveBeenCalledWith("copy this");
        });

        it("shows error toast on clipboard failure", async () => {
            const writeTextMock = vi.fn().mockRejectedValue(new Error("denied"));
            Object.defineProperty(navigator, "clipboard", {
                value: { writeText: writeTextMock },
                configurable: true,
                writable: true,
            });

            const { result } = renderHook(() => useSocialShare());
            await act(async () => {
                await result.current.shareToPlatform("copy", "copy this");
            });

            expect(mockToast.error).toHaveBeenCalledWith("Failed to copy");
        });
    });
});
