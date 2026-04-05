import { NextResponse } from 'next/server';
import { supabase } from '@/app/lib/supabase';

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Check if it's a notification setup event from Farcaster Frame
    if (body.event === 'frame_added' || body.event === 'notifications_enabled') {
      const fid = body.interactor?.fid;
      const url = body.notificationDetails?.url;
      const token = body.notificationDetails?.token;

      if (fid && url && token) {
        // Use RPC to update without needing service role
        const { error } = await supabase.rpc('update_notification_token', {
          p_fid: fid,
          p_url: url,
          p_token: token
        });
        
        if (error) {
          console.error("RPC Error updating notification token:", error);
          return NextResponse.json({ success: false, error: error.message }, { status: 500 });
        }
      }
    } else if (body.event === 'notifications_disabled' || body.event === 'frame_removed') {
        const fid = body.interactor?.fid;
        if (fid) {
           await supabase.rpc('update_notification_token', {
              p_fid: fid,
              p_url: null,
              p_token: null
           });
        }
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Webhook error:", err);
    return NextResponse.json({ success: false }, { status: 400 });
  }
}
