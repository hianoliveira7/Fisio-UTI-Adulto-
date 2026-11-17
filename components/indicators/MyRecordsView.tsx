import React, { useMemo, useState } from 'react';
import {
  Eye,
  Edit3,
  MessageSquareWarning,
  ClipboardPlus,
  Search,
  Calendar,
  Building2,
  Clock,
} from 'lucide-react';
import { toast } from 'sonner';
import { UserProfile } from '../../types';
import {
  CareIndicatorAuditLog,
  CareIndicatorShift,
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
  onEditShift: (shift: CareIndicatorShift) => void;
  onNewShift: () => void;
  onRefresh: () => Promise<void> | void;
}

const MyRecordsView: React.FC<Props> = ({
  currentUser,
  indicatorRole,
  shifts,
  onEditShift,
  onNewShift,
  onRefresh,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | CareIndicatorShift['status']>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedShift, setSelectedShift] = useState<CareIndicatorShift | null>(null);
  const [selectedAuditLogs, setSelectedAuditLogs] = useState<CareIndicatorAuditLog[]>([]);
  const [correctionModalShift, setCorrectionModalShift] = useState<CareIndicatorShift | null>(null);
  const [correctionReason, setCorrectionReason] = useState('');
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);

  const myShifts = useMemo(() => {
    return shifts
      .filter((s) => s.professional_id === currentUser.id)
      .filter((s) => (statusFilter === 'ALL' ? true : s.status === statusFilter))
      .filter((s) => {
        if (!searchTerm.trim()) return true;
        const q = searchTerm.toLowerCase();
        return (
          s.unit_name.toLowerCase().includes(q) ||
          formatBrDate(s.shift_date).includes(q) ||
          s.shift_type.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.shift_date.localeCompare(a.shift_date) || b.updated_at.localeCompare(a.updated_at));
  }, [shifts, currentUser.id, statusFilter, searchTerm]);

  const handleOpenDetails = async (shift: CareIndicatorShift) => {
    setSelectedShift(shift);
    try {
      const logs = await fetchIndicatorAuditLogs(shift.id);
      setSelectedAuditLogs(logs);
    } catch {
      setSelectedAuditLogs([]);
    }
  };

  const handleSubmitCorrectionRequest = async () => {
    if (!correctionModalShift) return;
    if (correctionReason.trim().length < 5) {
      toast.error('Informe uma justificativa clara (mínimo 5 caracteres) para solicitar a correção.');
      return;
    }
    setIsSubmittingRequest(true);
    try {
      await saveIndicatorShift({
        shift: {
          ...correctionModalShift,
          correction_requested_at: new Date().toISOString(),
          correction_requested_reason: correctionReason.trim(),
        },
        audit: {
          action: 'SOLICITACAO_CORRECAO',
          actor_id: currentUser.id,
          actor_name: currentUser.full_name,
          actor_role: indicatorRole,
          details: `Solicitação de correção registrada para ${formatBrDate(correctionModalShift.shift_date)} (${correctionModalShift.shift_type}).`,
          justification: correctionReason.trim(),
        },
      });
      toast.success('Solicitação de correção registrada no histórico de auditoria e encaminhada à coordenação.');
      setCorrectionModalShift(null);
      setCorrectionReason('');
      await onRefresh();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao registrar solicitação.');
    } finally {
      setIsSubmittingRequest(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho e Filtros */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Meus Registros</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Consulte seus plantões salvos, enviados e validados pela coordenação.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por data, turno ou unidade..."
              className="h-11 pl-9 pr-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 outline-none focus:border-blue-600 w-60"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:border-blue-600"
          >
            <option value="ALL">Todas as situações</option>
            <option value="RASCUNHO">Rascunho</option>
            <option value="AGUARDANDO_VALIDACAO">Aguardando Validação</option>
            <option value="APROVADO">Aprovado</option>
            <option value="DEVOLVIDO_CORRECAO">Devolvido p/ Correção</option>
          </select>

          <button
            type="button"
            onClick={onNewShift}
            className="h-11 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-2 transition-colors"
          >
            <ClipboardPlus className="w-4 h-4" />
            Novo Plantão
          </button>
        </div>
      </div>

      {/* Lista de Registros */}
      {myShifts.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            Nenhum registro encontrado para os filtros atuais.
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-5">
            Inicie a coleta diária clicando em Registrar Plantão.
          </p>
          <button
            type="button"
            onClick={onNewShift}
            className="h-11 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-2"
          >
            <ClipboardPlus className="w-4 h-4" />
            Registrar Plantão
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {myShifts.map((shift) => {
            const canEditDirectly = ['RASCUNHO', 'DEVOLVIDO_CORRECAO'].includes(shift.status);
            return (
              <div
                key={shift.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs hover:border-blue-300 transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                      <Calendar className="w-4 h-4 text-blue-600" />
                      {formatBrDate(shift.shift_date)}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-xs font-semibold">
                      Turno {shift.shift_type}
                    </span>
                    <ShiftStatusBadge status={shift.status} />
                    {shift.correction_requested_reason && shift.status !== 'DEVOLVIDO_CORRECAO' && (
                      <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-semibold">
                        Correção solicitada
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5" />
                      {shift.unit_name}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      Envio: {shift.submitted_at ? formatBrDateTime(shift.submitted_at) : 'Não enviado (rascunho)'}
                    </span>
                    <span className="tabular-nums">
                      Internados: <strong>{shift.patients_hospitalized ?? '—'}</strong> • VM:{' '}
                      <strong>{shift.patients_on_mv ?? '—'}</strong> • Condutas:{' '}
                      <strong>{shift.respiratory_conducts ?? '—'}</strong>
                    </span>
                  </div>

                  {shift.status === 'DEVOLVIDO_CORRECAO' && shift.return_justification && (
                    <p className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/30 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800 mt-1">
                      <strong>Motivo da devolução:</strong> {shift.return_justification}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleOpenDetails(shift)}
                    className="h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-1.5"
                  >
                    <Eye className="w-4 h-4" />
                    Visualizar
                  </button>

                  {canEditDirectly ? (
                    <button
                      type="button"
                      onClick={() => onEditShift(shift)}
                      className="h-10 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      <Edit3 className="w-4 h-4" />
                      {shift.status === 'DEVOLVIDO_CORRECAO' ? 'Corrigir e Reenviar' : 'Continuar Rascunho'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setCorrectionModalShift(shift);
                        setCorrectionReason('');
                      }}
                      className="h-10 px-3.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold flex items-center gap-1.5"
                    >
                      <MessageSquareWarning className="w-4 h-4" />
                      Solicitar Correção
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Visualização */}
      <ShiftDetailModal
        shift={selectedShift}
        auditLogs={selectedAuditLogs}
        onClose={() => setSelectedShift(null)}
        footerActions={
          selectedShift && ['RASCUNHO', 'DEVOLVIDO_CORRECAO'].includes(selectedShift.status) ? (
            <button
              type="button"
              onClick={() => {
                const target = selectedShift;
                setSelectedShift(null);
                onEditShift(target);
              }}
              className="h-11 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold"
            >
              {selectedShift.status === 'DEVOLVIDO_CORRECAO' ? 'Corrigir Registro' : 'Editar Rascunho'}
            </button>
          ) : undefined
        }
      />

      {/* Modal de Solicitação Auditável de Correção */}
      {correctionModalShift && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full p-6 space-y-4">
            <h4 className="text-lg font-bold text-slate-900 dark:text-white">
              Solicitar Correção de Registro
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Registros já enviados ou aprovados não podem ser alterados silenciosamente. Descreva o ajuste necessário para que a coordenação devolva o plantão para edição controlada.
            </p>
            <textarea
              rows={4}
              value={correctionReason}
              onChange={(e) => setCorrectionReason(e.target.value)}
              placeholder="Descreva qual indicador precisa ser corrigido e o motivo..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-600"
            />
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                disabled={isSubmittingRequest}
                onClick={() => setCorrectionModalShift(null)}
                className="h-11 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isSubmittingRequest}
                onClick={handleSubmitCorrectionRequest}
                className="h-11 px-5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold disabled:opacity-60"
              >
                {isSubmittingRequest ? 'Enviando...' : 'Registrar Solicitação'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyRecordsView;
