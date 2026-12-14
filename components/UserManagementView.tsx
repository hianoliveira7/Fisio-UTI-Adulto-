
import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { UserProfile, UserRole, PasswordResetRequest } from '../types';
import UserDetailsModal from './UserDetailsModal';

interface Props {
  users: UserProfile[];
  currentUserId?: string;
  passwordRequests?: PasswordResetRequest[];
  onUpdateRole: (userId: string, newRole: UserRole, assignedPosto?: string, isRotinaFlag?: boolean) => void;
  onApprove: (userId: string) => void;
  onReject: (userId: string) => void;
  onDeleteUser: (userId: string) => void;
  onApproveReset?: (requestId: string) => void;
  onRejectReset?: (requestId: string) => void;
}

const POSTO_OPTIONS = [
  { id: '1', label: 'Posto 1', beds: 'Leitos 01 a 10' },
  { id: '2', label: 'Posto 2', beds: 'Leitos 11 a 20' },
  { id: '3', label: 'Posto 3', beds: 'Leitos 21 a 30' },
  { id: '4', label: 'Posto 4', beds: 'Leitos 31 a 40' },
  { id: '5', label: 'Posto 5', beds: 'Leitos 41 a 50' },
  { id: '6', label: 'Posto 6', beds: 'Leitos 51 a 60' },
];

const UserManagementView: React.FC<Props> = ({ 
  users, 
  currentUserId,
  passwordRequests = [], 
  onUpdateRole, 
  onApprove, 
  onReject,
  onDeleteUser,
  onApproveReset,
  onRejectReset
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<'todos' | UserRole>('todos');
  const [viewUser, setViewUser] = useState<UserProfile | null>(null);
  const [rotinaTargetUser, setRotinaTargetUser] = useState<UserProfile | null>(null);
  const [selectedPosto, setSelectedPosto] = useState<string>('1');

  const isUserRotina = (u: UserProfile) => u.role === 'rotina' || u.is_rotina === true;

  const roleCounts = useMemo(() => {
    return users.reduce(
      (acc, u) => {
        if (u.role === 'admin') acc.admin += 1;
        if (isUserRotina(u)) acc.rotina += 1;
        if (u.role === 'user' && !u.is_rotina) acc.user += 1;
        return acc;
      },
      { todos: users.length, admin: 0, rotina: 0, user: 0 }
    );
  }, [users]);

  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      const matchesSearch =
        u.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (u.email || '').toLowerCase().includes(searchTerm.toLowerCase());
      const matchesRole =
        roleFilter === 'todos'
          ? true
          : roleFilter === 'rotina'
            ? isUserRotina(u)
            : roleFilter === 'admin'
              ? u.role === 'admin'
              : u.role === 'user' && !u.is_rotina;
      return matchesSearch && matchesRole;
    });
  }, [users, searchTerm, roleFilter]);

  const openRotinaModal = (user: UserProfile) => {
    setRotinaTargetUser(user);
    setSelectedPosto(user.assigned_posto || '1');
  };

  const confirmRotinaAssignment = () => {
    if (!rotinaTargetUser) return;
    const preserveAdmin = rotinaTargetUser.role === 'admin';
    onUpdateRole(rotinaTargetUser.id, preserveAdmin ? 'admin' : 'rotina', selectedPosto, true);
    setRotinaTargetUser(null);
  };

  const removeRotinaFromUser = (user: UserProfile) => {
    const preserveAdmin = user.role === 'admin';
    onUpdateRole(user.id, preserveAdmin ? 'admin' : 'user', undefined, false);
    if (rotinaTargetUser?.id === user.id) {
      setRotinaTargetUser(null);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Modal de Detalhes */}
      <UserDetailsModal 
        isOpen={!!viewUser} 
        onClose={() => setViewUser(null)} 
        user={viewUser} 
      />

      {/* Modal de Seleção de Posto para Perfil Rotina */}
      {rotinaTargetUser && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
            onClick={() => setRotinaTargetUser(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-5 animate-fadeIn">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 text-[10px] font-black uppercase tracking-widest border border-teal-200 dark:border-teal-800 mb-2">
                  <i className="fas fa-user-shield"></i> Perfil Rotina
                </span>
                <h3 className="text-lg font-black text-slate-900 dark:text-white leading-tight">
                  Selecionar Posto Responsável
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Defina qual Posto <strong className="text-slate-700 dark:text-slate-200">{rotinaTargetUser.full_name}</strong> poderá auditar e acompanhar.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRotinaTargetUser(null)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white flex items-center justify-center transition-colors"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {POSTO_OPTIONS.map((posto) => {
                const isSelected = selectedPosto === posto.id;
                return (
                  <button
                    key={posto.id}
                    type="button"
                    onClick={() => setSelectedPosto(posto.id)}
                    className={`p-3.5 rounded-2xl border text-left transition-all ${
                      isSelected
                        ? 'bg-teal-600 text-white border-teal-600 shadow-md ring-2 ring-teal-500/30'
                        : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-teal-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-black text-sm">{posto.label}</span>
                      {isSelected && <i className="fas fa-check-circle text-xs"></i>}
                    </div>
                    <p className={`text-[11px] mt-0.5 font-medium ${isSelected ? 'text-teal-100' : 'text-slate-400'}`}>
                      {posto.beds}
                    </p>
                  </button>
                );
              })}
            </div>

            {rotinaTargetUser.role === 'admin' ? (
              <div className="rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 p-3 text-[11px] text-indigo-800 dark:text-indigo-200 leading-relaxed">
                <strong className="font-black">Conta Administradora:</strong> Todas as permissões de Administrador serão mantidas. Será adicionado apenas o vínculo e a identificação de <strong>Rotina • Posto {selectedPosto}</strong>.
              </div>
            ) : (
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 p-3 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                <strong className="font-bold text-slate-800 dark:text-white">Escopo liberado:</strong> Mapa de cobertura, turnos não registrados, resumo executivo, auditoria de indicadores e autoria de dados exclusivamente do <strong>Posto {selectedPosto}</strong>.
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {isUserRotina(rotinaTargetUser) ? (
                <button
                  type="button"
                  onClick={() => removeRotinaFromUser(rotinaTargetUser)}
                  className="px-4 py-2.5 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-xs font-bold text-rose-600 dark:text-rose-300 hover:bg-rose-100 transition-colors flex items-center gap-1.5"
                >
                  <i className="fas fa-user-minus"></i>
                  Retirar da Rotina
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRotinaTargetUser(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={confirmRotinaAssignment}
                  className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-black uppercase tracking-wider shadow-md transition-all flex items-center gap-2"
                >
                  <i className="fas fa-check"></i>
                  {rotinaTargetUser.role === 'admin'
                    ? `Admin + Rotina • P${selectedPosto}`
                    : `Confirmar Rotina • P${selectedPosto}`}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Seção de Solicitações de Senha */}
      {passwordRequests.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-900/10 p-8 rounded-[2.5rem] border border-amber-100 dark:border-amber-800/50 shadow-sm">
          <div className="mb-6">
            <h3 className="font-bold text-lg text-amber-800 dark:text-amber-400 flex items-center gap-2">
              <i className="fas fa-key"></i>
              Solicitações de Redefinição de Senha
            </h3>
            <p className="text-xs text-amber-600/70 dark:text-amber-400/50 font-medium uppercase tracking-widest mt-1">Aprovação necessária para alteração de credenciais.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {passwordRequests.map(req => (
              <div key={req.id} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-amber-100 dark:border-amber-800 shadow-sm flex flex-col gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center text-amber-600">
                    <i className="fas fa-user"></i>
                  </div>
                  <div>
                    <p className="font-bold text-sm text-slate-800 dark:text-white">{req.full_name}</p>
                    <p className="text-[10px] text-slate-400 font-medium uppercase tracking-tighter">{req.email}</p>
                  </div>
                </div>
                
                <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Nova Senha Solicitada</p>
                  <p className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300">••••••••</p>
                </div>

                <div className="flex gap-2 mt-2">
                  <button 
                    onClick={() => onApproveReset?.(req.id)}
                    className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[9px] font-black uppercase tracking-widest transition-all shadow-md"
                  >
                    Aprovar
                  </button>
                  <button 
                    onClick={() => onRejectReset?.(req.id)}
                    className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-[9px] font-black uppercase tracking-widest transition-all shadow-md"
                  >
                    Recusar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="font-bold text-lg text-slate-800 dark:text-white flex items-center gap-2">
              <i className="fas fa-users-cog text-indigo-500"></i>
              Membros da Equipe
            </h3>
            <p className="text-xs text-slate-400 font-medium">Controle total sobre cargos e permissões de acesso (Admin, Rotina por Posto ou Usuário).</p>
          </div>
          <div className="relative w-full lg:w-80">
            <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
            <input 
              type="text" 
              placeholder="Buscar por nome ou e-mail..." 
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-6 py-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-6">
          {([
            { id: 'todos', label: `Todos (${roleCounts.todos})`, activeClass: 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white' },
            { id: 'rotina', label: `Rotina (${roleCounts.rotina})`, activeClass: 'bg-teal-600 text-white border-teal-600' },
            { id: 'admin', label: `Admin (${roleCounts.admin})`, activeClass: 'bg-indigo-600 text-white border-indigo-600' },
            { id: 'user', label: `Usuário (${roleCounts.user})`, activeClass: 'bg-slate-600 text-white border-slate-600' },
          ] as const).map((tab) => {
            const isActive = roleFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRoleFilter(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all ${
                  isActive
                    ? tab.activeClass
                    : 'bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                <th className="px-6 py-4">Membro</th>
                <th className="px-6 py-4">Acesso</th>
                <th className="px-6 py-4">Cargo Atual</th>
                <th className="px-6 py-4 text-center">Ficha</th>
                <th className="px-6 py-4 text-right">Ações de Gestão</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50">
              {filteredUsers.length > 0 ? filteredUsers.map((user) => (
                <tr key={user.id} className="group hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors">
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold text-xs uppercase border border-slate-100 dark:border-slate-800">
                        {user.avatar_url ? (
                           <img src={user.avatar_url} alt="Avatar" className="w-full h-full rounded-xl object-cover" />
                        ) : (
                           user.full_name.substring(0, 2)
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-bold text-sm text-slate-700 dark:text-slate-200">{user.full_name}</p>
                          {isUserRotina(user) && (
                            <span className="px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-[9px] font-black uppercase tracking-wider">
                              {user.role === 'admin' ? `Admin • Rotina P${user.assigned_posto || '1'}` : `Rotina • Posto ${user.assigned_posto || '1'}`}
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400 font-medium">
                          {user.professional_register ? `CREFITO: ${user.professional_register}` : (user.email || 'Sem e-mail')}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    {user.is_approved ? (
                        <span className="flex items-center gap-2 text-[10px] font-bold text-emerald-500 uppercase tracking-widest">
                            <i className="fas fa-check-circle"></i> Liberado
                        </span>
                    ) : (
                        <span className="flex items-center gap-2 text-[10px] font-bold text-rose-500 uppercase tracking-widest animate-pulse">
                            <i className="fas fa-clock"></i> Pendente
                        </span>
                    )}
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {user.role === 'admin' && (
                        <span className="px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider border bg-indigo-600 text-white border-indigo-700">
                          Admin
                        </span>
                      )}
                      {isUserRotina(user) ? (
                        <button
                          type="button"
                          onClick={() => openRotinaModal(user)}
                          title="Clique para alterar o Posto ou retirar da Rotina"
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider border bg-teal-600 text-white border-teal-700 hover:bg-teal-700 transition-colors"
                        >
                          <i className="fas fa-hospital-alt text-[9px]"></i>
                          Rotina • Posto {user.assigned_posto || '1'}
                        </button>
                      ) : user.role !== 'admin' ? (
                        <span className="px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider border bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700">
                          Usuário
                        </span>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-6 py-5 text-center">
                    <button 
                        onClick={() => setViewUser(user)}
                        className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-all flex items-center justify-center mx-auto shadow-sm"
                        title="Ver Dados Pessoais"
                    >
                        <i className="fas fa-id-badge"></i>
                    </button>
                  </td>
                  <td className="px-6 py-5 text-right">
                    <div className="flex flex-wrap justify-end gap-2">
                        {!user.is_approved && (
                            <>
                                <button 
                                    onClick={() => onApprove(user.id)}
                                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[9px] font-black uppercase tracking-widest transition-all shadow-md"
                                >
                                    <i className="fas fa-check mr-1"></i> Liberar
                                </button>
                                <button 
                                    onClick={() => {
                                        if(confirm(`Deseja recusar a solicitação de ${user.full_name}?`)) {
                                            onReject(user.id);
                                        }
                                    }}
                                    className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-[9px] font-black uppercase tracking-widest transition-all shadow-md"
                                >
                                    <i className="fas fa-times mr-1"></i> Recusar
                                </button>
                            </>
                        )}

                        {user.id !== currentUserId && (user.role !== 'user' || user.is_rotina) && (
                          <button
                              onClick={() => onUpdateRole(user.id, 'user', undefined, false)}
                              className="px-3.5 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all border shadow-sm bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50"
                          >
                              Tornar Usuário
                          </button>
                        )}

                        <button
                            onClick={() => openRotinaModal(user)}
                            className={`px-3.5 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all border shadow-sm ${
                              isUserRotina(user)
                                ? 'bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800 hover:bg-teal-100'
                                : 'bg-white dark:bg-slate-800 text-teal-600 border-teal-100 dark:border-teal-900 hover:bg-teal-50'
                            }`}
                        >
                            {isUserRotina(user) ? `Alterar Posto (${user.assigned_posto || '1'})` : 'Tornar Rotina'}
                        </button>

                        {isUserRotina(user) && (
                          <button
                              onClick={() => removeRotinaFromUser(user)}
                              className="px-3.5 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all border shadow-sm bg-white dark:bg-slate-800 text-rose-600 border-rose-200 dark:border-rose-900 hover:bg-rose-50"
                              title={user.role === 'admin' ? 'Retirar da Rotina mantendo Admin' : 'Retirar usuário da Rotina'}
                          >
                              Retirar da Rotina
                          </button>
                        )}

                        {user.role !== 'admin' && (
                          <button
                              onClick={() => onUpdateRole(user.id, 'admin', user.assigned_posto, Boolean(user.is_rotina))}
                              className="px-3.5 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all border shadow-sm bg-white dark:bg-slate-800 text-indigo-600 border-indigo-100 dark:border-indigo-900 hover:bg-indigo-50"
                          >
                              Tornar Admin
                          </button>
                        )}

                        {user.id === currentUserId && user.role === 'admin' ? (
                          <span className="px-3 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                            Sua Conta
                          </span>
                        ) : (
                          <button 
                              onClick={() => onDeleteUser(user.id)}
                              className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 transition-all flex items-center justify-center shadow-sm"
                              title="Excluir Usuário"
                          >
                              <i className="fas fa-trash-alt"></i>
                          </button>
                        )}
                    </div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={5} className="px-6 py-20 text-center text-slate-400 font-medium italic">
                    Nenhum membro encontrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default UserManagementView;

