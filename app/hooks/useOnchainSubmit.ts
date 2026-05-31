"use client";

import { useState } from "react";
import { useWriteContract, useSendTransaction, useWaitForTransactionReceipt, useAccount, usePublicClient } from "wagmi";
import { keccak256, toHex, parseEther } from "viem";
import { BAREIT_CHALLENGE_ABI } from "@/app/lib/abi/BareItChallengeABI";
import { BAREIT_COWARD_ABI } from "@/app/lib/abi/BareItCowardABI";
import { BAREIT_CONTRACT_ADDRESS, BAREIT_COWARD_ADDRESS } from "@/app/lib/constants";
import { base, baseSepolia } from "wagmi/chains";

export type OnchainStatus = "idle" | "pending" | "confirming" | "confirmed" | "error";

const TARGET_CHAIN_ID = process.env.NEXT_PUBLIC_CHAIN_ENV === 'mainnet' ? base.id : baseSepolia.id;

export function useOnchainSubmit() {
    const [activeTxHash, setActiveTxHash] = useState<`0x${string}` | null>(null);
    const [isPending, setIsPending] = useState(false);
    const [txError, setTxError] = useState<Error | null>(null);

    const { address } = useAccount();
    const publicClient = usePublicClient();
    const { writeContractAsync } = useWriteContract();
    const { sendTransactionAsync } = useSendTransaction();

    const {
        isLoading: isConfirming,
        isSuccess: isConfirmed,
    } = useWaitForTransactionReceipt({ hash: activeTxHash ?? undefined });

    const status: OnchainStatus = isConfirmed
        ? "confirmed"
        : isConfirming
            ? "confirming"
            : isPending
                ? "pending"
                : txError
                    ? "error"
                    : "idle";

    const resetTx = () => {
        setActiveTxHash(null);
        setIsPending(false);
        setTxError(null);
    };

    const submitTruthOnchain = async (answerText: string): Promise<`0x${string}` | null> => {
        setIsPending(true);
        setTxError(null);
        try {
            const answerHash = keccak256(toHex(answerText));
            if (publicClient) {
                try {
                    await publicClient.simulateContract({
                        address: BAREIT_CONTRACT_ADDRESS,
                        abi: BAREIT_CHALLENGE_ABI,
                        functionName: "submitTruth",
                        args: [answerHash],
                        account: address,
                    });
                } catch {
                    console.warn("submitTruth simulation failed — skipping onchain");
                    setIsPending(false);
                    return null;
                }
            }
            const hash = await writeContractAsync({
                chainId: TARGET_CHAIN_ID,
                address: BAREIT_CONTRACT_ADDRESS,
                abi: BAREIT_CHALLENGE_ABI,
                functionName: "submitTruth",
                args: [answerHash],
            });
            setActiveTxHash(hash);
            setIsPending(false);
            return hash;
        } catch (err) {
            console.error("submitTruth tx failed:", err);
            setTxError(err as Error);
            setIsPending(false);
            return null;
        }
    };

    const submitDareOnchain = async (proofText: string): Promise<`0x${string}` | null> => {
        setIsPending(true);
        setTxError(null);
        try {
            const proofHash = keccak256(toHex(proofText));
            if (publicClient) {
                try {
                    await publicClient.simulateContract({
                        address: BAREIT_CONTRACT_ADDRESS,
                        abi: BAREIT_CHALLENGE_ABI,
                        functionName: "submitDare",
                        args: [proofHash],
                        account: address,
                    });
                } catch {
                    console.warn("submitDare simulation failed — skipping onchain");
                    setIsPending(false);
                    return null;
                }
            }
            const hash = await writeContractAsync({
                chainId: TARGET_CHAIN_ID,
                address: BAREIT_CONTRACT_ADDRESS,
                abi: BAREIT_CHALLENGE_ABI,
                functionName: "submitDare",
                args: [proofHash],
            });
            setActiveTxHash(hash);
            setIsPending(false);
            return hash;
        } catch (err) {
            console.error("submitDare tx failed:", err);
            setTxError(err as Error);
            setIsPending(false);
            return null;
        }
    };

    const submitMintCowardOnchain = async (): Promise<`0x${string}` | "ALREADY_MINTED" | null> => {
        setIsPending(true);
        setTxError(null);
        try {
            if (address && publicClient) {
                const balance = await publicClient.readContract({
                    address: BAREIT_COWARD_ADDRESS,
                    abi: BAREIT_COWARD_ABI,
                    functionName: "balanceOf",
                    args: [address],
                }) as bigint;
                if (balance > BigInt(0)) {
                    setIsPending(false);
                    return "ALREADY_MINTED";
                }
            }
            const hash = await writeContractAsync({
                chainId: TARGET_CHAIN_ID,
                address: BAREIT_COWARD_ADDRESS,
                abi: BAREIT_COWARD_ABI,
                functionName: "mint",
                args: [],
            });
            setActiveTxHash(hash);
            setIsPending(false);
            return hash;
        } catch (err) {
            console.error("submitMintCoward tx failed:", err);
            setTxError(err as Error);
            setIsPending(false);
            return null;
        }
    };

    // Sends 0.0001 ETH to dead address as a dare burn proof
    const submitTransferOnchain = async (): Promise<`0x${string}` | null> => {
        setIsPending(true);
        setTxError(null);
        try {
            const hash = await sendTransactionAsync({
                chainId: TARGET_CHAIN_ID,
                to: "0x000000000000000000000000000000000000dEaD",
                value: parseEther("0.0001"),
            });
            setActiveTxHash(hash);
            setIsPending(false);
            return hash;
        } catch (err) {
            console.error("submitTransfer tx failed:", err);
            setTxError(err as Error);
            setIsPending(false);
            return null;
        }
    };

    return {
        submitTruthOnchain,
        submitDareOnchain,
        submitMintCowardOnchain,
        submitTransferOnchain,
        txHash: activeTxHash,
        status,
        isPending,
        isConfirming,
        isConfirmed,
        txError,
        resetTx,
    };
}
