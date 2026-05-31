"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useAccount } from "wagmi";
import { usePrivy, useWallets } from "@privy-io/react-auth";
import { useSetActiveWallet } from "@privy-io/wagmi";
import type { AuthResponse } from "@/app/lib/types";

function getWalletAddressFromUser(user: unknown): string | null {
  if (!user || typeof user !== "object") return null;

  const linkedAccountsCamel = (user as { linkedAccounts?: unknown[] }).linkedAccounts;
  const linkedAccountsSnake = (user as { linked_accounts?: unknown[] }).linked_accounts;
  const linkedAccounts = Array.isArray(linkedAccountsCamel)
    ? linkedAccountsCamel
    : Array.isArray(linkedAccountsSnake)
      ? linkedAccountsSnake
      : null;

  if (!linkedAccounts) return null;

  for (const account of linkedAccounts) {
    if (
      account &&
      typeof account === "object" &&
      "address" in account &&
      typeof (account as { address?: unknown }).address === "string"
    ) {
      return (account as { address: string }).address.toLowerCase();
    }
  }

  return null;
}

export function useAuth() {
  const { address, isConnected } = useAccount();
  const { setActiveWallet } = useSetActiveWallet();
  const { wallets, ready: walletsReady } = useWallets();
  const { ready, authenticated, user, getAccessToken, login, logout } = usePrivy();

  const [authData, setAuthData] = useState<AuthResponse | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const activeWalletSyncInFlight = useRef(false);

  const isAlreadyPendingWalletRequestError = (error: unknown): boolean => {
    if (!error || typeof error !== "object") return false;
    const code = (error as { code?: unknown }).code;
    return code === -32002;
  };

  const checkSession = useCallback(async () => {
    if (!authenticated) {
      setAuthData(null);
      return false;
    }

    try {
      const accessToken = await getAccessToken();
      if (!accessToken) {
        setAuthData(null);
        return false;
      }

      const res = await fetch("/api/auth", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      const data: AuthResponse = await res.json();

      if (data.success && data.user?.address) {
        setAuthData(data);
        return true;
      }

      setAuthData(null);
      return false;
    } catch (error) {
      console.error("Session check failed:", error);
      setAuthData(null);
      return false;
    }
  }, [authenticated, getAccessToken]);

  const signIn = useCallback(async () => {
    if (isSigningIn || !ready) return;
    setIsSigningIn(true);
    try {
      await login();
    } catch (error) {
      console.error("Wallet login failed:", error);
      setIsSigningIn(false);
    }
  }, [isSigningIn, login, ready]);

  const signOut = useCallback(async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    }
    setAuthData(null);
    setIsSigningIn(false);
  }, [logout]);

  useEffect(() => {
    if (!ready || !walletsReady) {
      setIsAuthLoading(true);
      return;
    }

    let cancelled = false;

    const syncAuth = async () => {
      setIsAuthLoading(true);

      if (!authenticated) {
        if (!cancelled) {
          setAuthData(null);
          setIsSigningIn(false);
          setIsAuthLoading(false);
        }
        return;
      }

      const preferredWallet = wallets[0];
      if (
        preferredWallet &&
        (!address || preferredWallet.address.toLowerCase() !== address.toLowerCase()) &&
        !activeWalletSyncInFlight.current
      ) {
        activeWalletSyncInFlight.current = true;
        try {
          await setActiveWallet(preferredWallet);
        } catch (error) {
          if (isAlreadyPendingWalletRequestError(error)) {
            console.warn("Wallet request already pending. Skipping duplicate setActiveWallet.");
          } else {
            console.warn("Failed to sync active wallet:", error);
          }
        } finally {
          activeWalletSyncInFlight.current = false;
        }
      }

      await checkSession();

      if (!cancelled) {
        setIsSigningIn(false);
        setIsAuthLoading(false);
      }
    };

    void syncAuth();

    return () => {
      cancelled = true;
    };
  }, [ready, walletsReady, authenticated, wallets, address, setActiveWallet, checkSession]);

  const fallbackAddress = getWalletAddressFromUser(user) ?? address ?? undefined;
  const connected = Boolean(authenticated && (isConnected || wallets.length > 0 || fallbackAddress));

  return {
    authData,
    isAuthLoading,
    isSigningIn,
    isConnected: connected,
    address: fallbackAddress,
    signIn,
    signOut,
    getAccessToken,
  };
}
