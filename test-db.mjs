const url = process.env.VITE_SUPABASE_URL + '/rest/v1/admissions?select=*&limit=1';
fetch(url, {
  headers: {
    apikey: process.env.VITE_SUPABASE_ANON_KEY,
    Authorization: 'Bearer ' + process.env.VITE_SUPABASE_ANON_KEY
  }
}).then(r => r.json()).then(console.log).catch(console.error);
