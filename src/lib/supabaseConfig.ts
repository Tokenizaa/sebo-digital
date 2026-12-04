/**
 * Configuração pública do cliente Supabase no navegador.
 * Utiliza exclusivamente variáveis VITE_* (nunca incluir SERVICE_ROLE_KEY aqui).
 */
export interface PublicSupabaseEnvironment {
  url: string | null;
  anonKey: string | null;
  isConfigured: boolean;
}

export function getPublicSupabaseEnvironment(): PublicSupabaseEnvironment {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim() || null;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || null;

  return {
    url,
    anonKey,
    isConfigured: Boolean(url && anonKey),
  };
}
