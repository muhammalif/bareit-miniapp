import { NextRequest, NextResponse } from "next/server";
import { PrivyClient } from "@privy-io/node";
import { supabaseAdmin } from "@/app/lib/supabase-admin";
import type { ChallengeSession } from "@/app/lib/types";

let privyClient: PrivyClient | null = null;

function getRequiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name} env variable`);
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
  if (!normalized) throw new Error("PRIVY_VERIFICATION_KEY is empty after normalization");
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

async function verifyAndGetWallet(accessToken: string): Promise<string | null> {
  try {
    const claims = await getPrivyClient().utils().auth().verifyAccessToken(accessToken);
    const user = await getPrivyClient().users()._get(claims.user_id);
    if (!user || typeof user !== "object") return null;

    const linkedAccounts = (user as { linked_accounts?: unknown[] }).linked_accounts;
    if (!Array.isArray(linkedAccounts)) return null;

    const walletAccount = linkedAccounts.find((account) => {
      if (!account || typeof account !== "object") return false;
      const type = (account as { type?: unknown }).type;
      const address = (account as { address?: unknown }).address;
      return (type === "wallet" || type === "smart_wallet") && typeof address === "string" && address.length > 0;
    });

    if (!walletAccount || typeof walletAccount !== "object") return null;
    return ((walletAccount as { address?: string }).address || "").toLowerCase() || null;
  } catch {
    return null;
  }
}

async function checkRateLimit(wallet: string): Promise<boolean> {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count, error } = await supabaseAdmin()
    .from("challenges")
    .select("*", { count: "exact", head: true })
    .or(`challenger_wallet.eq.${wallet},target_wallet.eq.${wallet}`)
    .gte("created_at", oneHourAgo);

  if (error) {
    console.error("Rate limit check failed:", error);
    return true; // fail-open
  }
  return (count ?? 0) < 10;
}

export async function POST(request: NextRequest) {
  const accessToken = getAccessTokenFromRequest(request);
  if (!accessToken) {
    return NextResponse.json({ success: false, message: "Not authenticated" }, { status: 401 });
  }

  const wallet = await verifyAndGetWallet(accessToken);

  if (wallet) {
  }

  if (!wallet) {
    return NextResponse.json({ success: false, message: "Invalid token or no linked wallet" }, { status: 401 });
  }

  const allowed = await checkRateLimit(wallet);
  if (!allowed) {
    return NextResponse.json(
      { success: false, message: "Rate limit exceeded. Max 10 challenges per hour." },
      { status: 429 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: "Invalid JSON body" }, { status: 400 });
  }

  const type = body.type as string | undefined;

  if (type === "solo") {
    const { contentId, category, difficulty, answer, xpChallenger, proofTxHash, username } = body as Record<string, unknown>;

    if (!contentId || !category || !difficulty) {
      return NextResponse.json({ success: false, message: "Missing required fields" }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin()
      .from("challenges")
      .insert({
        mode: "SOLO",
        session_type: "solo_play",
        content_id: contentId as number,
        category: category as string,
        difficulty: difficulty as string,
        challenger_wallet: wallet,
        challenger_username: (username as string) || null,
        challenger_answer: (answer as string) || null,
        status: "COMPLETED",
        completed_at: new Date().toISOString(),
        xp_challenger: (xpChallenger as number) || 0,
        xp_target: 0,
        proof_tx_hash: (proofTxHash as string) || null,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ success: false, message: "Failed to create challenge" }, { status: 500 });
    }
    return NextResponse.json({ success: true, session: data as ChallengeSession });
  }

  if (type === "truth_social") {
    const { contentId, category, difficulty, challengerUsername, challengerAnswer, xpChallenger, xpTarget, proofTxHash } = body as Record<string, unknown>;

    if (!contentId || !category || !difficulty || !challengerAnswer) {
      return NextResponse.json({ success: false, message: "Missing required fields" }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin()
      .from("challenges")
      .insert({
        mode: "SOCIAL",
        session_type: "truth_showdown",
        content_id: contentId as number,
        category: category as string,
        difficulty: difficulty as string,
        challenger_wallet: wallet,
        challenger_username: (challengerUsername as string) || null,
        challenger_answer: challengerAnswer as string,
        status: "PENDING",
        proof_tx_hash: (proofTxHash as string) || null,
        xp_challenger: (xpChallenger as number) || 0,
        xp_target: (xpTarget as number) || 0,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ success: false, message: "Failed to create challenge" }, { status: 500 });
    }
    return NextResponse.json({ success: true, session: data as ChallengeSession });
  }

  if (type === "dare_chain") {
    const { contentId, category, difficulty, challengerUsername, chainRootId, parentId, chainDepth, xpChallenger, xpTarget, proofTxHash } = body as Record<string, unknown>;

    if (!contentId || !category || !difficulty) {
      return NextResponse.json({ success: false, message: "Missing required fields" }, { status: 400 });
    }

    const insertData: Record<string, unknown> = {
      mode: "SOCIAL",
      session_type: "dare_chain",
      content_id: contentId as number,
      category: category as string,
      difficulty: difficulty as string,
      challenger_wallet: wallet,
      challenger_username: (challengerUsername as string) || null,
      chain_root_id: (chainRootId as string) || null,
      parent_id: (parentId as string) || null,
      chain_depth: (chainDepth as number) || 1,
      status: "COMPLETED",
      completed_at: new Date().toISOString(),
      xp_challenger: (xpChallenger as number) || 0,
      xp_target: (xpTarget as number) || 0,
      proof_tx_hash: (proofTxHash as string) || null,
    };

    const { data: inserted, error } = await supabaseAdmin()
      .from("challenges")
      .insert(insertData)
      .select("*")
      .single();

    if (error || !inserted) {
      return NextResponse.json({ success: false, message: "Failed to create challenge" }, { status: 500 });
    }

    // Auto-set chain_root_id to self for root entries
    if (!chainRootId && inserted.id) {
      const { data: updated } = await supabaseAdmin()
        .from("challenges")
        .update({ chain_root_id: inserted.id })
        .eq("id", inserted.id)
        .select("*")
        .single();

      if (updated) {
        return NextResponse.json({ success: true, session: updated as ChallengeSession });
      }
    }

    return NextResponse.json({ success: true, session: inserted as ChallengeSession });
  }

  return NextResponse.json({ success: false, message: "Invalid challenge type" }, { status: 400 });
}
