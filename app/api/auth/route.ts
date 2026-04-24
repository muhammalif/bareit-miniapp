import { NextRequest, NextResponse } from "next/server";

/**
 * GET /api/auth
 *
 * Phase 2 Migration: This endpoint now checks for an existing SIWE session
 * via the bareit-session cookie. The actual SIWE auth flow is handled by
 * /api/auth/siwe.
 *
 * Previously: Verified auth through the legacy mini-app JWT flow.
 */
export async function GET(request: NextRequest) {
  const sessionCookie = request.cookies.get("bareit-session");

  if (!sessionCookie?.value) {
    return NextResponse.json(
      { success: false, message: "Not authenticated" },
      { status: 401 }
    );
  }

  try {
    const session = JSON.parse(
      Buffer.from(sessionCookie.value, "base64").toString()
    );

    // Check expiry
    if (session.expiresAt && session.expiresAt < Math.floor(Date.now() / 1000)) {
      return NextResponse.json(
        { success: false, message: "Session expired" },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        address: session.address,
        issuedAt: session.issuedAt,
        expiresAt: session.expiresAt,
      },
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid session" },
      { status: 401 }
    );
  }
}
