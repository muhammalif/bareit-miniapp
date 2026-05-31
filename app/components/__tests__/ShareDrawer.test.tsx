import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ShareDrawer } from "@/app/components/ShareDrawer";

// Mock framer-motion
vi.mock("framer-motion", () => ({
    motion: {
        div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
        button: ({ children, ...props }: any) => <button {...props}>{children}</button>,
    },
    AnimatePresence: ({ children }: any) => <>{children}</>,
}));

// Mock next/image
vi.mock("next/image", () => ({
    __esModule: true,
    default: (props: any) => <img {...props} alt="" />,
}));

// Mock useSocialShare — dynamic via mockReturnValue
import { useSocialShare } from "@/app/hooks/useSocialShare";
const mockShareToPlatform = vi.fn();
vi.mock("@/app/hooks/useSocialShare", () => ({
    useSocialShare: vi.fn(),
}));

const SHARE_TEXT = "Check out BareIt!";
const onClose = vi.fn();

describe("ShareDrawer", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        // Default mock — specific tests override via mockReturnValue
        (useSocialShare as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
            shareToPlatform: mockShareToPlatform,
            canNativeShare: false,
        });
    });

    afterEach(() => {
        document.body.style.overflow = "";
    });

    describe("when closed", () => {
        it("renders nothing", () => {
            render(<ShareDrawer isOpen={false} onClose={onClose} shareText={SHARE_TEXT} />);
            expect(screen.queryByText("Share the Fun!")).not.toBeInTheDocument();
        });
    });

    describe("desktop (canNativeShare=false)", () => {
        beforeEach(() => {
            (useSocialShare as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
                shareToPlatform: mockShareToPlatform,
                canNativeShare: false,
            });
        });

        it("shows desktop labels", () => {
            render(<ShareDrawer isOpen={true} onClose={onClose} shareText={SHARE_TEXT} />);
            expect(screen.getByText("Share the Fun!")).toBeInTheDocument();
            expect(screen.getByText("Share to X")).toBeInTheDocument();
            expect(screen.getByText("Share to Farcaster")).toBeInTheDocument();
            expect(screen.queryByText("Share Your Proof")).not.toBeInTheDocument();
        });

        it("calls shareToPlatform with X", async () => {
            const user = userEvent.setup();
            render(<ShareDrawer isOpen={true} onClose={onClose} shareText={SHARE_TEXT} />);
            await user.click(screen.getByText("Share to X"));
            expect(mockShareToPlatform).toHaveBeenCalledWith("x", SHARE_TEXT);
        });

        it("calls shareToPlatform with Copy", async () => {
            const user = userEvent.setup();
            render(<ShareDrawer isOpen={true} onClose={onClose} shareText={SHARE_TEXT} />);
            await user.click(screen.getByText("Copy Text"));
            expect(mockShareToPlatform).toHaveBeenCalledWith("copy", SHARE_TEXT);
        });

        it("closes on Maybe Later", async () => {
            const user = userEvent.setup();
            render(<ShareDrawer isOpen={true} onClose={onClose} shareText={SHARE_TEXT} />);
            await user.click(screen.getByText("Maybe Later"));
            expect(onClose).toHaveBeenCalledOnce();
        });
    });

    describe("mobile (canNativeShare=true)", () => {
        beforeEach(() => {
            (useSocialShare as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
                shareToPlatform: mockShareToPlatform,
                canNativeShare: true,
            });
        });

        it("shows native share button", () => {
            render(<ShareDrawer isOpen={true} onClose={onClose} shareText={SHARE_TEXT} />);
            expect(screen.getByText("Share Your Proof")).toBeInTheDocument();
            expect(screen.getByText("X")).toBeInTheDocument();
            expect(screen.getByText("Farcaster")).toBeInTheDocument();
        });

        it("calls shareToPlatform and onClose via X", async () => {
            const user = userEvent.setup();
            render(<ShareDrawer isOpen={true} onClose={onClose} shareText={SHARE_TEXT} />);
            await user.click(screen.getByText("X"));
            expect(mockShareToPlatform).toHaveBeenCalledWith("x", SHARE_TEXT);
            expect(onClose).toHaveBeenCalled();
        });
    });

    describe("body scroll", () => {
        beforeEach(() => {
            (useSocialShare as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
                shareToPlatform: mockShareToPlatform,
                canNativeShare: false,
            });
        });

        it("prevents scroll when open", () => {
            render(<ShareDrawer isOpen={true} onClose={onClose} shareText={SHARE_TEXT} />);
            expect(document.body.style.overflow).toBe("hidden");
        });

        it("restores scroll on close", () => {
            const { rerender } = render(
                <ShareDrawer isOpen={true} onClose={onClose} shareText={SHARE_TEXT} />
            );
            rerender(<ShareDrawer isOpen={false} onClose={onClose} shareText={SHARE_TEXT} />);
            expect(document.body.style.overflow).toBe("auto");
        });
    });
});
