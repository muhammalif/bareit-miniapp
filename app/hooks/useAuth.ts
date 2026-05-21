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

  // Global unhandled rejection handler to suppress non-critical errors
  useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const err = event.reason;
      // Suppress known non-critical errors
      if (err && typeof err === 'object') {
        const msg = err.message || String(err);
        if (msg.includes('getChainId') || msg.includes('connector') || msg.includes('unhandled')) {
          console.warn('Suppressed non-critical error:', msg);
          event.preventDefault();
        }
      }
    };
    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    return () => window.removeEventListener('unhandledrejection', handleUnhandledRejection);
  }, []);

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
      const res = await fetch("/api/auth", { credentials: "include" });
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

    // Check connector readiness before attempting auth
    const activeConnector = connectors.find(c => c.id === "baseAccount") || connectors.find(c => c.id === "injected");
    if (!activeConnector || !activeConnector.ready) {
      console.warn("Wallet connector not ready yet, delaying auth...");
      await new Promise(r => setTimeout(r, 800));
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
      const nonceRes = await fetch("/api/auth/siwe", { credentials: "include" });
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

      // 3. Sign message (with connector readiness check)
      let signature: `0x${string}`;
      try {
        signature = await signMessageAsync({ message });
      } catch (signErr: unknown) {
        // Handle connector not ready (getChainId error) - retry once after delay
        const errMsg = signErr instanceof Error ? signErr.message : String(signErr);
        if (errMsg.includes("getChainId") || errMsg.includes("connector")) {
          console.warn("Connector not ready, waiting 500ms before retry...");
          await new Promise(r => setTimeout(r, 500));
          signature = await signMessageAsync({ message });
        } else {
          throw signErr;
        }
      }

      // 4. Verify on server
      const verifyRes = await fetch("/api/auth/siwe", {
        method: "POST",
        credentials: "include",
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
  }, [signMessageAsync, getDomain, getOrigin, checkSession, connectors]);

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
   * Reactive auth effect — triggers whenever wallet connection state changes.
   *
   * FIX: Replaced fire-once empty-dep useEffect with reactive [address, isConnected].
   * Root cause: wagmi async reconnect completes AFTER mount, so the old empty-dep
   * effect ran when isConnected=false/address=undefined → session check skipped →
   * hasCheckedSession=true set prematurely → second effect blocked by guard → toast
   * "Connect your wallet to play!" even though wallet was already connected.
   */
  useEffect(() => {
    // Not ready yet — wagmi still reconnecting
    if (!isConnected || !address) {
      // If wallet explicitly disconnected (not just loading), clear auth
      if (hasCheckedSession.current && !isConnected) {
        setAuthData(null);
      }
      setIsAuthLoading(false);
      return;
    }

    // Already authenticated with same address — skip
    if (authData?.success && authData.user?.address?.toLowerCase() === address.toLowerCase()) {
      setIsAuthLoading(false);
      return;
    }

    // Auth already in progress — skip
    if (isAuthenticating.current) return;

    const runAuth = async () => {
      hasCheckedSession.current = true;
      setIsAuthLoading(true);

      const hasSession = await checkSession();
      if (!hasSession && !isAuthenticating.current) {
        await authenticate(address);
      } else {
        setIsAuthLoading(false);
      }
    };

    runAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConnected, address]);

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
