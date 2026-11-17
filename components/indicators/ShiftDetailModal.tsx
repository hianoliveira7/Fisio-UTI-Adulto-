import React from 'react';
import {
  X,
  Calendar,
  Building2,
  User,
  Clock,
  CheckCircle2,
  AlertTriangle,
  History,
  FileEdit,
} from 'lucide-react';
import {
  CareIndicatorAuditLog,
  CareIndicatorShift,
  INDICATOR_FIELDS,
} from '../../types/careIndicators';
import { formatBrDate, formatBrDateTime } from '../../services/careIndicatorsApi';

interface Props {
  shift: CareIndicatorShift | null;
  auditLogs?: CareIndicatorAuditLog[];
  onClose: () => void;
  footerActions?: React.ReactNode;
}

export const ShiftStatusBadge: React.FC<{ status: CareIndicatorShift['status'] }> = ({ status }) => {
  switch (status) {
    case 'APROVADO':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Aprovado
        </span>
      );
    case 'AGUARDANDO_VALIDACAO':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800">
          <Clock className="w-3.5 h-3.5" />
          Aguardando Validação
        </span>
      );
    case 'DEVOLVIDO_CORRECAO':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800">
          <AlertTriangle className="w-3.5 h-3.5" />
          Devolvido p/ Correção
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
          <FileEdit className="w-3.5 h-3.5" />
          Rascunho
        </span>
      );
  }
};

const ShiftDetailModal: React.FC<Props> = ({ shift, auditLogs = [], onClose, footerActions }) => {
  if (!shift) return null;

  const categories: { id: string; title: string; groups: string[] }[] = [
    { id: 'censo', title: 'Censo Assistencial', groups: ['CENSO'] },
    { id: 'desmame', title: 'Ventilação Mecânica — Acompanhamento do Desmame', groups: ['DESMAME'] },
    { id: 'eventos', title: 'Ventilação Mecânica — Eventos Ventilatórios', groups: ['EVENTOS_VM'] },
    { id: 'mob', title: 'Mobilização e Funcionalidade', groups: ['MOBILIZACAO'] },
  ];

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4 bg-slate-50/70 dark:bg-slate-900">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Detalhamento do Plantão
              </h3>
              <ShiftStatusBadge status={shift.status} />
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-blue-600" />
                <strong className="text-slate-800 dark:text-slate-200">{shift.professional_name}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-blue-600" />
                {shift.unit_name}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-blue-600" />
                {formatBrDate(shift.shift_date)} • Turno {shift.shift_type}
              </span>
              {shift.submitted_at && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-blue-600" />
                  Enviado em {formatBrDateTime(shift.submitted_at)}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {shift.return_justification && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/30 dark:border-rose-800 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 mb-1">
                Justificativa da Devolução para Correção
              </p>
              <p className="text-sm text-rose-900 dark:text-rose-100">{shift.return_justification}</p>
            </div>
          )}

          {shift.correction_requested_reason && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 mb-1">
                Solicitação de Correção Registrada ({formatBrDateTime(shift.correction_requested_at)})
              </p>
              <p className="text-sm text-amber-900 dark:text-amber-100">{shift.correction_requested_reason}</p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {categories.map((cat) => {
              const fields = INDICATOR_FIELDS.filter((f) => cat.groups.includes(f.category));
              return (
                <div
                  key={cat.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-950/40"
                >
                  <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                      {cat.title}
                    </h4>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {fields.map((f) => {
                      const val = shift[f.key];
                      return (
                        <div key={f.key} className="px-4 py-2.5 flex items-center justify-between gap-3">
                          <span className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                            {f.shortLabel}
                          </span>
                          <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-white shrink-0">
                            {val === null || val === undefined ? '—' : val}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {auditLogs.length > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
                <History className="w-4 h-4 text-blue-600" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Histórico de Auditoria do Registro
                </h4>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-56 overflow-y-auto">
                {auditLogs.map((log) => (
                  <div key={log.id} className="px-4 py-3 text-xs space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {log.action.replace(/_/g, ' ')} • {log.actor_name}
                      </span>
                      <span className="text-slate-500 tabular-nums">{formatBrDateTime(log.created_at)}</span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-400">{log.details}</p>
                    {log.justification && (
                      <p className="text-rose-600 dark:text-rose-400 font-medium">
                        Justificativa: {log.justification}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 flex flex-wrap items-center justify-end gap-3">
          {footerActions}
          <button
            type="button"
            onClick={onClose}
            className="h-11 px-5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};

export default ShiftDetailModal;
