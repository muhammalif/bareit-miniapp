import { NextRequest, NextResponse } from "next/server";
import { createPublicClient, http } from "viem";
import { base, baseSepolia } from "viem/chains";

/**
 * SIWE (Sign-In with Ethereum) Auth Endpoints
 *
 * GET  /api/auth/siwe → Generate a nonce for SIWE message
 * POST /api/auth/siwe → Verify SIWE signature, return session
 *
 * Phase 2 Migration: Replaces the legacy mini-app JWT flow.
 */

// Use the correct chain based on environment
const chain = process.env.NEXT_PUBLIC_CHAIN_ENV === "mainnet" ? base : baseSepolia;

const publicClient = createPublicClient({
  chain,
  transport: http(),
});

// In-memory nonce store for short-lived nonces
// In production, consider Redis or DB-backed nonce storage
const nonceStore = new Map<string, { createdAt: number }>();
const NONCE_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes

function cleanExpiredNonces() {
  const now = Date.now();
  for (const [nonce, { createdAt }] of nonceStore) {
    if (now - createdAt > NONCE_EXPIRY_MS) {
      nonceStore.delete(nonce);
    }
  }
}

function generateNonce(): string {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * GET /api/auth/siwe
 * Returns a fresh nonce for the client to include in the SIWE message.
 */
export async function GET() {
  cleanExpiredNonces();

  const nonce = generateNonce();
  nonceStore.set(nonce, { createdAt: Date.now() });

  return NextResponse.json({ nonce });
}

/**
 * POST /api/auth/siwe
 * Verifies a signed SIWE message.
 * Body: { address, message, signature }
 */
export async function POST(request: NextRequest) {
  try {
    const { address, message, signature } = await request.json();

    if (!address || !message || !signature) {
      return NextResponse.json(
        { success: false, message: "Missing address, message, or signature" },
        { status: 400 }
      );
    }

    // Extract nonce from message and validate
    const nonceMatch = message.match(/Nonce: (\w+)/);
    const nonce = nonceMatch?.[1];

    if (!nonce || !nonceStore.has(nonce)) {
      return NextResponse.json(
        { success: false, message: "Invalid or expired nonce" },
        { status: 401 }
      );
    }

    // Check nonce expiry
    const nonceData = nonceStore.get(nonce)!;
    if (Date.now() - nonceData.createdAt > NONCE_EXPIRY_MS) {
      nonceStore.delete(nonce);
      return NextResponse.json(
        { success: false, message: "Nonce expired" },
        { status: 401 }
      );
    }

    // Delete nonce to prevent replay attacks
    nonceStore.delete(nonce);

    // Verify signature using viem
    const isValid = await publicClient.verifyMessage({
      address: address as `0x${string}`,
      message,
      signature: signature as `0x${string}`,
    });

    if (!isValid) {
      return NextResponse.json(
        { success: false, message: "Invalid signature" },
        { status: 401 }
      );
    }

    // Create a simple session token
    const sessionToken = Buffer.from(
      JSON.stringify({
        address,
        issuedAt: Math.floor(Date.now() / 1000),
        expiresAt: Math.floor(Date.now() / 1000) + 60 * 60 * 24, // 24 hours
      })
    ).toString("base64");

    const response = NextResponse.json({
      success: true,
      user: {
        address: address as string,
        issuedAt: Math.floor(Date.now() / 1000),
        expiresAt: Math.floor(Date.now() / 1000) + 60 * 60 * 24,
      },
    });

    const isProd = process.env.NODE_ENV === "production";

    // Set session cookie.
    // In production mini-app embeds (iframe/webview), SameSite=None is needed
    // so the session cookie is sent back to /api/auth checks.
    response.cookies.set("bareit-session", sessionToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? "none" : "lax",
      maxAge: 60 * 60 * 24, // 24 hours
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("SIWE verification error:", error);
    return NextResponse.json(
      { success: false, message: "Verification failed" },
      { status: 500 }
    );
  }
}
