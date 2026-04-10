"use client";
import { ReactNode, useState } from "react";
import { base, baseSepolia } from "wagmi/chains";
import { createConfig, http, WagmiProvider } from "wagmi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { farcasterMiniApp } from "@farcaster/miniapp-wagmi-connector";
import { MiniAppProvider } from "@/app/providers/MiniAppProvider";

const defaultChains = process.env.NEXT_PUBLIC_CHAIN_ENV === 'mainnet'
  ? [base, baseSepolia] as const
  : [baseSepolia, base] as const;

const config = createConfig({
  chains: defaultChains,
  transports: {
    [baseSepolia.id]: http(),
    [base.id]: http(),
  },
  connectors: [farcasterMiniApp()],
});

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <MiniAppProvider>
      <WagmiProvider config={config}>
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      </WagmiProvider>
    </MiniAppProvider>
  );
}
