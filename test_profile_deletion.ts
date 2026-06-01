import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://dpqukerjujsmnexukimg.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRwcXVrZXJqdWpzbW5leHVraW1nIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk5OTgwMTksImV4cCI6MjA4NTU3NDAxOX0.xgx53x693HPBCxQxJvL5ihBSFZhtiGZGF28OBrtLtwA';

const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  console.log('Inserting a temporary test profile...');
  // Let's generate a temporary UUID to insert
  const tempId = '99999999-9999-9999-9999-999999999999';
  
  const { data, error } = await supabase.from('profiles').insert([{
    id: tempId,
    email: 'temp_test_user@uti.com',
    full_name: 'Temp Test User Deletable',
    role: 'user',
    is_approved: false
  }]).select();
  
  if (error) {
    console.error('Error inserting test profile:', error.message);
    return;
  }
  
  console.log('Inserted profile successfully. Now testing deletion...');
  const { error: delErr } = await supabase.from('profiles').delete().eq('id', tempId);
  if (delErr) {
    console.error('DELETE FAILED with error:', delErr.message, 'details:', delErr.details);
  } else {
    console.log('DELETION SUCCEEDED! There are no global constraints blocking profile deletes for unused accounts.');
  }
}

run();
