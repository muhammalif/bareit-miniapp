"use client";
import { ReactNode, useState } from "react";
import { base, baseSepolia } from "wagmi/chains";
import { createConfig, http, WagmiProvider } from "wagmi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { injected, baseAccount } from "wagmi/connectors";

const isTestnet = process.env.NEXT_PUBLIC_CHAIN_ENV !== "mainnet";

const testnetConfig = createConfig({
  chains: [baseSepolia],
  transports: { [baseSepolia.id]: http() },
  connectors: [
    injected(),
    baseAccount({ appName: 'BareIt' }),
  ],
});

const mainnetConfig = createConfig({
  chains: [base],
  transports: { [base.id]: http() },
  connectors: [
    injected(),
    baseAccount({ appName: 'BareIt' }),
  ],
});

const config = isTestnet ? testnetConfig : mainnetConfig;

export function RootProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    </WagmiProvider>
  );
}
