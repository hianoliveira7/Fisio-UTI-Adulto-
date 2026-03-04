import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://dpqukerjujsmnexukimg.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRwcXVrZXJqdWpzbW5leHVraW1nIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk5OTgwMTksImV4cCI6MjA4NTU3NDAxOX0.xgx53x693HPBCxQxJvL5ihBSFZhtiGZGF28OBrtLtwA';

const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { error: err1 } = await supabase.rpc('exec_sql', { sql: 'ALTER TABLE evolutions ADD COLUMN IF NOT EXISTS user_matutino TEXT;' });
  const { error: err2 } = await supabase.rpc('exec_sql', { sql: 'ALTER TABLE evolutions ADD COLUMN IF NOT EXISTS user_vespertino TEXT;' });
  const { error: err3 } = await supabase.rpc('exec_sql', { sql: 'ALTER TABLE evolutions ADD COLUMN IF NOT EXISTS user_noite TEXT;' });
  
  if (err1 || err2 || err3) {
    console.log('RPC failed, likely no permission or RPC not defined. Falling back to text-based tracking.');
  } else {
    console.log('Columns added successfully.');
  }
}
run();
