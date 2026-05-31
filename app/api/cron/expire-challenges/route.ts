import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/app/lib/supabase-admin";

// POST /api/cron/expire-challenges
// Marks PENDING challenges past expiry as EXPIRED.
// Compatible with Vercel CRON, cron-job.org, pg_cron, or manual curl.
export async function POST() {
  try {
    const { data, error } = await supabaseAdmin()
      .from("challenges")
      .update({ status: "EXPIRED" })
      .eq("status", "PENDING")
      .lt("expired_at", new Date().toISOString())
      .select("id");

    if (error) {
      console.error("Expire challenges cron failed:", error.message);
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 }
      );
    }

    const count = data?.length || 0;
    console.log(`Expire challenges cron: ${count} challenges expired`);

    return NextResponse.json({
      success: true,
      expired: count,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Expire challenges cron exception:", message);
    return NextResponse.json(
      { success: false, message },
      { status: 500 }
    );
  }
}

// Support GET for browser testing and cron-job.org compatibility
export { POST as GET };
