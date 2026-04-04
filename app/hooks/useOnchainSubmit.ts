"use client";

import { useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { keccak256, toHex } from "viem";
import { BAREIT_CHALLENGE_ABI } from "@/app/lib/abi/BareItChallengeABI";
import { BAREIT_CONTRACT_ADDRESS } from "@/app/lib/constants";

export type OnchainStatus = "idle" | "pending" | "confirming" | "confirmed" | "error";

export function useOnchainSubmit() {
    const {
        data: txHash,
        writeContractAsync,
        isPending,
        error: writeError,
        reset,
    } = useWriteContract();

    const {
        isLoading: isConfirming,
        isSuccess: isConfirmed,
    } = useWaitForTransactionReceipt({ hash: txHash });

    const status: OnchainStatus = isConfirmed
        ? "confirmed"
        : isConfirming
            ? "confirming"
            : isPending
                ? "pending"
                : writeError
                    ? "error"
                    : "idle";

    /**
     * Submit a Truth answer onchain.
     * Hashes the answer text with keccak256 before sending to the contract.
     * @returns txHash string or null if user rejects / error
     */
    const submitTruthOnchain = async (
        fid: number,
        answerText: string
    ): Promise<`0x${string}` | null> => {
        try {
            const answerHash = keccak256(toHex(answerText));
            const hash = await writeContractAsync({
                address: BAREIT_CONTRACT_ADDRESS,
                abi: BAREIT_CHALLENGE_ABI,
                functionName: "submitTruth",
                args: [BigInt(fid), answerHash],
            });
            return hash;
        } catch (err) {
            console.error("submitTruth tx failed:", err);
            return null;
        }
    };

    /**
     * Submit a Dare proof onchain.
     * Hashes the proof text with keccak256 before sending to the contract.
     * @returns txHash string or null if user rejects / error
     */
    const submitDareOnchain = async (
        fid: number,
        proofText: string
    ): Promise<`0x${string}` | null> => {
        try {
            const proofHash = keccak256(toHex(proofText));
            const hash = await writeContractAsync({
                address: BAREIT_CONTRACT_ADDRESS,
                abi: BAREIT_CHALLENGE_ABI,
                functionName: "submitDare",
                args: [BigInt(fid), proofHash],
            });
            return hash;
        } catch (err) {
            console.error("submitDare tx failed:", err);
            return null;
        }
    };

    return {
        submitTruthOnchain,
        submitDareOnchain,
        txHash: txHash ?? null,
        status,
        isPending,
        isConfirming,
        isConfirmed,
        txError: writeError,
        resetTx: reset,
    };
}
