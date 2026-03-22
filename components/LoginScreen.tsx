import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { createPasswordResetRequest } from '../services/api';

interface Props {
  onLogin: (role: 'admin' | 'user', name: string, email?: string) => void;
}

const LoginScreen: React.FC<Props> = ({ onLogin }) => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    
    if (isResetting) {
      const identifier = email.trim();
      if (!identifier || !newPassword.trim()) {
        setError('Preencha o e-mail e a nova senha desejada.');
        return;
      }
      setLoading(true);
      try {
        let resetEmail = identifier;
        let resolvedName = identifier;

        // Tenta encontrar o perfil para garantir que o usuário existe e pegar o e-mail correto
        // Isso evita que o admin tente aprovar uma redefinição de um e-mail que não existe no Auth
        const { data: profileSearch, error: searchError } = await supabase
          .from('profiles')
          .select('email, full_name')
          .or(`email.eq."${identifier}",full_name.ilike."${identifier}"`)
          .maybeSingle();

        if (searchError) {
          console.error("Erro ao buscar perfil:", searchError);
          // Se der erro de permissão (RLS), tentamos seguir apenas se o identificador parecer um e-mail
          if (!identifier.includes('@')) {
            throw new Error('Não foi possível validar seu usuário. Tente usar seu e-mail de cadastro.');
          }
        } else if (!profileSearch) {
          throw new Error('Usuário não encontrado. Verifique se o e-mail ou nome completo estão corretos e se você já possui cadastro.');
        } else {
          resetEmail = profileSearch.email || identifier;
          resolvedName = profileSearch.full_name || identifier;
        }

        await createPasswordResetRequest(resetEmail, resolvedName, newPassword.trim());
        setMessage('Solicitação de redefinição enviada. O administrador precisa aprovar sua nova senha antes que você possa entrar.');
        setEmail('');
        setNewPassword('');
        setTimeout(() => setIsResetting(false), 8000);
      } catch (err: any) {
        setError(err.message || 'Erro ao solicitar redefinição.');
      } finally {
        setLoading(false);
      }
      return;
    }

    // Limpa espaços em branco acidentais
    const identifier = email.trim();
    const cleanPassword = password.trim();
    const cleanFullName = fullName.trim();

    if (!identifier || !cleanPassword || (isRegistering && !cleanFullName)) {
      setError('Campos obrigatórios ausentes.');
      return;
    }

    setLoading(true);

    try {
      if (isRegistering) {
        const { error: signUpError } = await supabase.auth.signUp({
          email: identifier,
          password: cleanPassword,
          options: {
            data: {
              full_name: cleanFullName,
              role: 'user',
              is_approved: false
            }
          }
        });

        if (signUpError) throw signUpError;
        try {
          await supabase.auth.signOut({ scope: 'local' });
        } catch (e) {
          // Ignore sign out error
        }
        
        setMessage('Solicitação enviada. Aguarde a validação do administrador do hospital.');
        setFullName('');
        setEmail('');
        setPassword('');
        setTimeout(() => setIsRegistering(false), 6000);
      } else {
        let loginEmail = identifier;

        // Se não houver @, tratamos como nome completo
        if (!identifier.includes('@')) {
          const { data: profileSearch, error: searchError } = await supabase
            .from('profiles')
            .select('email')
            .ilike('full_name', identifier)
            .maybeSingle();

          if (searchError) {
            console.error("Erro na busca por nome:", searchError);
            throw new Error('Erro de permissão no banco. Verifique as políticas de RLS.');
          }
          
          if (!profileSearch) {
            throw new Error('Usuário não encontrado. Verifique se digitou seu nome completo exatamente como no cadastro.');
          }
          
          loginEmail = profileSearch.email;
        }

        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email: loginEmail,
          password: cleanPassword
        });

        if (signInError) throw signInError;

        const user = data.user;
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('is_approved, full_name, role')
          .eq('id', user.id)
          .single();

        if (profileError) {
          try {
            await supabase.auth.signOut({ scope: 'local' });
          } catch (e) {
            // Ignore sign out error
          }
          throw new Error('Perfil não encontrado no banco de dados.');
        }

        const role = (profile.role || 'user').toLowerCase();
        const isApproved = profile.is_approved === true || role === 'admin';

        if (!isApproved) {
            try {
              await supabase.auth.signOut({ scope: 'local' });
            } catch (e) {
              // Ignore sign out error
            }
            throw new Error('Acesso pendente de aprovação.');
        }

        onLogin(role as any, profile.full_name, user.email);
      }
    } catch (err: any) {
      const msg = (err?.message || '').toLowerCase();
      if (msg.includes('refresh_token') || msg.includes('refresh token') || msg.includes('not found') || msg.includes('invalid refresh token')) {
        localStorage.clear();
        sessionStorage.clear();
        window.location.reload();
        return;
      }
      setError(err.message || 'Falha na autenticação.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 relative overflow-hidden bg-slate-50 dark:bg-[#020617] font-sans">
      <div className="fixed top-[-15%] left-[-15%] w-[50%] h-[50%] bg-brand-500/10 dark:bg-brand-900/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="fixed bottom-[-15%] right-[-15%] w-[50%] h-[50%] bg-brand-600/10 dark:bg-brand-800/10 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="w-full max-w-md relative z-10 animate-fadeIn">
        <div className="flex flex-col items-center mb-10 text-center">
            <div className="w-20 h-20 rounded-3xl bg-brand-600 text-white flex items-center justify-center text-3xl shadow-2xl shadow-brand-500/40 mb-6">
              <i className="fas fa-stethoscope"></i>
            </div>
            <h1 className="font-display font-extrabold text-4xl text-slate-900 dark:text-white leading-tight">
              UTI <span className="text-brand-600">Adulto</span>
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-[0.25em] mt-2 border-t border-slate-200 dark:border-slate-800 pt-2 px-4">
              Gestão de Fisioterapia
            </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl p-8 border border-slate-200 dark:border-slate-800 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-brand-600"></div>

          <div className="flex bg-slate-100 dark:bg-slate-800/50 p-1 rounded-xl mb-8">
            <button 
              onClick={() => { setIsRegistering(false); setIsResetting(false); }} 
              className={`flex-1 py-2.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${!isRegistering && !isResetting ? 'bg-white dark:bg-slate-700 text-brand-700 dark:text-white shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
            >
              Entrar
            </button>
            <button 
              onClick={() => { setIsRegistering(true); setIsResetting(false); }} 
              className={`flex-1 py-2.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${isRegistering ? 'bg-white dark:bg-slate-700 text-brand-700 dark:text-white shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
            >
              Cadastrar
            </button>
          </div>

          <form onSubmit={handleAuth} className="space-y-6">
            {isResetting ? (
              <>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase ml-1 tracking-widest">E-mail ou Nome</label>
                  <div className="relative">
                    <i className="fas fa-user absolute left-4 top-1/2 -translate-y-1/2 text-slate-300"></i>
                    <input required type="text" value={email} onChange={e => setEmail(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl py-3.5 pl-12 pr-4 text-sm outline-none focus:ring-1 focus:ring-brand-500 dark:text-white font-medium" placeholder="Digite seu e-mail ou nome completo" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase ml-1 tracking-widest">Nova Senha Desejada</label>
                  <div className="relative">
                    <i className="fas fa-key absolute left-4 top-1/2 -translate-y-1/2 text-slate-300"></i>
                    <input required type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl py-3.5 pl-12 pr-4 text-sm outline-none focus:ring-1 focus:ring-brand-500 dark:text-white font-medium" placeholder="••••••••" />
                  </div>
                </div>
              </>
            ) : (
              <>
                {isRegistering && (
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase ml-1 tracking-widest">Nome Completo</label>
                    <div className="relative">
                      <i className="fas fa-user-md absolute left-4 top-1/2 -translate-y-1/2 text-slate-300"></i>
                      <input required type="text" value={fullName} onChange={e => setFullName(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl py-3.5 pl-12 pr-4 text-sm outline-none focus:ring-1 focus:ring-brand-500 dark:text-white font-medium" placeholder="Ex: Dr. Silva" />
                    </div>
                  </div>
                )}
                
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase ml-1 tracking-widest">
                    {isRegistering ? 'E-mail Profissional' : 'E-mail ou Nome'}
                  </label>
                  <div className="relative">
                    <i className={`${isRegistering ? 'fas fa-envelope' : 'fas fa-user-circle'} absolute left-4 top-1/2 -translate-y-1/2 text-slate-300`}></i>
                    <input required type="text" value={email} onChange={e => setEmail(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl py-3.5 pl-12 pr-4 text-sm outline-none focus:ring-1 focus:ring-brand-500 dark:text-white font-medium" placeholder={isRegistering ? "nome@hospital.com" : "E-mail ou seu nome completo"} />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase ml-1 tracking-widest">Senha</label>
                    {!isRegistering && (
                      <button 
                        type="button"
                        onClick={() => setIsResetting(true)}
                        className="text-[9px] font-bold text-brand-600 hover:text-brand-700 uppercase tracking-tighter"
                      >
                        Esqueci a senha
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <i className="fas fa-lock absolute left-4 top-1/2 -translate-y-1/2 text-slate-300"></i>
                    <input required type="password" value={password} onChange={e => setPassword(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl py-3.5 pl-12 pr-4 text-sm outline-none focus:ring-1 focus:ring-brand-500 dark:text-white font-medium" placeholder="••••••••" />
                  </div>
                </div>
              </>
            )}

            {error && (
              <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 text-[10px] font-black uppercase flex items-center gap-3 border border-rose-100 dark:border-rose-800/50">
                <i className="fas fa-exclamation-triangle"></i>
                {error}
              </div>
            )}

            {message && (
              <div className="p-4 rounded-xl bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 text-[10px] font-bold flex items-center gap-4 border border-brand-100 dark:border-brand-800/50 uppercase">
                <i className="fas fa-info-circle text-lg"></i>
                <p>{message}</p>
              </div>
            )}

            <button type="submit" disabled={loading} className="w-full py-4 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-black text-xs uppercase tracking-[0.2em] shadow-lg shadow-brand-500/20 transition-all disabled:opacity-50 flex items-center justify-center gap-3">
              {loading ? <i className="fas fa-circle-notch fa-spin"></i> : (isResetting ? 'Solicitar Redefinição' : isRegistering ? 'Solicitar Acesso' : 'Autenticar')}
            </button>
            
            {isResetting && (
              <button 
                type="button" 
                onClick={() => setIsResetting(false)}
                className="w-full text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-slate-600 transition-colors"
              >
                Voltar ao Login
              </button>
            )}
          </form>
        </div>

        <div className="mt-12 text-center space-y-4">
            <button 
              onClick={() => {
                localStorage.clear();
                window.location.reload();
              }}
              className="text-[8px] font-black text-slate-400 hover:text-brand-600 uppercase tracking-widest transition-colors"
            >
              Problemas com login?
            </button>
            <div>
              <p className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.5em]">Gestão Hospitalar de Precisão</p>
              <p className="text-[8px] font-bold text-slate-400 uppercase mt-2">Desenvolvido por Hian Oliveira • &copy; 2024</p>
            </div>
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;
