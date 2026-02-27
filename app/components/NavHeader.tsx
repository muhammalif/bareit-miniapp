"use client";

import { useState } from "react";
import { Sun, Moon } from "lucide-react";
import { farcasterConfig } from "../../farcaster.config";

export function NavHeader() {
    const [isDark, setIsDark] = useState(true);

    return (
        <header className="nav-header">
            <div className="nav-header-inner">
                <div className="nav-logo">
                    <span className="bareit-title" style={{ fontSize: '1.4rem' }}>
                        {farcasterConfig.miniapp.name}
                    </span>
                    <span style={{ fontSize: '1.2rem' }}>🎲</span>
                </div>
                <button
                    className="nav-theme-btn"
                    onClick={() => setIsDark(!isDark)}
                    aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
                >
                    {isDark ? <Sun size={18} /> : <Moon size={18} />}
                </button>
            </div>
        </header>
    );
}
