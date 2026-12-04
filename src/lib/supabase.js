import { createClient } from '@supabase/supabase-js';

const rawUrl = import.meta.env.VITE_SUPABASE_URL || '';
const rawKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

const supabaseUrl = rawUrl.trim().replace(/^["']|["']$/g, '');
const supabaseAnonKey = rawKey.trim().replace(/^["']|["']$/g, '');

let client = null;
let erroCriacao = '';

if (!supabaseUrl || !supabaseAnonKey) {
  erroCriacao = 'Chaves VITE_SUPABASE_URL ou VITE_SUPABASE_ANON_KEY vazias neste APK.';
} else {
  try {
    client = createClient(supabaseUrl, supabaseAnonKey);
  } catch (err) {
    erroCriacao = `Configuração inválida do Supabase: ${err.message} (URL lida: "${supabaseUrl}")`;
  }
}

export const supabase = client;
export const supabaseErro = erroCriacao;