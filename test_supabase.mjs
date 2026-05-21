import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { data, error } = await supabase
    .from('challenges')
    .insert({
      mode: 'SOLO',
      session_type: 'solo_play',
      content_id: 1,
      category: 'DEGEN',
      difficulty: 'EASY',
      challenger_wallet: '0x1234567890abcdef',
      status: 'COMPLETED',
      xp_challenger: 100,
      xp_target: 0
    })
    .select('*')
    .single();

  console.log("Error:", error);
  console.log("Data:", data);
}

run();
