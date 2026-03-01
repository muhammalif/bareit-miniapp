import { TAB_CONFIG } from "@/app/lib/constants";
import type { TabId } from "@/app/lib/types";

interface Props {
    activeTab: TabId;
    onTabChange: (tab: TabId) => void;
    avatarUrl?: string;
}

export function BottomTabs({ activeTab, onTabChange, avatarUrl }: Props) {
    return (
        <nav className="bottom-tabs">
            {TAB_CONFIG.map((tab) => {
                const isActive = activeTab === tab.id;
                const isProfile = tab.id === 'profile';
                return (
                    <button
                        key={tab.id}
                        onClick={() => onTabChange(tab.id)}
                        className={`tab-item ${isActive ? 'tab-active' : ''}`}
                    >
                        {isProfile && avatarUrl ? (
                            <img
                                src={avatarUrl}
                                alt="Profile"
                                className={`tab-avatar ${isActive ? 'tab-avatar-active' : ''}`}
                            />
                        ) : (
                            <span className={`tab-emoji ${isActive ? 'emoji-bounce' : ''}`}>{tab.emoji}</span>
                        )}
                        <span className="tab-label">{tab.label}</span>
                        {isActive && <span className="tab-indicator" />}
                    </button>
                );
            })}
        </nav>
    );
}
