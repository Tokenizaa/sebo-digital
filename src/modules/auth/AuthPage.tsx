import { useState } from 'react';
import { BookOpen, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from 'lucide-react';
import { ADMIN_EMAIL, signIn, signUp, type AuthSession } from '../../lib/auth';

export function AuthPage({ onAuthenticated }: { onAuthenticated: (session: AuthSession) => void }) {
  const [mode, setMode] = useState<'login'|'signup'>('login');
  const [name, setName] = useState('Netto Farias');
  const [email, setEmail] = useState(ADMIN_EMAIL);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setLoading(true); setError(''); setMessage('');
    try {
      if (mode === 'signup') {
        const result = await signUp(email, password, name);
        if (result.session) onAuthenticated(result.session);
        else { setMode('login'); setMessage('Cadastro recebido. Confirme o e-mail enviado pelo Supabase e depois entre com sua senha.'); }
      } else {
        onAuthenticated(await signIn(email, password));
      }
    } catch (err) { setError(err instanceof Error ? err.message : 'Não foi possível concluir a autenticação.'); }
    finally { setLoading(false); }
  }

  return <main className="min-h-[100dvh] w-full bg-slate-950 px-4 py-8 sm:px-6 flex items-center justify-center">
    <div className="w-full max-w-[440px]">
      <div className="text-center mb-7">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-teal-400/30 bg-teal-400/10 shadow-[0_0_35px_rgba(45,212,191,.16)]"><BookOpen className="h-7 w-7 text-teal-300"/></div>
        <h1 className="text-2xl font-semibold tracking-tight text-white">Sebo Omnichannel</h1>
        <p className="mt-2 text-sm text-slate-400">Acesso seguro à plataforma de gestão</p>
      </div>
      <form onSubmit={submit} className="rounded-2xl border border-slate-700 bg-slate-900/90 p-5 shadow-2xl sm:p-7 space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-white">{mode === 'login' ? 'Entrar na plataforma' : 'Criar conta administrativa'}</h2>
          <p className="mt-1 text-sm text-slate-400">{mode === 'login' ? 'Use seu e-mail e senha para continuar.' : 'O primeiro cadastro está limitado ao administrador principal.'}</p>
        </div>
        {mode === 'signup' && <label className="block space-y-1.5"><span className="text-xs font-medium text-slate-300">Nome</span><input value={name} onChange={e=>setName(e.target.value)} required autoComplete="name" className="w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-3 text-sm text-white outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-400/20"/></label>}
        <label className="block space-y-1.5"><span className="text-xs font-medium text-slate-300">E-mail</span><span className="relative block"><Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"/><input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="email" className="w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950 py-3 pl-9 pr-3 text-sm text-white outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-400/20"/></span></label>
        <label className="block space-y-1.5"><span className="text-xs font-medium text-slate-300">Senha</span><span className="relative block"><LockKeyhole className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"/><input type={showPassword?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} required minLength={8} autoComplete={mode==='login'?'current-password':'new-password'} className="w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950 py-3 pl-9 pr-11 text-sm text-white outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-400/20"/><button type="button" onClick={()=>setShowPassword(v=>!v)} aria-label={showPassword?'Ocultar senha':'Mostrar senha'} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">{showPassword?<EyeOff className="h-4 w-4"/>:<Eye className="h-4 w-4"/>}</button></span><span className="block text-[11px] text-slate-500">Mínimo de 8 caracteres.</span></label>
        {error && <div role="alert" className="break-words rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-sm text-red-300">{error}</div>}
        {message && <div role="status" className="break-words rounded-lg border border-teal-500/30 bg-teal-500/10 px-3 py-2.5 text-sm text-teal-200">{message}</div>}
        <button disabled={loading} type="submit" className="w-full rounded-lg bg-teal-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-teal-400 disabled:cursor-wait disabled:opacity-60">{loading?'Aguarde...':mode==='login'?'Entrar':'Criar minha conta'}</button>
        <button type="button" onClick={()=>{setMode(v=>v==='login'?'signup':'login');setError('');setMessage('');}} className="w-full py-2 text-sm font-medium text-teal-300 hover:text-teal-200">{mode==='login'?'Primeiro acesso? Criar conta':'Já possui conta? Entrar'}</button>
        <div className="flex items-start gap-2 border-t border-slate-800 pt-4 text-xs leading-relaxed text-slate-500"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-400"/><span>Cadastro restrito ao e-mail administrador autorizado. O formulário público de onboarding continua acessível pelo link compartilhado.</span></div>
      </form>
    </div>
  </main>;
}
