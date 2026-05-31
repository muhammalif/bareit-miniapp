import { vi } from "vitest";

export const usePrivy = vi.fn(() => ({
  ready: true,
  authenticated: true,
  user: {
    id: "mock-user-id",
    linkedAccounts: [
      {
        type: "wallet",
        address: "0x1234567890abcdef1234567890abcdef12345678",
        chainId: "eip155:8453",
        walletClient: "coinbase_wallet",
      },
    ],
  },
  getAccessToken: vi.fn().mockResolvedValue("mock-privy-access-token"),
  login: vi.fn().mockResolvedValue(undefined),
  logout: vi.fn().mockResolvedValue(undefined),
  createWallet: vi.fn(),
  linkWallet: vi.fn(),
  unlinkWallet: vi.fn(),
  exportWallet: vi.fn(),
}));

export const useWallets = vi.fn(() => ({
  wallets: [
    {
      address: "0x1234567890abcdef1234567890abcdef12345678",
      chainId: "eip155:8453",
      walletClientType: "coinbase_wallet",
    },
  ],
  ready: true,
}));

export const PrivyProvider = ({ children }: { children: React.ReactNode }) => children;

export const dataSuffix = vi.fn(() => vi.fn());
