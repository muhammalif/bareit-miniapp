"use client";

import { useState, useEffect, useCallback, useRef } from "react";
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
 * 1. Check for existing session on mount
 * 2. If connected but no session → trigger SIWE
 * 3. Sign message → verify → set session cookie
 * 4. Prevent duplicate auth attempts with guards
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
  
  // Refs to prevent race conditions and duplicate calls
  const hasCheckedSession = useRef(false);
  const isAuthenticating = useRef(false);
  const lastAuthAttempt = useRef<number>(0);

  const getDomain = useCallback(() => {
    if (typeof window === "undefined") return "localhost";
    return window.location.host;
  }, []);

  const getOrigin = useCallback(() => {
    if (typeof window === "undefined") return "http://localhost:3000";
    return window.location.origin;
  }, []);

  /**
   * Check for existing session (no signature required)
   */
  const checkSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth");
      const data: AuthResponse = await res.json();
      
      if (data.success && data.user) {
        // Verify the session address matches connected wallet
        if (address && data.user.address.toLowerCase() === address.toLowerCase()) {
          setAuthData(data);
          return true;
        }
      }
      return false;
    } catch (error) {
      console.error("Session check failed:", error);
      return false;
    }
  }, [address]);

  /**
   * Perform SIWE authentication with the connected wallet
   */
  const authenticate = useCallback(async (walletAddress: `0x${string}`) => {
    // Prevent duplicate authentication attempts within 5 seconds
    const now = Date.now();
    if (isAuthenticating.current || (now - lastAuthAttempt.current < 5000)) {
      console.log("Auth already in progress or too recent, skipping");
      return;
    }
    
    isAuthenticating.current = true;
    lastAuthAttempt.current = now;
    setIsSigningIn(true);
    
    try {
      // Double-check session hasn't been established while we were waiting
      const hasSession = await checkSession();
      if (hasSession) {
        console.log("Session already exists, skipping auth");
        return;
      }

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
      isAuthenticating.current = false;
    }
  }, [signMessageAsync, getDomain, getOrigin, checkSession]);

  /**
   * Connect wallet and authenticate
   */
  const signIn = useCallback(async () => {
    // Prevent if already signing in
    if (isAuthenticating.current || isSigningIn) {
      console.log("Sign in already in progress");
      return;
    }
    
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
      setIsAuthLoading(false);
    }
  }, [connectors, connectAsync, authenticate, isSigningIn]);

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
    hasCheckedSession.current = false;
  }, [disconnectAsync]);

  /**
   * Initial session check on mount
   * 
   * Note: Intentionally uses empty dependency array to only run once on mount.
   * The refs ensure we don't have stale closure issues.
   */
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (hasCheckedSession.current) return;
    
    const initSession = async () => {
      hasCheckedSession.current = true;
      
      // First check if there's an existing session
      if (isConnected && address) {
        const hasSession = await checkSession();
        if (!hasSession) {
          // No session but wallet connected → need to authenticate
          // But wait a bit to avoid immediate popup on load
          setTimeout(() => {
            if (!authData?.success && !isAuthenticating.current) {
              authenticate(address);
            }
          }, 500);
        }
      }
      
      setIsAuthLoading(false);
    };
    
    initSession();
  }, []); // Only run once on mount

  /**
   * Handle wallet connection changes
   */
  useEffect(() => {
    // Only react to changes AFTER initial session check
    if (!hasCheckedSession.current) return;
    
    if (!isConnected) {
      // Wallet disconnected → clear auth
      setAuthData(null);
      setIsAuthLoading(false);
    } else if (isConnected && address && !authData?.success && !isAuthenticating.current) {
      // Wallet connected but no auth → check if we need to auth
      // This handles the case where user connects via button
      const shouldAuth = async () => {
        const hasSession = await checkSession();
        if (!hasSession && !isAuthenticating.current) {
          authenticate(address);
        }
      };
      shouldAuth();
    }
  }, [isConnected, address, authData?.success, authenticate, checkSession]);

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
