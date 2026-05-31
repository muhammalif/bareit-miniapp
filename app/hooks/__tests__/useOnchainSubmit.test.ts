import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

// Mock wagmi — vitest picks up __mocks__/wagmi.ts
vi.mock("wagmi", () => {
    const actual = vi.importActual("wagmi");
    return {
        ...actual,
        useAccount: vi.fn(() => ({
            address: "0x1234567890abcdef1234567890abcdef12345678" as `0x${string}`,
            isConnected: true,
        })),
        useWriteContract: vi.fn(() => ({
            writeContractAsync: vi.fn().mockResolvedValue("0xtxhash123" as `0x${string}`),
            data: undefined,
            isPending: false,
        })),
        useSendTransaction: vi.fn(() => ({
            sendTransactionAsync: vi.fn().mockResolvedValue("0xtxhash456" as `0x${string}`),
            isPending: false,
        })),
        useWaitForTransactionReceipt: vi.fn(() => ({
            isLoading: false,
            isSuccess: false,
            isError: false,
        })),
        usePublicClient: vi.fn(() => ({
            simulateContract: vi.fn().mockResolvedValue({}),
            readContract: vi.fn().mockResolvedValue(BigInt(0)),
        })),
    };
});

// Mock viem — pure functions, keep real implementation but mock for isolation
vi.mock("viem", () => ({
    keccak256: vi.fn((val: unknown) => `0xkeccak256_${String(val)}`),
    toHex: vi.fn((val: unknown) => `0xhex_${String(val)}`),
    parseEther: vi.fn(() => BigInt(100000000000000)),
}));

import { useOnchainSubmit } from "@/app/hooks/useOnchainSubmit";
import * as wagmi from "wagmi";

describe("useOnchainSubmit", () => {
    let mockWriteContractAsync: ReturnType<typeof vi.fn>;
    let mockSendTransactionAsync: ReturnType<typeof vi.fn>;
    let mockSimulateContract: ReturnType<typeof vi.fn>;
    let mockReadContract: ReturnType<typeof vi.fn>;

    beforeEach(() => {
        vi.clearAllMocks();

        // Get mock functions to control per test
        mockWriteContractAsync = vi.fn().mockResolvedValue("0xtxhash123");
        mockSendTransactionAsync = vi.fn().mockResolvedValue("0xtxhash456");
        mockSimulateContract = vi.fn().mockResolvedValue({});
        mockReadContract = vi.fn().mockResolvedValue(BigInt(0));

        const mockUseWriteContract = vi.mocked(wagmi.useWriteContract);
        (mockUseWriteContract as ReturnType<typeof vi.fn>).mockReturnValue({
            writeContractAsync: mockWriteContractAsync,
            data: undefined,
            isPending: false,
        });

        const mockUseSendTransaction = vi.mocked(wagmi.useSendTransaction);
        (mockUseSendTransaction as ReturnType<typeof vi.fn>).mockReturnValue({
            sendTransactionAsync: mockSendTransactionAsync,
            isPending: false,
        });

        const mockUsePublicClient = vi.mocked(wagmi.usePublicClient);
        (mockUsePublicClient as ReturnType<typeof vi.fn>).mockReturnValue({
            simulateContract: mockSimulateContract,
            readContract: mockReadContract,
        });

        const mockUseWaitForReceipt = vi.mocked(wagmi.useWaitForTransactionReceipt);
        (mockUseWaitForReceipt as ReturnType<typeof vi.fn>).mockReturnValue({
            isLoading: false,
            isSuccess: false,
            isError: false,
        });
    });

    // ─── submitTruthOnchain ──────────────────────────────────────

    describe("submitTruthOnchain", () => {
        it("submits truth and returns tx hash on success", async () => {
            const { result } = renderHook(() => useOnchainSubmit());

            let hash: string | null = "";
            await act(async () => {
                hash = await result.current.submitTruthOnchain("my answer");
            });

            expect(hash).toBe("0xtxhash123");
            expect(mockSimulateContract).toHaveBeenCalledOnce();
            expect(mockWriteContractAsync).toHaveBeenCalledOnce();
            expect(result.current.status).toBe("idle"); // no receipt yet
        });

        it("returns null when simulation fails", async () => {
            mockSimulateContract.mockRejectedValue(new Error("simulation failed"));
            const { result } = renderHook(() => useOnchainSubmit());

            let hash: string | null = "pending";
            await act(async () => {
                hash = await result.current.submitTruthOnchain("my answer");
            });

            expect(hash).toBeNull();
            expect(mockWriteContractAsync).not.toHaveBeenCalled();
        });

        it("returns null and sets error when writeContract fails", async () => {
            mockWriteContractAsync.mockRejectedValue(new Error("user rejected"));
            const { result } = renderHook(() => useOnchainSubmit());

            let hash: string | null = "pending";
            await act(async () => {
                hash = await result.current.submitTruthOnchain("my answer");
            });

            expect(hash).toBeNull();
            expect(result.current.status).toBe("error");
            expect(result.current.txError).toBeTruthy();
        });

        it("sets status to confirming when receipt is loading", async () => {
            const { result } = renderHook(() => useOnchainSubmit());

            await act(async () => {
                await result.current.submitTruthOnchain("answer");
            });

            // Manually trigger confirming state by updating receipt mock
            const mockUseWaitForReceipt = vi.mocked(wagmi.useWaitForTransactionReceipt);
            (mockUseWaitForReceipt as ReturnType<typeof vi.fn>).mockReturnValue({
                isLoading: true,
                isSuccess: false,
                isError: false,
            });

            // Re-render to pick up new mock state
            const { result: updated } = renderHook(() => useOnchainSubmit());
            expect(updated.current.status).toBe("confirming");
        });
    });

    // ─── submitDareOnchain ───────────────────────────────────────

    describe("submitDareOnchain", () => {
        it("submits dare and returns tx hash", async () => {
            const { result } = renderHook(() => useOnchainSubmit());

            let hash: string | null = "";
            await act(async () => {
                hash = await result.current.submitDareOnchain("proof text");
            });

            expect(hash).toBe("0xtxhash123");
            expect(mockSimulateContract).toHaveBeenCalledOnce();
            expect(mockWriteContractAsync).toHaveBeenCalledOnce();
        });

        it("returns null when simulation fails for dare", async () => {
            mockSimulateContract.mockRejectedValue(new Error("revert"));
            const { result } = renderHook(() => useOnchainSubmit());

            let hash: string | null = "pending";
            await act(async () => {
                hash = await result.current.submitDareOnchain("proof");
            });

            expect(hash).toBeNull();
            expect(mockWriteContractAsync).not.toHaveBeenCalled();
        });
    });

    // ─── submitMintCowardOnchain ─────────────────────────────────

    describe("submitMintCowardOnchain", () => {
        it("returns ALREADY_MINTED when balance > 0", async () => {
            mockReadContract.mockResolvedValue(BigInt(1));
            const { result } = renderHook(() => useOnchainSubmit());

            let res: string | null | "ALREADY_MINTED" = "";
            await act(async () => {
                res = await result.current.submitMintCowardOnchain();
            });

            expect(res).toBe("ALREADY_MINTED");
            expect(mockWriteContractAsync).not.toHaveBeenCalled();
        });

        it("mints and returns tx hash when balance is 0", async () => {
            mockReadContract.mockResolvedValue(BigInt(0));
            const { result } = renderHook(() => useOnchainSubmit());

            let res: string | null | "ALREADY_MINTED" = "";
            await act(async () => {
                res = await result.current.submitMintCowardOnchain();
            });

            expect(res).toBe("0xtxhash123");
            expect(mockWriteContractAsync).toHaveBeenCalled();
        });
    });

    // ─── submitTransferOnchain ───────────────────────────────────

    describe("submitTransferOnchain", () => {
        it("sends transaction to dead address", async () => {
            const { result } = renderHook(() => useOnchainSubmit());

            let hash: string | null = "";
            await act(async () => {
                hash = await result.current.submitTransferOnchain();
            });

            expect(hash).toBe("0xtxhash456");
            expect(mockSendTransactionAsync).toHaveBeenCalledWith(
                expect.objectContaining({
                    to: "0x000000000000000000000000000000000000dEaD",
                })
            );
        });

        it("returns null when transfer fails", async () => {
            mockSendTransactionAsync.mockRejectedValue(new Error("insufficient funds"));
            const { result } = renderHook(() => useOnchainSubmit());

            let hash: string | null = "pending";
            await act(async () => {
                hash = await result.current.submitTransferOnchain();
            });

            expect(hash).toBeNull();
            expect(result.current.status).toBe("error");
        });
    });

    // ─── resetTx ─────────────────────────────────────────────────

    describe("resetTx", () => {
        it("resets all transaction state", async () => {
            const { result } = renderHook(() => useOnchainSubmit());

            // Trigger a failed tx to set state
            mockWriteContractAsync.mockRejectedValue(new Error("fail"));
            await act(async () => {
                await result.current.submitTruthOnchain("test");
            });

            // Reset
            act(() => {
                result.current.resetTx();
            });

            expect(result.current.txHash).toBeNull();
            expect(result.current.status).toBe("idle");
            expect(result.current.txError).toBeNull();
        });
    });
});
