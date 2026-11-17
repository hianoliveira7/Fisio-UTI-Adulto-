import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ClipboardPlus,
  History,
  ChartNoAxesCombined,
  FileBarChart,
  ShieldCheck,
  Settings2,
  Lock,
  LayoutGrid,
} from 'lucide-react';
import { toast } from 'sonner';
import { UserProfile } from '../../types';
import {
  CareIndicatorShift,
  CareUnitConfig,
  IndicatorRole,
} from '../../types/careIndicators';
import {
  fetchCareUnits,
  fetchIndicatorShifts,
  resolveUserIndicatorRole,
} from '../../services/careIndicatorsApi';
import { fetchProfiles } from '../../services/api';
import ShiftCollectionForm from './ShiftCollectionForm';
import MyRecordsView from './MyRecordsView';
import ValidationQueueView from './ValidationQueueView';
import IndicatorsDashboardView from './IndicatorsDashboardView';
import IndicatorsReportsView from './IndicatorsReportsView';
import IndicatorsAdminView from './IndicatorsAdminView';

type ModulePage =
  | 'menu'
  | 'form'
  | 'my_records'
  | 'dashboard'
  | 'reports'
  | 'validation'
  | 'admin';

interface Props {
  currentUser: UserProfile;
  onBack: () => void;
}

const CareIndicatorsModule: React.FC<Props> = ({ currentUser, onBack }) => {
  const [page, setPage] = useState<ModulePage>('menu');
  const [indicatorRole, setIndicatorRole] = useState<IndicatorRole>(
    currentUser.role === 'admin' ? 'ADMINISTRADOR' : 'FISIOTERAPEUTA'
  );
  const [units, setUnits] = useState<CareUnitConfig[]>([]);
  const [shifts, setShifts] = useState<CareIndicatorShift[]>([]);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [editingShift, setEditingShift] = useState<CareIndicatorShift | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadModuleData = useCallback(async () => {
    setIsLoading(true);
    try {
      const resolvedRole = await resolveUserIndicatorRole(currentUser);
      setIndicatorRole(resolvedRole);

      const isCoordOrAdmin = resolvedRole === 'COORDENADOR' || resolvedRole === 'ADMINISTRADOR';
      const [unitsRes, shiftsRes, profilesRes] = await Promise.all([
        fetchCareUnits(),
        fetchIndicatorShifts(isCoordOrAdmin ? undefined : currentUser.id),
        isCoordOrAdmin ? fetchProfiles().catch(() => []) : Promise.resolve([]),
      ]);
      setUnits(unitsRes);
      setShifts(shiftsRes);
      setProfiles(profilesRes);
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao carregar módulo de indicadores.');
    } finally {
      setIsLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    loadModuleData();
  }, [loadModuleData]);

  const canCoordinate = indicatorRole === 'COORDENADOR' || indicatorRole === 'ADMINISTRADOR';
  const canAdmin = indicatorRole === 'ADMINISTRADOR';

  const pendingValidationCount = useMemo(
    () =>
      shifts.filter(
        (s) => s.status === 'AGUARDANDO_VALIDACAO' || Boolean(s.correction_requested_reason)
      ).length,
    [shifts]
  );

  const myReturnedCount = useMemo(
    () =>
      shifts.filter(
        (s) => s.professional_id === currentUser.id && s.status === 'DEVOLVIDO_CORRECAO'
      ).length,
    [shifts, currentUser.id]
  );

  const openProtectedPage = (target: ModulePage) => {
    if ((target === 'dashboard' || target === 'reports' || target === 'validation') && !canCoordinate) {
      toast.error('Acesso restrito a Coordenadores e Administradores.');
      return;
    }
    if (target === 'admin' && !canAdmin) {
      toast.error('Acesso restrito a Administradores.');
      return;
    }
    if (target === 'form') {
      setEditingShift(null);
    }
    setPage(target);
  };

  const ROLE_BADGE_LABEL: Record<IndicatorRole, string> = {
    FISIOTERAPEUTA: 'Fisioterapeuta',
    COORDENADOR: 'Coordenador',
    ADMINISTRADOR: 'Administrador',
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-16">
      {/* Cabeçalho Institucional do Módulo */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <button
              type="button"
              onClick={page === 'menu' ? onBack : () => setPage('menu')}
              className="h-11 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-2 shrink-0 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              {page === 'menu' ? 'Portal' : 'Menu'}
            </button>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  Módulo Assistencial
                </span>
                <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-[11px] font-semibold border border-blue-200 dark:border-blue-800">
                  {ROLE_BADGE_LABEL[indicatorRole]}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
                INDICADORES ASSISTENCIAIS — FISIOTERAPIA UTI
              </h1>
            </div>
          </div>

          {/* Navegação rápida entre páginas do módulo */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPage('menu')}
              className={`h-10 px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
                page === 'menu'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              Início
            </button>

            <button
              type="button"
              onClick={() => openProtectedPage('form')}
              className={`h-10 px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
                page === 'form'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              <ClipboardPlus className="w-4 h-4" />
              Registrar
            </button>

            <button
              type="button"
              onClick={() => openProtectedPage('my_records')}
              className={`h-10 px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
                page === 'my_records'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              <History className="w-4 h-4" />
              Meus Registros
              {myReturnedCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] leading-none">
                  {myReturnedCount}
                </span>
              )}
            </button>

            {canCoordinate && (
              <>
                <button
                  type="button"
                  onClick={() => openProtectedPage('validation')}
                  className={`h-10 px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
                    page === 'validation'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  Validação
                  {pendingValidationCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] leading-none">
                      {pendingValidationCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => openProtectedPage('dashboard')}
                  className={`h-10 px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
                    page === 'dashboard'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                  }`}
                >
                  <ChartNoAxesCombined className="w-4 h-4" />
                  Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => openProtectedPage('reports')}
                  className={`h-10 px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
                    page === 'reports'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                  }`}
                >
                  <FileBarChart className="w-4 h-4" />
                  Relatórios
                </button>
              </>
            )}

            {canAdmin && (
              <button
                type="button"
                onClick={() => openProtectedPage('admin')}
                className={`h-10 px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
                  page === 'admin'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                <Settings2 className="w-4 h-4" />
                Gestão
              </button>
            )}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-16 text-center text-sm text-slate-500">
          Carregando módulo de Indicadores Assistenciais...
        </div>
      ) : (
        <>
          {/* MENU PRINCIPAL DO MÓDULO (4 Cards Principais + Áreas de Coordenação/Admin) */}
          {page === 'menu' && (
            <div className="space-y-6">
              {myReturnedCount > 0 && (
                <div className="rounded-2xl border border-rose-300 bg-rose-50 dark:bg-rose-950/30 dark:border-rose-800 p-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-rose-800 dark:text-rose-200">
                    Você possui <strong>{myReturnedCount}</strong> registro(s) devolvido(s) pela coordenação para correção.
                  </p>
                  <button
                    type="button"
                    onClick={() => openProtectedPage('my_records')}
                    className="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                  >
                    Corrigir Agora
                  </button>
                </div>
              )}

              {/* 4 Cards Principais */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* CARD 1 — REGISTRAR PLANTÃO */}
                <button
                  type="button"
                  onClick={() => openProtectedPage('form')}
                  className="text-left group rounded-2xl border-2 border-blue-200 dark:border-blue-900 bg-white dark:bg-slate-900 p-6 sm:p-7 hover:border-blue-600 hover:shadow-md transition-all flex items-start gap-5"
                >
                  <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                    <ClipboardPlus className="w-7 h-7" />
                  </div>
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                      Coleta Diária Digital
                    </span>
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      REGISTRAR PLANTÃO
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      Preencha os indicadores do seu turno de trabalho em 4 etapas guiadas com validação automática.
                    </p>
                  </div>
                </button>

                {/* CARD 2 — MEUS REGISTROS */}
                <button
                  type="button"
                  onClick={() => openProtectedPage('my_records')}
                  className="text-left group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-7 hover:border-blue-500 hover:shadow-md transition-all flex items-start gap-5"
                >
                  <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center shrink-0 border border-blue-200 dark:border-blue-800 group-hover:scale-105 transition-transform">
                    <History className="w-7 h-7" />
                  </div>
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Histórico Individual
                    </span>
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      MEUS REGISTROS
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      Consulte seus plantões por data, unidade, turno, horário de envio e situação da validação.
                    </p>
                  </div>
                </button>

                {/* CARD 3 — DASHBOARD DE INDICADORES */}
                <button
                  type="button"
                  onClick={() => openProtectedPage('dashboard')}
                  className={`text-left group rounded-2xl border p-6 sm:p-7 transition-all flex items-start gap-5 ${
                    canCoordinate
                      ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-500 hover:shadow-md'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/50 opacity-75'
                  }`}
                >
                  <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center shrink-0 border border-blue-200 dark:border-blue-800 group-hover:scale-105 transition-transform">
                    <ChartNoAxesCombined className="w-7 h-7" />
                  </div>
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Visão Gerencial
                      </span>
                      {!canCoordinate && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                          <Lock className="w-3 h-3" /> Coordenação
                        </span>
                      )}
                    </div>
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      DASHBOARD DE INDICADORES
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      Apresenta os indicadores consolidados da UTI, médias, taxas assistenciais e gráficos interativos.
                    </p>
                  </div>
                </button>

                {/* CARD 4 — RELATÓRIOS */}
                <button
                  type="button"
                  onClick={() => openProtectedPage('reports')}
                  className={`text-left group rounded-2xl border p-6 sm:p-7 transition-all flex items-start gap-5 ${
                    canCoordinate
                      ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-500 hover:shadow-md'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/50 opacity-75'
                  }`}
                >
                  <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center shrink-0 border border-blue-200 dark:border-blue-800 group-hover:scale-105 transition-transform">
                    <FileBarChart className="w-7 h-7" />
                  </div>
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Exportação PDF e Excel
                      </span>
                      {!canCoordinate && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                          <Lock className="w-3 h-3" /> Coordenação
                        </span>
                      )}
                    </div>
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      RELATÓRIOS
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      Gere relatórios diários, semanais e mensais estruturados e exporte para PDF e Excel (.xlsx).
                    </p>
                  </div>
                </button>
              </div>

              {/* Atalhos exclusivos para Coordenação e Administração */}
              {(canCoordinate || canAdmin) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {canCoordinate && (
                    <button
                      type="button"
                      onClick={() => openProtectedPage('validation')}
                      className="text-left rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20 p-5 hover:border-amber-400 transition-all flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                          <ShieldCheck className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-base font-bold text-slate-900 dark:text-white">
                            VALIDAÇÃO DOS INDICADORES
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-slate-400">
                            Aprovar ou devolver plantões enviados pela equipe com justificativa obrigatória.
                          </p>
                        </div>
                      </div>
                      <span className="px-3 py-1.5 rounded-xl bg-amber-100 text-amber-800 font-extrabold text-sm tabular-nums shrink-0">
                        {pendingValidationCount} pendente(s)
                      </span>
                    </button>
                  )}

                  {canAdmin && (
                    <button
                      type="button"
                      onClick={() => openProtectedPage('admin')}
                      className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-blue-400 transition-all flex items-center gap-4"
                    >
                      <div className="w-12 h-12 rounded-xl bg-slate-800 text-white flex items-center justify-center shrink-0">
                        <Settings2 className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                          Unidades, Permissões e Auditoria
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          Configurar leitos, turno de referência do censo, permissões e logs de auditoria.
                        </p>
                      </div>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {page === 'form' && (
            <ShiftCollectionForm
              currentUser={currentUser}
              indicatorRole={indicatorRole}
              units={units}
              initialShift={editingShift}
              onSaved={loadModuleData}
              onCancel={() => setPage('menu')}
              onOpenMyRecords={() => setPage('my_records')}
            />
          )}

          {page === 'my_records' && (
            <MyRecordsView
              currentUser={currentUser}
              indicatorRole={indicatorRole}
              shifts={shifts}
              onEditShift={(shift) => {
                setEditingShift(shift);
                setPage('form');
              }}
              onNewShift={() => openProtectedPage('form')}
              onRefresh={loadModuleData}
            />
          )}

          {page === 'validation' && canCoordinate && (
            <ValidationQueueView
              currentUser={currentUser}
              indicatorRole={indicatorRole}
              shifts={shifts}
              units={units}
              onRefresh={loadModuleData}
            />
          )}

          {page === 'dashboard' && canCoordinate && (
            <IndicatorsDashboardView shifts={shifts} units={units} profiles={profiles} />
          )}

          {page === 'reports' && canCoordinate && (
            <IndicatorsReportsView currentUser={currentUser} shifts={shifts} units={units} />
          )}

          {page === 'admin' && canAdmin && (
            <IndicatorsAdminView
              currentUser={currentUser}
              indicatorRole={indicatorRole}
              units={units}
              onUnitsChanged={loadModuleData}
            />
          )}
        </>
      )}
    </div>
  );
};

export default CareIndicatorsModule;
