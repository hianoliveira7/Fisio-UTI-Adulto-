
import { createClient } from '@supabase/supabase-js';

/**
 * CONFIGURAÇÃO DO SUPABASE PARA VERCEL
 */

const env = (import.meta as any)?.env;

const supabaseUrl = 
  env?.VITE_SUPABASE_URL || 
  'https://dpqukerjujsmnexukimg.supabase.co';

const supabaseAnonKey = 
  env?.VITE_SUPABASE_ANON_KEY || 
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRwcXVrZXJqdWpzbW5leHVraW1nIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk5OTgwMTksImV4cCI6MjA4NTU3NDAxOX0.xgx53x693HPBCxQxJvL5ihBSFZhtiGZGF28OBrtLtwA';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    storage: typeof window !== 'undefined' ? window.localStorage : undefined,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});
