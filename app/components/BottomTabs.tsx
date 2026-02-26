import { TAB_CONFIG } from "@/app/lib/constants";
import type { TabId } from "@/app/lib/types";

interface Props {
    activeTab: TabId;
    onTabChange: (tab: TabId) => void;
}

export function BottomTabs({ activeTab, onTabChange }: Props) {
    return (
        <nav className="bottom-tabs">
            {TAB_CONFIG.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                    <button
                        key={tab.id}
                        onClick={() => onTabChange(tab.id)}
                        className={`tab-item ${isActive ? 'tab-active' : ''}`}
                    >
                        <span className={`tab-emoji ${isActive ? 'emoji-bounce' : ''}`}>{tab.emoji}</span>
                        <span className="tab-label">{tab.label}</span>
                        {isActive && <span className="tab-indicator" />}
                    </button>
                );
            })}
        </nav>
    );
}
