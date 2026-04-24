"use client";

import { useState, useEffect, useCallback } from "react";
import { useAccount, useSignMessage, useConnect, useDisconnect } from "wagmi";
import { createSiweMessage } from "viem/siwe";
import { base, baseSepolia } from "viem/chains";
import type { AuthResponse } from "@/app/lib/types";

/**
 * useAuth — SIWE-based authentication hook
 *
 * Phase 2 Migration: Replaces the legacy mini-app auth flow
 *
 * Flow:
 * 1. User connects wallet (via wagmi connectors: baseAccount / injected)
 * 2. On connection, fetch nonce from /api/auth/siwe
 * 3. Create SIWE message and prompt user to sign
 * 4. Send signature to /api/auth/siwe for verification
 * 5. On success, authData is populated with wallet address
 */

const chain = process.env.NEXT_PUBLIC_CHAIN_ENV === "mainnet" ? base : baseSepolia;

export function useAuth() {
  const { address, isConnected } = useAccount();
  const { signMessageAsync } = useSignMessage();
  const { connectors, connectAsync } = useConnect();
  const { disconnectAsync } = useDisconnect();

  const [authData, setAuthData] = useState<AuthResponse | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const getDomain = useCallback(() => {
    if (typeof window === "undefined") return "localhost";
    return window.location.host;
  }, []);

  const getOrigin = useCallback(() => {
    if (typeof window === "undefined") return "http://localhost:3000";
    return window.location.origin;
  }, []);

  /**
   * Perform SIWE authentication with the connected wallet
   */
  const authenticate = useCallback(async (walletAddress: `0x${string}`) => {
    setIsSigningIn(true);
    try {
      // 1. Get nonce from server
      const nonceRes = await fetch("/api/auth/siwe");
      const { nonce } = await nonceRes.json();

      if (!nonce) {
        throw new Error("Failed to get nonce");
      }

      // 2. Create SIWE message
      const message = createSiweMessage({
        address: walletAddress,
        chainId: chain.id,
        domain: getDomain(),
        nonce,
        uri: getOrigin(),
        version: "1",
        statement: "Sign in to BareIt — Truth or Dare onchain.",
        issuedAt: new Date(),
      });

      // 3. Sign message
      const signature = await signMessageAsync({ message });

      // 4. Verify on server
      const verifyRes = await fetch("/api/auth/siwe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          address: walletAddress,
          message,
          signature,
        }),
      });

      const data: AuthResponse = await verifyRes.json();

      if (data.success) {
        setAuthData(data);
      } else {
        console.error("SIWE verification failed:", data.message);
        setAuthData(null);
      }
    } catch (error) {
      console.error("SIWE auth error:", error);
      setAuthData(null);
    } finally {
      setIsSigningIn(false);
      setIsAuthLoading(false);
    }
  }, [signMessageAsync, getDomain, getOrigin]);

  /**
   * Connect wallet and authenticate
   */
  const signIn = useCallback(async () => {
    try {
      // Try to connect with baseAccount first, fallback to injected
      const baseAccountConnector = connectors.find(c => c.id === "baseAccount");
      const injectedConnector = connectors.find(c => c.id === "injected");
      const connector = baseAccountConnector || injectedConnector;

      if (!connector) {
        console.error("No wallet connector available");
        return;
      }

      const result = await connectAsync({ connector });
      const connectedAddress = result.accounts[0];

      if (connectedAddress) {
        await authenticate(connectedAddress);
      }
    } catch (error) {
      console.error("Wallet connection failed:", error);
    }
  }, [connectors, connectAsync, authenticate]);

  /**
   * Sign out — disconnect wallet and clear auth
   */
  const signOut = useCallback(async () => {
    try {
      await disconnectAsync();
    } catch {
      // Ignore disconnect errors
    }
    setAuthData(null);
  }, [disconnectAsync]);

  /**
   * Auto-authenticate when wallet is already connected
   */
  useEffect(() => {
    if (isConnected && address && !authData?.success && !isSigningIn) {
      authenticate(address);
    } else if (!isConnected) {
      setIsAuthLoading(false);
      setAuthData(null);
    }
  }, [isConnected, address, authData?.success, isSigningIn, authenticate]);

  return {
    authData,
    isAuthLoading,
    isSigningIn,
    isConnected,
    address,
    signIn,
    signOut,
  };
}
