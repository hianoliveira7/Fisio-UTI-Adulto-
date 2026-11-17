import React, { useEffect, useState } from 'react';
import {
  Building2,
  Users,
  FileClock,
  Database,
  Plus,
  Save,
  Copy,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { toast } from 'sonner';
import { UserProfile } from '../../types';
import {
  CareIndicatorAuditLog,
  CareUnitConfig,
  IndicatorPermissionEntry,
  IndicatorRole,
} from '../../types/careIndicators';
import {
  fetchIndicatorAuditLogs,
  fetchIndicatorPermissions,
  formatBrDateTime,
  isUsingNativeSupabaseTables,
  resetStorageDetection,
  saveCareUnit,
  saveIndicatorPermission,
} from '../../services/careIndicatorsApi';
import { fetchProfiles } from '../../services/api';
import sqlMigrationText from '../../supabase_care_indicators.sql?raw';

interface Props {
  currentUser: UserProfile;
  indicatorRole: IndicatorRole;
  units: CareUnitConfig[];
  onUnitsChanged: () => Promise<void> | void;
}

const IndicatorsAdminView: React.FC<Props> = ({
  currentUser,
  indicatorRole,
  units,
  onUnitsChanged,
}) => {
  const [tab, setTab] = useState<'units' | 'permissions' | 'audit' | 'database'>('units');
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [permissions, setPermissions] = useState<IndicatorPermissionEntry[]>([]);
  const [auditLogs, setAuditLogs] = useState<CareIndicatorAuditLog[]>([]);
  const [isNativeDb, setIsNativeDb] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Unit form state
  const [newUnitName, setNewUnitName] = useState('');
  const [newUnitBeds, setNewUnitBeds] = useState(20);
  const [newUnitRefShift, setNewUnitRefShift] = useState<'Manhã' | 'Noite'>('Manhã');
  const [newUnitRefHour, setNewUnitRefHour] = useState('08:00');
  const [newUnitMode, setNewUnitMode] = useState<'daily_mean' | 'reference_shift'>('daily_mean');
  const [editingUnits, setEditingUnits] = useState<Record<string, CareUnitConfig>>({});

  useEffect(() => {
    const map: Record<string, CareUnitConfig> = {};
    units.forEach((u) => {
      map[u.id] = { ...u };
    });
    setEditingUnits(map);
  }, [units]);

  const loadAdminData = async () => {
    setIsLoading(true);
    try {
      const [profs, perms, logs, native] = await Promise.all([
        fetchProfiles(),
        fetchIndicatorPermissions(),
        fetchIndicatorAuditLogs(),
        isUsingNativeSupabaseTables(),
      ]);
      setProfiles(profs);
      setPermissions(perms);
      setAuditLogs(logs);
      setIsNativeDb(native);
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao carregar dados administrativos.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const actor = { id: currentUser.id, name: currentUser.full_name, role: indicatorRole };

  const handleCreateUnit = async () => {
    if (!newUnitName.trim()) {
      toast.error('Informe o nome da unidade.');
      return;
    }
    try {
      await saveCareUnit(
        {
          name: newUnitName.trim(),
          bed_count: Math.max(0, Number(newUnitBeds) || 0),
          census_reference_shift: newUnitRefShift,
          census_reference_hour: newUnitRefHour || '08:00',
          census_consolidation_mode: newUnitMode,
          is_active: true,
        },
        actor
      );
      setNewUnitName('');
      toast.success('Unidade adicionada com sucesso.');
      await onUnitsChanged();
      await loadAdminData();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar unidade.');
    }
  };

  const handleSaveUnit = async (u: CareUnitConfig) => {
    try {
      await saveCareUnit(u, actor);
      toast.success(`Unidade "${u.name}" atualizada.`);
      await onUnitsChanged();
      await loadAdminData();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao atualizar unidade.');
    }
  };

  const handleChangeUserRole = async (userId: string, role: IndicatorRole) => {
    try {
      await saveIndicatorPermission(userId, role, actor);
      toast.success('Permissão atualizada.');
      await loadAdminData();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar permissão.');
    }
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(sqlMigrationText);
      toast.success('Script SQL copiado para a área de transferência.');
    } catch {
      toast.error('Não foi possível copiar automaticamente.');
    }
  };

  const handleRecheckDb = async () => {
    resetStorageDetection();
    const native = await isUsingNativeSupabaseTables();
    setIsNativeDb(native);
    if (native) {
      toast.success('Tabelas nativas do Supabase detectadas e ativas!');
      await onUnitsChanged();
    } else {
      toast.info('Tabelas nativas ainda não encontradas no Supabase; utilizando persistência via servidor API.');
    }
  };

  const getUserRole = (u: UserProfile): IndicatorRole => {
    const custom = permissions.find((p) => p.user_id === u.id);
    if (custom) return custom.indicator_role;
    return u.role === 'admin' ? 'ADMINISTRADOR' : 'FISIOTERAPEUTA';
  };

  return (
    <div className="space-y-6">
      {/* Navegação Interna de Administração */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Administração e Auditoria do Módulo
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Configure unidades e leitos, gerencie permissões da equipe e consulte o histórico de auditoria.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'units', label: 'Unidades e Leitos', icon: Building2 },
            { id: 'permissions', label: 'Permissões', icon: Users },
            { id: 'audit', label: 'Auditoria', icon: FileClock },
            { id: 'database', label: 'Banco Supabase', icon: Database },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as any)}
                className={`h-10 px-4 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: Unidades e Leitos */}
      {tab === 'units' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              Cadastrar Nova Unidade & Parâmetros de Ocupação
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
              <div className="lg:col-span-2">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                  Nome da Unidade
                </label>
                <input
                  type="text"
                  value={newUnitName}
                  onChange={(e) => setNewUnitName(e.target.value)}
                  placeholder="Ex: UTI Adulto — Posto 1 a 6"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                  Leitos Operacionais
                </label>
                <input
                  type="number"
                  min={0}
                  value={newUnitBeds}
                  onChange={(e) => setNewUnitBeds(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                  Turno de Referência
                </label>
                <select
                  value={newUnitRefShift}
                  onChange={(e) => setNewUnitRefShift(e.target.value as any)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  <option value="Manhã">Manhã</option>
                  <option value="Noite">Noite</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                  Horário Ref. Censo
                </label>
                <input
                  type="time"
                  value={newUnitRefHour}
                  onChange={(e) => setNewUnitRefHour(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                  Consolidação Diária
                </label>
                <select
                  value={newUnitMode}
                  onChange={(e) => setNewUnitMode(e.target.value as any)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  <option value="daily_mean">Média Manhã/Noite</option>
                  <option value="reference_shift">Turno de Referência</option>
                </select>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCreateUnit}
              className="h-11 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Adicionar Unidade
            </button>
          </div>

          <div className="space-y-3">
            {units.map((u) => {
              const draft = editingUnits[u.id] || u;
              return (
                <div
                  key={u.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 items-end"
                >
                  <div className="lg:col-span-3">
                    <label className="text-xs font-semibold text-slate-500 block mb-1">Unidade</label>
                    <input
                      type="text"
                      value={draft.name}
                      onChange={(e) =>
                        setEditingUnits((prev) => ({
                          ...prev,
                          [u.id]: { ...draft, name: e.target.value },
                        }))
                      }
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-semibold"
                    />
                  </div>
                  <div className="lg:col-span-2">
                    <label className="text-xs font-semibold text-slate-500 block mb-1">
                      Leitos Operacionais
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={draft.bed_count}
                      onChange={(e) =>
                        setEditingUnits((prev) => ({
                          ...prev,
                          [u.id]: { ...draft, bed_count: Math.max(0, Number(e.target.value) || 0) },
                        }))
                      }
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-bold tabular-nums"
                    />
                  </div>
                  <div className="lg:col-span-2">
                    <label className="text-xs font-semibold text-slate-500 block mb-1">Turno Ref.</label>
                    <select
                      value={draft.census_reference_shift}
                      onChange={(e) =>
                        setEditingUnits((prev) => ({
                          ...prev,
                          [u.id]: { ...draft, census_reference_shift: e.target.value as any },
                        }))
                      }
                      className="w-full h-11 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    >
                      <option value="Manhã">Manhã</option>
                      <option value="Noite">Noite</option>
                    </select>
                  </div>
                  <div className="lg:col-span-1">
                    <label className="text-xs font-semibold text-slate-500 block mb-1">Horário</label>
                    <input
                      type="time"
                      value={draft.census_reference_hour || '08:00'}
                      onChange={(e) =>
                        setEditingUnits((prev) => ({
                          ...prev,
                          [u.id]: { ...draft, census_reference_hour: e.target.value },
                        }))
                      }
                      className="w-full h-11 px-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold tabular-nums"
                    />
                  </div>
                  <div className="lg:col-span-2">
                    <label className="text-xs font-semibold text-slate-500 block mb-1">Consolidação</label>
                    <select
                      value={draft.census_consolidation_mode || 'daily_mean'}
                      onChange={(e) =>
                        setEditingUnits((prev) => ({
                          ...prev,
                          [u.id]: { ...draft, census_consolidation_mode: e.target.value as any },
                        }))
                      }
                      className="w-full h-11 px-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold"
                    >
                      <option value="daily_mean">Média Manhã/Noite</option>
                      <option value="reference_shift">Turno de Referência</option>
                    </select>
                  </div>
                  <div className="lg:col-span-1">
                    <label className="text-xs font-semibold text-slate-500 block mb-1">Status</label>
                    <select
                      value={draft.is_active ? 'active' : 'inactive'}
                      onChange={(e) =>
                        setEditingUnits((prev) => ({
                          ...prev,
                          [u.id]: { ...draft, is_active: e.target.value === 'active' },
                        }))
                      }
                      className="w-full h-11 px-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold"
                    >
                      <option value="active">Ativa</option>
                      <option value="inactive">Inativa</option>
                    </select>
                  </div>
                  <div className="lg:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleSaveUnit(draft)}
                      className="w-full h-11 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                      title="Salvar configurações da unidade"
                    >
                      <Save className="w-4 h-4" />
                      Salvar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: Permissões da Equipe */}
      {tab === 'permissions' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Perfis de Acesso ao Módulo de Indicadores
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Fisioterapeuta (coleta e próprios registros), Coordenador (dashboard, validação e relatórios) ou Administrador (acesso completo).
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-bold uppercase text-slate-500 bg-slate-50/50 dark:bg-slate-900">
                  <th className="px-5 py-3">Profissional</th>
                  <th className="px-5 py-3">Registro / Email</th>
                  <th className="px-5 py-3">Conta Portal</th>
                  <th className="px-5 py-3">Perfil no Módulo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {profiles.map((u) => {
                  const role = getUserRole(u);
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-3 font-semibold text-slate-900 dark:text-white">
                        {u.full_name}
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-500">
                        {u.professional_register ? `CREFITO: ${u.professional_register}` : u.email}
                      </td>
                      <td className="px-5 py-3 text-xs uppercase font-bold text-slate-500">
                        {u.role}
                      </td>
                      <td className="px-5 py-3">
                        <select
                          value={role}
                          onChange={(e) => handleChangeUserRole(u.id, e.target.value as IndicatorRole)}
                          className="h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-bold text-slate-800 dark:text-slate-100"
                        >
                          <option value="FISIOTERAPEUTA">FISIOTERAPEUTA</option>
                          <option value="COORDENADOR">COORDENADOR</option>
                          <option value="ADMINISTRADOR">ADMINISTRADOR</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Histórico Completo de Auditoria */}
      {tab === 'audit' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Histórico de Auditoria ({auditLogs.length})
              </h3>
              <p className="text-xs text-slate-500">
                Rastreabilidade completa de envios, aprovações, devoluções e alterações administrativas.
              </p>
            </div>
            <button
              type="button"
              onClick={loadAdminData}
              disabled={isLoading}
              className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              Atualizar
            </button>
          </div>
          {auditLogs.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              Nenhum evento de auditoria registrado até o momento.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[540px] overflow-y-auto">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-4 text-xs space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold">
                        {log.action.replace(/_/g, ' ')}
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-100">
                        {log.actor_name}
                      </span>
                      <span className="text-slate-400">({log.actor_role})</span>
                    </div>
                    <span className="text-slate-500 tabular-nums">{formatBrDateTime(log.created_at)}</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">{log.details}</p>
                  {log.justification && (
                    <p className="text-rose-600 dark:text-rose-400 font-semibold">
                      Justificativa: {log.justification}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Banco de Dados Supabase */}
      {tab === 'database' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              {isNativeDb ? (
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-6 h-6 text-amber-500 shrink-0" />
              )}
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {isNativeDb
                    ? 'Tabelas Nativas do Supabase Ativas'
                    : 'Modo Persistência API Server-Side (Tabelas Supabase Pendentes)'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {isNativeDb
                    ? 'Os registros estão sendo gravados diretamente nas tabelas PostgreSQL do Supabase.'
                    : 'Os dados estão sendo salvos de forma persistente no servidor Express (/api/care-indicators). Execute o script SQL abaixo no SQL Editor do Supabase para ativar as tabelas nativas com RLS.'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopySql}
                className="h-10 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                Copiar SQL
              </button>
              <button
                type="button"
                onClick={handleRecheckDb}
                className="h-10 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reverificar
              </button>
            </div>
          </div>

          <pre className="p-4 rounded-xl bg-slate-950 text-slate-200 text-xs overflow-x-auto max-h-80 leading-relaxed font-mono">
            {sqlMigrationText}
          </pre>
        </div>
      )}
    </div>
  );
};

export default IndicatorsAdminView;
