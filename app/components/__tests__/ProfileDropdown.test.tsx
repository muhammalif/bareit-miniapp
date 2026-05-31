import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ProfileDropdown } from "@/app/components/ProfileDropdown";

// Mock framer-motion
vi.mock("framer-motion", () => ({
    motion: {
        div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    },
    AnimatePresence: ({ children }: any) => <>{children}</>,
}));

describe("ProfileDropdown", () => {
    const onProfile = vi.fn();
    const onDisconnect = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("renders the trigger button", () => {
        render(
            <ProfileDropdown
                onProfile={onProfile}
                onDisconnect={onDisconnect}
                trigger={<span data-testid="trigger">👤</span>}
            />
        );
        expect(screen.getByTestId("trigger")).toBeInTheDocument();
    });

    it("opens dropdown when trigger is clicked", async () => {
        const user = userEvent.setup();
        render(
            <ProfileDropdown
                onProfile={onProfile}
                onDisconnect={onDisconnect}
                trigger={<span data-testid="trigger">👤</span>}
            />
        );

        await user.click(screen.getByTestId("trigger"));
        expect(screen.getByText("Profile")).toBeInTheDocument();
        expect(screen.getByText("Disconnect")).toBeInTheDocument();
    });

    it("calls onProfile when Profile button is clicked", async () => {
        const user = userEvent.setup();
        render(
            <ProfileDropdown
                onProfile={onProfile}
                onDisconnect={onDisconnect}
                trigger={<span>👤</span>}
            />
        );

        await user.click(screen.getByText("👤"));
        await user.click(screen.getByText("Profile"));
        expect(onProfile).toHaveBeenCalledOnce();
    });

    it("calls onDisconnect when Disconnect button is clicked", async () => {
        const user = userEvent.setup();
        render(
            <ProfileDropdown
                onProfile={onProfile}
                onDisconnect={onDisconnect}
                trigger={<span>👤</span>}
            />
        );

        await user.click(screen.getByText("👤"));
        await user.click(screen.getByText("Disconnect"));
        expect(onDisconnect).toHaveBeenCalledOnce();
    });

    it("closes dropdown after clicking a menu item", async () => {
        const user = userEvent.setup();
        render(
            <ProfileDropdown
                onProfile={onProfile}
                onDisconnect={onDisconnect}
                trigger={<span>👤</span>}
            />
        );

        await user.click(screen.getByText("👤"));
        await user.click(screen.getByText("Profile"));

        // Dropdown should close — menu items no longer visible
        expect(screen.queryByText("Disconnect")).not.toBeInTheDocument();
    });

    it("uses lobby label when profileLabel is lobby", async () => {
        const user = userEvent.setup();
        render(
            <ProfileDropdown
                onProfile={onProfile}
                onDisconnect={onDisconnect}
                trigger={<span>👤</span>}
                profileLabel="Lobby"
            />
        );

        await user.click(screen.getByText("👤"));
        expect(screen.getByText("Lobby")).toBeInTheDocument();
        expect(screen.queryByText("Profile")).not.toBeInTheDocument();
    });
});
