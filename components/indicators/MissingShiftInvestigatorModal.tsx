import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  UserCheck,
  Search,
  AlertTriangle,
  FileText,
  Clock,
  Users,
  Calendar,
  Copy,
  Check,
  Stethoscope,
  UserPlus,
  Loader2,
  ClipboardList,
  ClipboardPlus,
} from 'lucide-react';
import { toast } from 'sonner';
import { UserProfile } from '../../types';
import { CareIndicatorShift, IndicatorShiftType } from '../../types/careIndicators';
import {
  formatBrDate,
  investigateMissingShift,
  MissingShiftInvestigation,
} from '../../services/careIndicatorsApi';

export interface MissingShiftTarget {
  unitId: string;
  unitName: string;
  dateIso: string;
  shiftType: IndicatorShiftType;
}

interface Props {
  target: MissingShiftTarget | null;
  allShifts: CareIndicatorShift[];
  profiles: UserProfile[];
  onRegisterShift?: (preset: {
    unit_id: string;
    shift_date: string;
    shift_type: IndicatorShiftType;
  }) => void;
  onClose: () => void;
}

const MissingShiftInvestigatorModal: React.FC<Props> = ({
  target,
  allShifts,
  profiles,
  onRegisterShift,
  onClose,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<MissingShiftInvestigation | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!target) {
      setResult(null);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setCopied(false);

    investigateMissingShift({
      unitId: target.unitId,
      unitName: target.unitName,
      dateIso: target.dateIso,
      shiftType: target.shiftType,
      allShifts,
      profiles,
    })
      .then((res) => {
        if (!cancelled) setResult(res);
      })
      .catch((err: any) => {
        if (!cancelled) {
          setError(err?.message || 'Erro ao avaliar evoluções deste turno.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [target, allShifts, profiles]);

  if (!target) return null;

  const handleCopySummary = async () => {
    if (!result) return;
    const lines: string[] = [
      `*Indicador NÃO Preenchido — ${result.unitName}*`,
      `Data: ${formatBrDate(result.dateIso)} | Turno: ${result.shiftType}`,
    ];
    if (result.rotinaNames.length > 0) {
      lines.push(`Rotina do Posto: ${result.rotinaNames.join(', ')}`);
    }
    if (result.identifiedPhysios.length > 0) {
      lines.push(
        `Fisioterapeuta(s) identificado(s): ${result.identifiedPhysios
          .map((p) => `${p.name} (${p.sources.join(', ')})`)
          .join('; ')}`
      );
    } else if (result.evolutionsCount > 0) {
      lines.push(
        `Evoluções registradas no turno: ${result.evolutionsCount} (sem autoria individual gravada em registros antigos).`
      );
    } else {
      lines.push('Nenhuma evolução encontrada no posto/turno.');
    }
    if (result.medicosOnShift.length > 0 || result.enfermeirosOnShift.length > 0) {
      lines.push(
        `Equipe no turno: Méd. ${result.medicosOnShift.join(', ') || '—'} | Enf. ${
          result.enfermeirosOnShift.join(', ') || '—'
        }`
      );
    }
    if (result.oppositeShiftRecord) {
      lines.push(
        `Outro turno do dia (${result.oppositeShiftRecord.shiftType}): ${result.oppositeShiftRecord.professionalName}`
      );
    }

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      toast.success('Resumo copiado para a área de transferência!');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error('Não foi possível copiar automaticamente.');
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full max-h-[86vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-rose-50/70 dark:bg-rose-950/30 flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0 border border-rose-200 dark:border-rose-800">
              <Search className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Turno Não Preenchido — Avaliação das Evoluções
                </h3>
                <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold uppercase">
                  Não Feito
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 flex flex-wrap items-center gap-2">
                <span className="font-bold">{target.unitName}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1 font-semibold tabular-nums">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  {formatBrDate(target.dateIso)}
                </span>
                <span>•</span>
                <span className="font-bold text-rose-700 dark:text-rose-300">
                  Turno {target.shiftType}
                </span>
              </p>
              {result && result.rotinaNames.length > 0 && (
                <p className="text-[11px] font-semibold text-teal-700 dark:text-teal-300 mt-1 inline-flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5" />
                  Rotina responsável: {result.rotinaNames.join(', ')}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-slate-800 flex items-center justify-center shrink-0"
            title="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
              <p className="text-xs font-semibold">
                Avaliando evoluções, admissões, desfechos e escala do {target.unitName}...
              </p>
            </div>
          ) : error ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/30 dark:border-rose-800 p-4 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          ) : result ? (
            <>
              {/* Bloco Principal: Fisioterapeuta(s) Identificado(s) */}
              {result.identifiedPhysios.length > 0 ? (
                <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-200">
                    <UserCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                    <div>
                      <h4 className="text-sm font-bold">
                        Fisioterapeuta identificado no {result.unitName} ({result.shiftType})
                      </h4>
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                        Avaliação automática a partir dos registros clínicos do turno.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {result.identifiedPhysios.map((p) => (
                      <div
                        key={p.name}
                        className="rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800/70 p-3 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                            {p.name}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            {p.sources.map((src) => (
                              <span
                                key={src}
                                className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-[10px] font-bold"
                              >
                                {src}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div className="text-right text-[11px] text-slate-500 dark:text-slate-400 tabular-nums space-y-0.5">
                          {p.evolutionCount > 0 && (
                            <p className="font-bold text-slate-700 dark:text-slate-200">
                              {p.evolutionCount} evolução(ões)
                            </p>
                          )}
                          {p.admissionCount > 0 && <p>{p.admissionCount} admissão(ões)</p>}
                          {p.outcomeCount > 0 && <p>{p.outcomeCount} desfecho(s)</p>}
                          {p.times.length > 0 && (
                            <p className="text-[10px] text-slate-400">
                              Horário: {p.times[p.times.length - 1]}
                              {p.times.length > 1 ? ` – ${p.times[0]}` : ''}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : result.evolutionsCount > 0 ? (
                <div className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-4 space-y-2">
                  <div className="flex items-start gap-2.5 text-amber-900 dark:text-amber-200">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold">
                        {result.evolutionsCount} evolução(ões) encontrada(s) neste turno, sem autoria individual gravada
                      </h4>
                      <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                        Houve atendimento registrado no <strong>{result.unitName}</strong> em{' '}
                        <strong>{formatBrDate(result.dateIso)}</strong> ({result.shiftType}), porém evoluções anteriores não armazenavam o nome do fisioterapeuta responsável. A partir de hoje, todas as novas evoluções passam a registrar automaticamente quem evoluiu.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-4 flex items-start gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      Nenhuma evolução clínica registrada neste turno
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Não foram encontradas evoluções no <strong>{result.unitName}</strong> para o turno{' '}
                      <strong>{result.shiftType}</strong> em {formatBrDate(result.dateIso)}. Confira abaixo os dados de escala e turno oposto.
                    </p>
                  </div>
                </div>
              )}

              {/* Contexto Rápido: Equipe do Turno / Outro Turno / Escala */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-1.5 bg-white dark:bg-slate-900">
                  <span className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1.5">
                    <Stethoscope className="w-3.5 h-3.5 text-blue-600" />
                    Equipe Registrada nas Evoluções
                  </span>
                  <p className="text-xs text-slate-700 dark:text-slate-200">
                    <strong>Médico(s):</strong>{' '}
                    {result.medicosOnShift.length > 0 ? result.medicosOnShift.join(', ') : 'Não informado'}
                  </p>
                  <p className="text-xs text-slate-700 dark:text-slate-200">
                    <strong>Enfermeiro(s):</strong>{' '}
                    {result.enfermeirosOnShift.length > 0 ? result.enfermeirosOnShift.join(', ') : 'Não informado'}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-1.5 bg-white dark:bg-slate-900">
                  <span className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-indigo-600" />
                    Outro Turno do Mesmo Dia ({result.unitName})
                  </span>
                  {result.oppositeShiftRecord ? (
                    <div className="text-xs text-slate-700 dark:text-slate-200 space-y-0.5">
                      <p>
                        <strong>{result.oppositeShiftRecord.shiftType}:</strong>{' '}
                        {result.oppositeShiftRecord.professionalName}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Situação: {result.oppositeShiftRecord.status.replace(/_/g, ' ')}
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">
                      O outro turno deste mesmo dia também não foi registrado.
                    </p>
                  )}
                </div>
              </div>

              {/* Escala Mensal */}
              {result.rosterStaff.length > 0 && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2 bg-slate-50/70 dark:bg-slate-800/30">
                  <span className="text-[10px] font-bold uppercase text-slate-500 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-blue-600" />
                    Fisioterapeutas na Escala Mensal ({formatBrDate(result.dateIso)} •{' '}
                    {result.shiftType === 'Manhã' ? 'Dia' : 'Noite'})
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {result.rosterStaff.map((name) => (
                      <span
                        key={name}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                      >
                        {name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Admissões e Desfechos do Turno */}
              {(result.admissionsOnShift.length > 0 || result.outcomesOnShift.length > 0) && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2 bg-white dark:bg-slate-900">
                  <span className="text-[10px] font-bold uppercase text-slate-500 flex items-center gap-1.5">
                    <UserPlus className="w-3.5 h-3.5 text-emerald-600" />
                    Admissões & Desfechos no Turno
                  </span>
                  <div className="space-y-1.5 text-xs">
                    {result.admissionsOnShift.map((adm) => (
                      <div
                        key={adm.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60"
                      >
                        <span>
                          <strong>Admissão L-{adm.leito}:</strong> {adm.patientName}
                        </span>
                        <span className="text-emerald-700 dark:text-emerald-300 font-bold">
                          {adm.creatorName} • {adm.timeBrt}
                        </span>
                      </div>
                    ))}
                    {result.outcomesOnShift.map((out, idx) => (
                      <div
                        key={`${out.patientName}-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60"
                      >
                        <span>
                          <strong>{out.outcome}:</strong> {out.patientName}
                        </span>
                        <span className="text-blue-700 dark:text-blue-300 font-bold">
                          {out.authorName} • {out.timeBrt}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Lista das Evoluções Avaliadas */}
              {result.evolutions.length > 0 && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-blue-600" />
                      Evoluções Avaliadas no Turno ({result.evolutions.length})
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-56 overflow-y-auto">
                    {result.evolutions.map((ev) => (
                      <div
                        key={ev.id}
                        className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-slate-800 dark:text-slate-100 truncate">
                            Leito {ev.leito} • {ev.patientName}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Turno: {ev.turno}
                            {ev.medico ? ` • Méd: ${ev.medico}` : ''}
                            {ev.enfermeiro ? ` • Enf: ${ev.enfermeiro}` : ''}
                            {ev.desfecho ? ` • Desfecho: ${ev.desfecho}` : ''}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          {ev.authorName ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold">
                              <ClipboardList className="w-3 h-3" />
                              {ev.authorName}
                            </span>
                          ) : (
                            <span className="text-[10px] font-medium text-slate-400">
                              Sem autoria gravada
                            </span>
                          )}
                          <span className="block text-[10px] text-slate-400 tabular-nums mt-0.5">
                            {ev.timeBrt}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            disabled={!result || loading}
            onClick={handleCopySummary}
            className="h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 inline-flex items-center gap-1.5 disabled:opacity-40 transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Resumo Copiado' : 'Copiar Resumo'}
          </button>

          <div className="flex items-center gap-2">
            {onRegisterShift && (
              <button
                type="button"
                onClick={() => {
                  const preset = {
                    unit_id: target.unitId,
                    shift_date: target.dateIso,
                    shift_type: target.shiftType,
                  };
                  onClose();
                  onRegisterShift(preset);
                }}
                className="h-10 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors shadow-xs"
              >
                <ClipboardPlus className="w-4 h-4" />
                Registrar este Plantão
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 text-white text-xs font-bold transition-colors"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};

export default MissingShiftInvestigatorModal;
