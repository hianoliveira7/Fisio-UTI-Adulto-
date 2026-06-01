import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://dpqukerjujsmnexukimg.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRwcXVrZXJqdWpzbW5leHVraW1nIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk5OTgwMTksImV4cCI6MjA4NTU3NDAxOX0.xgx53x693HPBCxQxJvL5ihBSFZhtiGZGF28OBrtLtwA';

const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  console.log('Inserting/modifying tables for shift announcement and swap system...');

  const t1SQL = `
    CREATE TABLE IF NOT EXISTS roster_offers (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      month_year TEXT NOT NULL,
      date TEXT NOT NULL,
      period TEXT NOT NULL,
      offered_by TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      type TEXT NOT NULL DEFAULT 'anuncio',
      target_date TEXT,
      target_period TEXT,
      target_staff TEXT,
      accepted_by TEXT,
      created_at TIMESTAMPTZ DEFAULT now()
    );
  `;

  const t2SQL = `
    CREATE TABLE IF NOT EXISTS roster_notifications (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      month_year TEXT NOT NULL,
      message TEXT NOT NULL,
      is_read BOOLEAN DEFAULT false,
      created_at TIMESTAMPTZ DEFAULT now()
    );
  `;

  const { error: err1 } = await supabase.rpc('exec_sql', { sql: t1SQL });
  if (err1) {
    console.error('Error creating roster_offers:', err1);
  } else {
    console.log('Table roster_offers checked/created.');
  }

  const { error: err2 } = await supabase.rpc('exec_sql', { sql: t2SQL });
  if (err2) {
    console.error('Error creating roster_notifications:', err2);
  } else {
    console.log('Table roster_notifications checked/created.');
  }
}

run();
