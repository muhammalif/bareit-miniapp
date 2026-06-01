"use client";
import { ReactNode, useState } from "react";
import { base, baseSepolia } from "wagmi/chains";
import { http, createConfig as createWagmiConfig, WagmiProvider } from "wagmi";
import { createConfig, WagmiProvider as PrivyWagmiProvider } from "@privy-io/wagmi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PrivyProvider, dataSuffix as privyDataSuffixPlugin } from "@privy-io/react-auth";
import { Attribution } from "ox/erc8021";

// ERC-8021 Builder Codes attribution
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
  dataSuffix: DATA_SUFFIX,
});

type PrivyWalletMode = "base_app_only" | "multi_wallet" | "base_plus_ethereum";

const getPrivyWalletMode = (): PrivyWalletMode => {
  const mode = process.env.NEXT_PUBLIC_PRIVY_WALLET_MODE;
  if (mode === "base_plus_ethereum") return "base_plus_ethereum";
  return mode === "base_app_only" ? "base_app_only" : "multi_wallet";
};

const getWalletListByMode = (mode: PrivyWalletMode) => {
  if (mode === "base_app_only") return ["base_account"] as const;
  if (mode === "base_plus_ethereum") {
    return ["base_account", "coinbase_wallet", "detected_ethereum_wallets", "wallet_connect_qr"] as const;
  }
  return ["detected_ethereum_wallets", "wallet_connect_qr"] as const;
};

const wagmiConfig = createWagmiConfig({
  chains: defaultChains,
  transports: {
    [baseSepolia.id]: http(),
    [base.id]: http(),
  },
});

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  const privyAppId = process.env.NEXT_PUBLIC_PRIVY_APP_ID;
  const walletMode = getPrivyWalletMode();
  const walletList = getWalletListByMode(walletMode);

  if (!privyAppId) {
    return (
      <QueryClientProvider client={queryClient}>
        <WagmiProvider config={wagmiConfig}>{children}</WagmiProvider>
      </QueryClientProvider>
    );
  }

  return (
    <PrivyProvider
      appId={privyAppId}
      config={{
        loginMethods: ["wallet"],
        appearance: {
          walletChainType: "ethereum-only",
          showWalletLoginFirst: true,
          walletList: [...walletList],
        },
        embeddedWallets: {
          ethereum: { createOnLogin: "off" },
        },
        plugins: DATA_SUFFIX ? [privyDataSuffixPlugin(DATA_SUFFIX)] : undefined,
      }}
    >
      <QueryClientProvider client={queryClient}>
        <PrivyWagmiProvider config={config}>{children}</PrivyWagmiProvider>
      </QueryClientProvider>
    </PrivyProvider>
  );
}
