
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.7';

/**
 * CONFIGURAÇÃO DO SUPABASE PARA VERCEL
 * 
 * Verificamos a existência de import.meta.env antes de acessar as chaves
 * para evitar erros em ambientes onde o objeto não está definido (como em pré-renderização ou builds específicos).
 */

// Extraímos o objeto env com segurança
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
    storage: window.sessionStorage, // Mantém sessão apenas enquanto a aba estiver aberta
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});
