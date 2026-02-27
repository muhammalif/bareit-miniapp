import { farcasterConfig } from "../../farcaster.config";

export function NavHeader() {
    return (
        <header className="nav-header">
            <div className="nav-header-inner">
                <div className="nav-logo">
                    <span className="bareit-title" style={{ fontSize: '1.4rem' }}>
                        {farcasterConfig.miniapp.name}
                    </span>
                    <span style={{ fontSize: '1.2rem' }}>🎲</span>
                </div>
            </div>
        </header>
    );
}
