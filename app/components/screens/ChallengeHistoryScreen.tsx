"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { CheckCircle, Clock, Skull, XCircle, Ban, Zap, User, Users, Dices, MessageCircle, Flame, HelpCircle, Pin, Target, ArrowLeft, Link2 } from "lucide-react";
import { fetchUserChallengeHistory, type ChallengeHistoryEntry } from "@/app/lib/queries";
import { BASESCAN_TX_URL } from "@/app/lib/constants";
import { useAccount } from "wagmi";

// ── helpers ──────────────────────────────────────────────────────────
const STATUS_MAP: Record<string, { icon: LucideIcon; label: string; className: string }> = {
    COMPLETED: { icon: CheckCircle, label: "Completed", className: "history-badge-completed" },
    PENDING: { icon: Clock, label: "Pending", className: "history-badge-pending" },
    EXPIRED: { icon: Skull, label: "Expired", className: "history-badge-expired" },
    FAILED: { icon: XCircle, label: "Failed", className: "history-badge-failed" },
    DECLINED: { icon: Ban, label: "Declined", className: "history-badge-declined" },
};

const MODE_ICON: Record<string, LucideIcon> = {
    SOLO: User,
    SOCIAL: Users,
};

const TYPE_ICON: Record<string, LucideIcon> = {
    truth_showdown: MessageCircle,
    dare_chain: Flame,
    solo_play: Dices,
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
    const { address } = useAccount();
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
                <motion.button whileTap={{ scale: 0.9 }} className="history-back-btn flex items-center gap-1" onClick={onBack} aria-label="Go back to profile">
                    <ArrowLeft className="w-4 h-4" />
                    <span>Profile</span>
                </motion.button>
                <h1 className="history-title">Challenge History</h1>
                <p className="history-subtitle flex items-center justify-center gap-1">
                    {stats.total} challenge{stats.total !== 1 ? "s" : ""} · {stats.completed} completed · <Zap className="w-3.5 h-3.5 inline" /> {stats.totalXp} XP earned
                </p>
            </div>

            {/* ── Filter Pills ── */}
            <div className="history-filters slide-up-1">
                {(["ALL", "SOLO", "SOCIAL"] as const).map((f) => {
                    const FilterIcon = f === "ALL" ? HelpCircle : MODE_ICON[f];
                    return (
                        <motion.button
                            whileTap={{ scale: 0.95 }}
                            key={f}
                            className={`history-filter-pill flex items-center gap-1.5 ${filter === f ? "history-filter-active" : ""}`}
                            onClick={() => setFilter(f)}
                        >
                            <FilterIcon className="w-4 h-4" />
                            {f === "ALL" ? "All" : f === "SOLO" ? "Solo" : "Social"}
                        </motion.button>
                    );
                })}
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
                            <Dices className="w-10 h-10 mx-auto mb-3 text-ref-text/30" />
                            <p className="text-ref-text/50 text-[0.875rem]">
                                {filter === "ALL"
                                    ? "No challenges yet. Go play some!"
                                    : `No ${filter.toLowerCase()} challenges yet.`}
                            </p>
                        </motion.div>
                    ) : (
                        filtered.map((entry) => {
                            const status = STATUS_MAP[entry.status] ?? STATUS_MAP.PENDING;
                            const StatusIcon = status.icon;
                            // Match on wallet address (primary identity)
                            const isMeChallenger = entry.challenger_wallet?.toLowerCase() === address?.toLowerCase();
                            const role = entry.mode === "SOLO" ? "Player" : isMeChallenger ? "Challenger" : "Target";
                            const contentType = entry.content_library?.type ?? (entry.session_type === "truth_showdown" ? "truth" : "dare");
                            const TypeIcon = TYPE_ICON[entry.session_type ?? "solo_play"] ?? Dices;
                            const ModeIcon = MODE_ICON[entry.mode] ?? User;

                            return (
                                <motion.div variants={itemVariants} key={entry.id} layout className="history-card">
                                    {/* Top row */}
                                    <div className="history-card-top">
                                        <div className="history-card-meta">
                                            <span className="history-type-badge flex items-center gap-1">
                                                <TypeIcon className="w-3.5 h-3.5" />
                                                {contentType === "truth" ? "Truth" : "Dare"}
                                            </span>
                                            <span className={`history-status-badge flex items-center gap-1 ${status.className}`}>
                                                <StatusIcon className="w-3.5 h-3.5" />
                                                {status.label}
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
                                            <span className="history-tag flex items-center gap-1"><ModeIcon className="w-3 h-3" /> {entry.mode}</span>
                                            <span className="history-tag flex items-center gap-1"><Pin className="w-3 h-3" /> {entry.category}</span>
                                            <span className="history-tag flex items-center gap-1"><Target className="w-3 h-3" /> {role}</span>
                                        </div>
                                        {entry.status === "COMPLETED" && (
                                            <span className="history-xp flex items-center gap-1">
                                                <Zap className="w-3.5 h-3.5" /> +{isMeChallenger ? entry.xp_challenger : entry.xp_target}
                                            </span>
                                        )}
                                    </div>

                                    {/* Proof link */}
                                    {entry.proof_tx_hash && (
                                        <a
                                            href={`${BASESCAN_TX_URL}${entry.proof_tx_hash}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="history-proof-link flex items-center gap-1.5"
                                        >
                                            <Link2 className="w-3.5 h-3.5" />
                                            View onchain proof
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
