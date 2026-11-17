import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  RotateCcw,
  Eye,
  ShieldCheck,
  Search,
  Calendar,
  Building2,
  User,
  Clock,
  MessageSquareWarning,
} from 'lucide-react';
import { toast } from 'sonner';
import { UserProfile } from '../../types';
import {
  CareIndicatorAuditLog,
  CareIndicatorShift,
  CareUnitConfig,
  IndicatorRole,
} from '../../types/careIndicators';
import {
  fetchIndicatorAuditLogs,
  formatBrDate,
  formatBrDateTime,
  saveIndicatorShift,
} from '../../services/careIndicatorsApi';
import ShiftDetailModal, { ShiftStatusBadge } from './ShiftDetailModal';

interface Props {
  currentUser: UserProfile;
  indicatorRole: IndicatorRole;
  shifts: CareIndicatorShift[];
  units: CareUnitConfig[];
  onRefresh: () => Promise<void> | void;
}

const ValidationQueueView: React.FC<Props> = ({
  currentUser,
  indicatorRole,
  shifts,
  units,
  onRefresh,
}) => {
  const [statusFilter, setStatusFilter] = useState<'PENDENTES' | 'ALL' | CareIndicatorShift['status']>('PENDENTES');
  const [unitFilter, setUnitFilter] = useState<string>('ALL');
  const [shiftTypeFilter, setShiftTypeFilter] = useState<'ALL' | 'Manhã' | 'Noite'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const [selectedShift, setSelectedShift] = useState<CareIndicatorShift | null>(null);
  const [selectedLogs, setSelectedLogs] = useState<CareIndicatorAuditLog[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const [returnTarget, setReturnTarget] = useState<CareIndicatorShift | null>(null);
  const [returnJustification, setReturnJustification] = useState('');

  const submittedTeamShifts = useMemo(() => {
    return shifts
      .filter((s) => s.status !== 'RASCUNHO')
      .filter((s) => {
        if (statusFilter === 'PENDENTES') {
          return s.status === 'AGUARDANDO_VALIDACAO' || Boolean(s.correction_requested_reason);
        }
        if (statusFilter !== 'ALL') return s.status === statusFilter;
        return true;
      })
      .filter((s) => (unitFilter === 'ALL' ? true : s.unit_id === unitFilter))
      .filter((s) => (shiftTypeFilter === 'ALL' ? true : s.shift_type === shiftTypeFilter))
      .filter((s) => {
        if (!searchTerm.trim()) return true;
        const q = searchTerm.toLowerCase();
        return (
          s.professional_name.toLowerCase().includes(q) ||
          s.unit_name.toLowerCase().includes(q) ||
          formatBrDate(s.shift_date).includes(q)
        );
      })
      .sort((a, b) => {
        // Prioridade para aguardando validação e solicitações de correção
        const prioA = a.status === 'AGUARDANDO_VALIDACAO' ? 0 : a.correction_requested_reason ? 1 : 2;
        const prioB = b.status === 'AGUARDANDO_VALIDACAO' ? 0 : b.correction_requested_reason ? 1 : 2;
        if (prioA !== prioB) return prioA - prioB;
        return b.shift_date.localeCompare(a.shift_date);
      });
  }, [shifts, statusFilter, unitFilter, shiftTypeFilter, searchTerm]);

  const pendingCount = useMemo(
    () => shifts.filter((s) => s.status === 'AGUARDANDO_VALIDACAO').length,
    [shifts]
  );

  const openShiftReview = async (shift: CareIndicatorShift) => {
    setSelectedShift(shift);
    try {
      const logs = await fetchIndicatorAuditLogs(shift.id);
      setSelectedLogs(logs);
    } catch {
      setSelectedLogs([]);
    }
  };

  const handleApprove = async (shift: CareIndicatorShift) => {
    setIsProcessing(true);
    try {
      const now = new Date().toISOString();
      await saveIndicatorShift({
        shift: {
          ...shift,
          status: 'APROVADO',
          validated_at: now,
          validated_by_id: currentUser.id,
          validated_by_name: currentUser.full_name,
          return_justification: null,
          correction_requested_reason: null,
          correction_requested_at: null,
        },
        audit: {
          action: 'APROVADO',
          actor_id: currentUser.id,
          actor_name: currentUser.full_name,
          actor_role: indicatorRole,
          details: `Registro aprovado pela coordenação (${formatBrDate(shift.shift_date)} • ${shift.shift_type} — ${shift.professional_name}).`,
        },
      });
      toast.success('Registro aprovado com sucesso! Edição comum bloqueada.');
      setSelectedShift(null);
      await onRefresh();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao aprovar registro.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmReturn = async () => {
    if (!returnTarget) return;
    if (returnJustification.trim().length < 5) {
      toast.error('A justificativa é obrigatória ao devolver um registro para correção.');
      return;
    }
    setIsProcessing(true);
    try {
      const now = new Date().toISOString();
      await saveIndicatorShift({
        shift: {
          ...returnTarget,
          status: 'DEVOLVIDO_CORRECAO',
          validated_at: now,
          validated_by_id: currentUser.id,
          validated_by_name: currentUser.full_name,
          return_justification: returnJustification.trim(),
          correction_requested_reason: null,
          correction_requested_at: null,
        },
        audit: {
          action: 'DEVOLVIDO_PARA_CORRECAO',
          actor_id: currentUser.id,
          actor_name: currentUser.full_name,
          actor_role: indicatorRole,
          details: `Registro devolvido para correção (${formatBrDate(returnTarget.shift_date)} • ${returnTarget.shift_type} — ${returnTarget.professional_name}).`,
          justification: returnJustification.trim(),
        },
      });
      toast.success('Registro devolvido para correção com justificativa registrada.');
      setReturnTarget(null);
      setReturnJustification('');
      setSelectedShift(null);
      await onRefresh();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao devolver registro.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho e Filtros */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center border border-blue-200 dark:border-blue-800">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                VALIDAÇÃO DOS INDICADORES
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Audite os plantões enviados pela equipe, aprove registros consistentes ou devolva com justificativa.
              </p>
            </div>
          </div>

          <div className="px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs font-bold text-amber-800 dark:text-amber-300 tabular-nums">
            {pendingCount} plantão(ões) aguardando validação
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Profissional, unidade ou data..."
              className="w-full h-11 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 outline-none focus:border-blue-600"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:border-blue-600"
          >
            <option value="PENDENTES">Pendentes & Solicitações de Correção</option>
            <option value="ALL">Todos os enviados</option>
            <option value="AGUARDANDO_VALIDACAO">Aguardando Validação</option>
            <option value="APROVADO">Aprovados</option>
            <option value="DEVOLVIDO_CORRECAO">Devolvidos para Correção</option>
          </select>

          <select
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
            className="h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:border-blue-600"
          >
            <option value="ALL">Todas as Unidades</option>
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>

          <select
            value={shiftTypeFilter}
            onChange={(e) => setShiftTypeFilter(e.target.value as any)}
            className="h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:border-blue-600"
          >
            <option value="ALL">Todos os Turnos</option>
            <option value="Manhã">Manhã</option>
            <option value="Noite">Noite</option>
          </select>
        </div>
      </div>

      {/* Lista de Plantões para Validação */}
      {submittedTeamShifts.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            Nenhum plantão encontrado nesta fila.
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Altere os filtros acima para visualizar registros já validados ou devolvidos.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {submittedTeamShifts.map((shift) => (
            <div
              key={shift.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs hover:border-blue-300 transition-colors"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                    <User className="w-4 h-4 text-blue-600" />
                    {shift.professional_name}
                  </span>
                  <ShiftStatusBadge status={shift.status} />
                  {shift.correction_requested_reason && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-amber-100 text-amber-800 border border-amber-300 text-xs font-semibold">
                      <MessageSquareWarning className="w-3.5 h-3.5" />
                      Solicitou Correção
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                    {formatBrDate(shift.shift_date)} • Turno <strong>{shift.shift_type}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5" />
                    {shift.unit_name}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    Enviado: {formatBrDateTime(shift.submitted_at)}
                  </span>
                </div>

                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300 tabular-nums pt-0.5">
                  <span>Internados: <strong>{shift.patients_hospitalized ?? 0}</strong></span>
                  <span>VM: <strong>{shift.patients_on_mv ?? 0}</strong></span>
                  <span>Condutas Resp.: <strong>{shift.respiratory_conducts ?? 0}</strong></span>
                  <span>TRE: <strong>{shift.patients_sbt_performed ?? 0}</strong></span>
                  <span>Mobilizados: <strong>{shift.mobilized_out_of_bed ?? 0}</strong></span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openShiftReview(shift)}
                  className="h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5"
                >
                  <Eye className="w-4 h-4" />
                  Abrir e Conferir
                </button>

                {shift.status !== 'APROVADO' && (
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => handleApprove(shift)}
                    className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    APROVAR REGISTRO
                  </button>
                )}

                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => {
                    setReturnTarget(shift);
                    setReturnJustification('');
                  }}
                  className="h-10 px-4 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <RotateCcw className="w-4 h-4" />
                  DEVOLVER PARA CORREÇÃO
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal de Conferência Completa */}
      <ShiftDetailModal
        shift={selectedShift}
        auditLogs={selectedLogs}
        onClose={() => setSelectedShift(null)}
        footerActions={
          selectedShift ? (
            <>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => {
                  setReturnTarget(selectedShift);
                  setReturnJustification('');
                }}
                className="h-11 px-4 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 text-sm font-bold flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                DEVOLVER PARA CORREÇÃO
              </button>
              {selectedShift.status !== 'APROVADO' && (
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => handleApprove(selectedShift)}
                  className="h-11 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  APROVAR REGISTRO
                </button>
              )}
            </>
          ) : undefined
        }
      />

      {/* Modal Obrigatório de Justificativa para Devolução */}
      {returnTarget && (
        <div className="fixed inset-0 z-[140] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full p-6 space-y-4">
            <h4 className="text-lg font-bold text-slate-900 dark:text-white">
              Devolver Registro para Correção
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Plantão de <strong>{returnTarget.professional_name}</strong> em{' '}
              <strong>{formatBrDate(returnTarget.shift_date)}</strong> ({returnTarget.shift_type}).
              Informe obrigatoriamente a justificativa para que o profissional possa ajustar os dados.
            </p>
            <textarea
              rows={4}
              value={returnJustification}
              onChange={(e) => setReturnJustification(e.target.value)}
              placeholder="Justificativa obrigatória da coordenação..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm text-slate-900 dark:text-white outline-none focus:border-rose-500"
            />
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setReturnTarget(null)}
                className="h-11 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isProcessing || returnJustification.trim().length < 5}
                onClick={handleConfirmReturn}
                className="h-11 px-5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold disabled:opacity-50"
              >
                {isProcessing ? 'Devolvendo...' : 'Confirmar Devolução'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ValidationQueueView;
