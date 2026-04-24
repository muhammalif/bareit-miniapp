"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { fetchUserChallengeHistory, type ChallengeHistoryEntry } from "@/app/lib/queries";
import { useAuth } from "@/app/hooks/useAuth";

// ── helpers ──────────────────────────────────────────────────────────
const STATUS_MAP: Record<string, { emoji: string; label: string; className: string }> = {
    COMPLETED: { emoji: "✅", label: "Completed", className: "history-badge-completed" },
    PENDING: { emoji: "⏳", label: "Pending", className: "history-badge-pending" },
    EXPIRED: { emoji: "💀", label: "Expired", className: "history-badge-expired" },
    FAILED: { emoji: "❌", label: "Failed", className: "history-badge-failed" },
    DECLINED: { emoji: "🚫", label: "Declined", className: "history-badge-declined" },
};

const MODE_EMOJI: Record<string, string> = {
    SOLO: "🎭",
    SOCIAL: "👥",
};

const TYPE_EMOJI: Record<string, string> = {
    truth_showdown: "🗣️",
    dare_chain: "🔥",
    solo_play: "🎲",
};

function timeAgo(dateString: string): string {
    const diff = Date.now() - new Date(dateString).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(dateString).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// ── component ────────────────────────────────────────────────────────
interface Props {
    onBack: () => void;
}

export function ChallengeHistoryScreen({ onBack }: Props) {
    const { address } = useAuth();
    const [history, setHistory] = useState<ChallengeHistoryEntry[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [filter, setFilter] = useState<"ALL" | "SOLO" | "SOCIAL">("ALL");

    const load = useCallback(async () => {
        if (!address) return;
        setIsLoading(true);
        const data = await fetchUserChallengeHistory(address);
        setHistory(data);
        setIsLoading(false);
    }, [address]);

    useEffect(() => {
        load();
    }, [load]);

    const filtered = filter === "ALL" ? history : history.filter((h) => h.mode === filter);

    const stats = {
        total: history.length,
        completed: history.filter((h) => h.status === "COMPLETED").length,
        totalXp: history.reduce((sum, h) => {
            if (h.status !== "COMPLETED") return sum;
            // Match on wallet address (primary identity post-migration)
            const isChallenger = h.challenger_wallet?.toLowerCase() === address?.toLowerCase();
            return sum + (isChallenger ? h.xp_challenger : h.xp_target);
        }, 0),
    };

    const containerVariants = {
        hidden: { opacity: 0 },
        show: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1,
            },
        },
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 20 },
        show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } },
    };

    return (
        <main className="flex flex-col min-h-screen" style={{ background: "var(--ref-bg-warm)" }}>
            {/* ── Header ── */}
            <div className="history-header slide-up">
                <motion.button whileTap={{ scale: 0.9 }} className="history-back-btn" onClick={onBack} aria-label="Go back to profile">
                    <span>←</span>
                    <span>Profile</span>
                </motion.button>
                <h1 className="history-title">Challenge History</h1>
                <p className="history-subtitle">
                    {stats.total} challenge{stats.total !== 1 ? "s" : ""} · {stats.completed} completed · ⚡ {stats.totalXp} XP earned
                </p>
            </div>

            {/* ── Filter Pills ── */}
            <div className="history-filters slide-up-1">
                {(["ALL", "SOLO", "SOCIAL"] as const).map((f) => (
                    <motion.button
                        whileTap={{ scale: 0.95 }}
                        key={f}
                        className={`history-filter-pill ${filter === f ? "history-filter-active" : ""}`}
                        onClick={() => setFilter(f)}
                    >
                        {f === "ALL" ? "📋" : MODE_EMOJI[f]} {f === "ALL" ? "All" : f === "SOLO" ? "Solo" : "Social"}
                    </motion.button>
                ))}
            </div>

            {/* ── List ── */}
            <motion.div variants={containerVariants} initial="hidden" animate="show" className="history-list slide-up-2">
                <AnimatePresence mode="popLayout">
                    {isLoading ? (
                        Array.from({ length: 5 }).map((_, i) => (
                            <motion.div variants={itemVariants} key={`skeleton-${i}`} className="history-skeleton" />
                        ))
                    ) : filtered.length === 0 ? (
                        <motion.div variants={itemVariants} key="empty" className="history-empty">
                            <span className="text-[2.5rem] mb-3 block">🏜️</span>
                            <p className="text-ref-text/50 text-[0.875rem]">
                                {filter === "ALL"
                                    ? "No challenges yet. Go play some!"
                                    : `No ${filter.toLowerCase()} challenges yet.`}
                            </p>
                        </motion.div>
                    ) : (
                        filtered.map((entry) => {
                            const status = STATUS_MAP[entry.status] ?? STATUS_MAP.PENDING;
                            // Match on wallet address (primary identity)
                            const isMeChallenger = entry.challenger_wallet?.toLowerCase() === address?.toLowerCase();
                            const role = entry.mode === "SOLO" ? "Player" : isMeChallenger ? "Challenger" : "Target";
                            const contentType = entry.content_library?.type ?? (entry.session_type === "truth_showdown" ? "truth" : "dare");

                            return (
                                <motion.div variants={itemVariants} key={entry.id} layout className="history-card">
                                    {/* Top row */}
                                    <div className="history-card-top">
                                        <div className="history-card-meta">
                                            <span className="history-type-badge">
                                                {TYPE_EMOJI[entry.session_type ?? "solo_play"]}{" "}
                                                {contentType === "truth" ? "Truth" : "Dare"}
                                            </span>
                                            <span className={`history-status-badge ${status.className}`}>
                                                {status.emoji} {status.label}
                                            </span>
                                        </div>
                                        <span className="history-time">{timeAgo(entry.created_at)}</span>
                                    </div>

                                    {/* Content */}
                                    <p className="history-content">
                                        {entry.content_library?.content ?? "Challenge content unavailable"}
                                    </p>

                                    {/* Bottom row */}
                                    <div className="history-card-bottom">
                                        <div className="history-tags">
                                            <span className="history-tag">{MODE_EMOJI[entry.mode]} {entry.mode}</span>
                                            <span className="history-tag">📌 {entry.category}</span>
                                            <span className="history-tag">🎯 {role}</span>
                                        </div>
                                        {entry.status === "COMPLETED" && (
                                            <span className="history-xp">
                                                ⚡ +{isMeChallenger ? entry.xp_challenger : entry.xp_target}
                                            </span>
                                        )}
                                    </div>

                                    {/* Proof link */}
                                    {entry.proof_tx_hash && (
                                        <a
                                            href={`https://sepolia.basescan.org/tx/${entry.proof_tx_hash}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="history-proof-link"
                                        >
                                            🔗 View onchain proof
                                        </a>
                                    )}
                                </motion.div>
                            );
                        })
                    )}
                </AnimatePresence>
            </motion.div>
        </main>
    );
}
