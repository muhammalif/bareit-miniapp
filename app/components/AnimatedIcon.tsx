"use client";

import { useEffect, useState } from "react";

export type AnimationType =
    | "float"      // gentle floating (default)
    | "swing"      // pendulum swing (swords)
    | "pulse"      // heartbeat pulse (mirror/reflect)
    | "spin"       // rotation (tornado, chaos)
    | "bounce"     // vertical bounce (slot/dice)
    | "flicker"    // flame flicker (fire)
    | "shake"      // shake side to side (skull)
    | "wave"       // wave effect (angel halo)
    | "rock"       // gentle rocking (laptop)
    | "pop";       // pop from center (megaphone/chat)

interface Props {
    emoji: string;
    animation?: AnimationType;
    isActive?: boolean;
    size?: string;
    className?: string;
}

export function AnimatedIcon({
    emoji,
    animation = "float",
    isActive = false,
    size = "5.5rem",
    className = "",
}: Props) {
    const [justActivated, setJustActivated] = useState(false);

    useEffect(() => {
        if (isActive) {
            setJustActivated(true);
            const timer = setTimeout(() => setJustActivated(false), 600);
            return () => clearTimeout(timer);
        }
    }, [isActive]);

    const animClass = isActive
        ? `anim-${animation} anim-active`
        : "anim-idle";

    const bounceClass = justActivated ? "anim-select-bounce" : "";

    return (
        <span
            className={`animated-icon ${animClass} ${bounceClass} ${className}`}
            style={{ fontSize: size, display: 'inline-block' }}
        >
            {emoji}
        </span>
    );
}
