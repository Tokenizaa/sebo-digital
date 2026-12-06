import { getPublicSupabaseEnvironment } from './supabaseConfig';

export const ADMIN_EMAIL = 'nettoscorp@gmail.com';
const STORAGE_KEY = 'sebo_admin_session';

export interface AuthSession {
  access_token: string;
  refresh_token: string;
  expires_at?: number;
  user: { id: string; email?: string };
}

function config() {
  const env = getPublicSupabaseEnvironment();
  if (!env.url || !env.anonKey) throw new Error('A conexão com o Supabase não está configurada.');
  return { url: env.url.replace(/\/$/, ''), key: env.anonKey };
}

export function readAuthSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) as AuthSession : null;
  } catch { return null; }
}

function saveSession(session: AuthSession | null) {
  if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  else localStorage.removeItem(STORAGE_KEY);
}

async function authRequest(path: string, body?: unknown, accessToken?: string) {
  const { url, key } = config();
  const response = await fetch(url + '/auth/v1/' + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { apikey: key, 'Content-Type': 'application/json', ...(accessToken ? { Authorization: 'Bearer ' + accessToken } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.msg || data.message || data.error_description || data.error || 'Falha na autenticação.');
  return data;
}

export async function signIn(email: string, password: string): Promise<AuthSession> {
  if (email.trim().toLowerCase() !== ADMIN_EMAIL) throw new Error('Este e-mail não está autorizado a acessar a administração.');
  const data = await authRequest('token?grant_type=password', { email: ADMIN_EMAIL, password });
  if (data.user?.email?.toLowerCase() !== ADMIN_EMAIL) throw new Error('Conta sem autorização administrativa.');
  const session: AuthSession = { access_token: data.access_token, refresh_token: data.refresh_token, expires_at: Math.floor(Date.now()/1000) + Number(data.expires_in || 3600), user: data.user };
  saveSession(session);
  return session;
}

export async function signUp(email: string, password: string, name: string): Promise<{ session: AuthSession | null; confirmationRequired: boolean }> {
  if (email.trim().toLowerCase() !== ADMIN_EMAIL) throw new Error('O cadastro inicial está restrito ao e-mail administrador autorizado.');
  if (password.length < 8) throw new Error('A senha deve ter pelo menos 8 caracteres.');
  const data = await authRequest('signup', { email: ADMIN_EMAIL, password, data: { full_name: name } });
  if (!data.access_token || !data.refresh_token) return { session: null, confirmationRequired: true };
  if (data.user?.email?.toLowerCase() !== ADMIN_EMAIL) throw new Error('Não foi possível validar a conta administrativa.');
  const session: AuthSession = { access_token: data.access_token, refresh_token: data.refresh_token, expires_at: Math.floor(Date.now()/1000) + Number(data.expires_in || 3600), user: data.user };
  saveSession(session);
  return { session, confirmationRequired: false };
}

export async function getValidSession(): Promise<AuthSession | null> {
  let session = readAuthSession();
  if (!session && typeof window !== 'undefined' && window.location.hash.includes('access_token=')) {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token') || '';
    if (accessToken && refreshToken) {
      try {
        const user = await authRequest('user', undefined, accessToken);
        if (user?.email?.toLowerCase() === ADMIN_EMAIL) {
          session = { access_token: accessToken, refresh_token: refreshToken, expires_at: Math.floor(Date.now()/1000) + Number(params.get('expires_in') || 3600), user };
          saveSession(session);
        }
      } catch { /* invalid or expired confirmation link */ }
    }
    window.history.replaceState({}, document.title, window.location.pathname + window.location.search);
  }
  if (!session || session.user?.email?.toLowerCase() !== ADMIN_EMAIL) { saveSession(null); return null; }
  if (session.expires_at && session.expires_at > Math.floor(Date.now()/1000) + 60) return session;
  try {
    const data = await authRequest('token?grant_type=refresh_token', { refresh_token: session.refresh_token });
    session = { access_token: data.access_token, refresh_token: data.refresh_token, expires_at: Math.floor(Date.now()/1000) + Number(data.expires_in || 3600), user: data.user };
    if (session.user?.email?.toLowerCase() !== ADMIN_EMAIL) { saveSession(null); return null; }
    saveSession(session);
    return session;
  } catch { saveSession(null); return null; }
}

export async function signOut() {
  const session = readAuthSession();
  if (session) await authRequest('logout', {}, session.access_token).catch(() => {});
  saveSession(null);
}

export async function adminFetchHeaders(): Promise<Record<string, string>> {
  const session = await getValidSession();
  if (!session) throw new Error('Sua sessão expirou. Entre novamente.');
  return { Authorization: 'Bearer ' + session.access_token };
}
