import { NextRequest, NextResponse } from "next/server";
import { PrivyClient } from "@privy-io/node";

let privyClient: PrivyClient | null = null;

function getRequiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing ${name} env variable`);
  }
  return value;
}

function getPrivyAppId(): string {
  return process.env.PRIVY_APP_ID || getRequiredEnv("NEXT_PUBLIC_PRIVY_APP_ID");
}

function getPrivyVerificationKey(): string {
  const raw = getRequiredEnv("PRIVY_VERIFICATION_KEY").trim();

  if (raw.includes("-----BEGIN PUBLIC KEY-----") && raw.includes("-----END PUBLIC KEY-----")) {
    return raw;
  }

  const normalized = raw.replace(/\s+/g, "");
  if (!normalized) {
    throw new Error("PRIVY_VERIFICATION_KEY is empty after normalization");
  }

  return `-----BEGIN PUBLIC KEY-----\n${normalized}\n-----END PUBLIC KEY-----`;
}

function getPrivyClient(): PrivyClient {
  if (!privyClient) {
    privyClient = new PrivyClient({
      appId: getPrivyAppId(),
      appSecret: getRequiredEnv("PRIVY_APP_SECRET"),
      jwtVerificationKey: getPrivyVerificationKey(),
    });
  }
  return privyClient;
}

function getAccessTokenFromRequest(request: NextRequest): string | null {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;
  return authHeader.slice("Bearer ".length).trim() || null;
}

function getPrimaryWalletAddress(user: unknown): string | null {
  if (!user || typeof user !== "object") return null;

  const linkedAccounts = (user as { linked_accounts?: unknown[] }).linked_accounts;
  if (!Array.isArray(linkedAccounts)) return null;

  const walletLikeAccount = linkedAccounts.find((account) => {
    if (!account || typeof account !== "object") return false;
    const type = (account as { type?: unknown }).type;
    const address = (account as { address?: unknown }).address;
    return (
      (type === "wallet" || type === "smart_wallet") &&
      typeof address === "string" &&
      address.length > 0
    );
  });

  if (!walletLikeAccount || typeof walletLikeAccount !== "object") return null;
  return ((walletLikeAccount as { address?: string }).address || "").toLowerCase() || null;
}

export async function GET(request: NextRequest) {
  const accessToken = getAccessTokenFromRequest(request);
  if (!accessToken) {
    return NextResponse.json(
      { success: false, message: "Not authenticated" },
      { status: 401 }
    );
  }

  try {
    const claims = await getPrivyClient().utils().auth().verifyAccessToken(accessToken);

    const user = await getPrivyClient().users()._get(claims.user_id);
    const address = getPrimaryWalletAddress(user);

    if (!address) {
      return NextResponse.json(
        { success: false, message: "No linked wallet found" },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        address,
        issuedAt: claims.issued_at,
        expiresAt: claims.expiration,
      },
    });
  } catch (error) {
    console.error("Privy auth verification failed:", error);
    return NextResponse.json(
      { success: false, message: "Invalid token" },
      { status: 401 }
    );
  }
}
