import { vi } from "vitest";

export const useAccount = vi.fn(() => ({
  address: "0x1234567890abcdef1234567890abcdef12345678" as `0x${string}`,
  isConnected: true,
}));

export const useConnect = vi.fn(() => ({
  connectAsync: vi.fn(),
  connectors: [],
}));

export const useDisconnect = vi.fn(() => ({
  disconnect: vi.fn(),
}));

export const useWriteContract = vi.fn(() => ({
  writeContractAsync: vi.fn().mockResolvedValue("0xtxhash123"),
  data: undefined,
  isPending: false,
}));

export const useSendTransaction = vi.fn(() => ({
  sendTransactionAsync: vi.fn().mockResolvedValue("0xtxhash456" as `0x${string}`),
  isPending: false,
}));

export const useWaitForTransactionReceipt = vi.fn(() => ({
  isLoading: false,
  isSuccess: true,
  isError: false,
}));

export const usePublicClient = vi.fn(() => ({
  simulateContract: vi.fn().mockResolvedValue({}),
  readContract: vi.fn().mockResolvedValue(BigInt(0)),
}));

export const base = {
  id: 8453,
  name: "Base",
  network: "base",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: { default: { http: ["https://mainnet.base.org"] } },
};

export const baseSepolia = {
  id: 84532,
  name: "Base Sepolia",
  network: "base-sepolia",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: { default: { http: ["https://sepolia.base.org"] } },
};
