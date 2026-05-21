"use client";
import { ReactNode, useState } from "react";
import { base, baseSepolia } from "wagmi/chains";
import { createConfig, http, WagmiProvider } from "wagmi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { injected, baseAccount } from "wagmi/connectors";
import { Attribution } from "ox/erc8021";

// Builder Codes for attribution on Base
const BUILDER_CODES = process.env.NEXT_PUBLIC_BUILDER_CODES?.split(",") || [];
const DATA_SUFFIX = BUILDER_CODES.length > 0
  ? Attribution.toDataSuffix({ codes: BUILDER_CODES })
  : undefined;

const defaultChains = process.env.NEXT_PUBLIC_CHAIN_ENV === 'mainnet'
  ? [base, baseSepolia] as const
  : [baseSepolia, base] as const;

const config = createConfig({
  chains: defaultChains,
  transports: {
    [baseSepolia.id]: http(),
    [base.id]: http(),
  },
  connectors: [
    injected(),
    baseAccount({ appName: 'BareIt' }),
  ],
  dataSuffix: DATA_SUFFIX,
});

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    </WagmiProvider>
  );
}
