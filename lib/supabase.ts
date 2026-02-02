
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.7';

/**
 * CONFIGURAÇÃO DO SUPABASE
 * 
 * persistSession: true + storage: window.sessionStorage 
 * garante que ao fechar a aba, o token seja removido, 
 * forçando o login no próximo acesso.
 */

const supabaseUrl = 
  (window as any).process?.env?.SUPABASE_URL || 
  (window as any).process?.env?.NEXT_PUBLIC_SUPABASE_URL ||
  'https://dpqukerjujsmnexukimg.supabase.co';

const supabaseAnonKey = 
  (window as any).process?.env?.SUPABASE_ANON_KEY || 
  (window as any).process?.env?.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRwcXVrZXJqdWpzbW5leHVraW1nIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk5OTgwMTksImV4cCI6MjA4NTU3NDAxOX0.xgx53x693HPBCxQxJvL5ihBSFZhtiGZGF28OBrtLtwA';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    storage: window.sessionStorage, // Troca de localStorage para sessionStorage
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});
