import React, { useEffect, useMemo, useState } from 'react';
import {
  Sun,
  Moon,
  ArrowLeft,
  ArrowRight,
  Save,
  Send,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Building2,
  Calendar,
  UserCheck,
  Activity,
  Wind,
  PersonStanding,
  FileCheck2,
} from 'lucide-react';
import { toast } from 'sonner';
import { UserProfile } from '../../types';
import {
  CareIndicatorShift,
  CareUnitConfig,
  EMPTY_METRICS,
  INDICATOR_FIELDS,
  IndicatorNumericMetrics,
  IndicatorRole,
  IndicatorShiftType,
} from '../../types/careIndicators';
import {
  checkDuplicateShift,
  formatBrDate,
  getMissingMetricFields,
  saveIndicatorShift,
  validateShiftIndicators,
} from '../../services/careIndicatorsApi';
import IndicatorStepperCard from './IndicatorStepperCard';

interface Props {
  currentUser: UserProfile;
  indicatorRole: IndicatorRole;
  units: CareUnitConfig[];
  initialShift?: CareIndicatorShift | null;
  onSaved: () => Promise<void> | void;
  onCancel: () => void;
  onOpenMyRecords: () => void;
}

const STEPS = [
  { id: 1, title: 'Identificação do Plantão' },
  { id: 2, title: 'Censo Assistencial' },
  { id: 3, title: 'Ventilação Mecânica e Desmame' },
  { id: 4, title: 'Mobilização e Funcionalidade' },
  { id: 5, title: 'Revisão e Envio' },
] as const;

const getTodayIso = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const ShiftCollectionForm: React.FC<Props> = ({
  currentUser,
  indicatorRole,
  units,
  initialShift,
  onSaved,
  onCancel,
  onOpenMyRecords,
}) => {
  const activeUnits = useMemo(() => units.filter((u) => u.is_active), [units]);

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [editingShiftId, setEditingShiftId] = useState<string | undefined>(initialShift?.id);
  const [editingStatus, setEditingStatus] = useState<CareIndicatorShift['status']>(
    initialShift?.status || 'RASCUNHO'
  );
  const [shiftDate, setShiftDate] = useState<string>(initialShift?.shift_date || getTodayIso());
  const [unitId, setUnitId] = useState<string>(
    initialShift?.unit_id || activeUnits[0]?.id || units[0]?.id || 'uti-adulto-geral'
  );
  const [shiftType, setShiftType] = useState<IndicatorShiftType>(initialShift?.shift_type || 'Manhã');

  const [metrics, setMetrics] = useState<IndicatorNumericMetrics>(() => {
    if (!initialShift) return { ...EMPTY_METRICS };
    const loaded = { ...EMPTY_METRICS };
    INDICATOR_FIELDS.forEach((f) => {
      loaded[f.key] = initialShift[f.key] ?? null;
    });
    return loaded;
  });

  const [duplicateShift, setDuplicateShift] = useState<CareIndicatorShift | null>(null);
  const [isCheckingDup, setIsCheckingDup] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [submissionSuccess, setSubmissionSuccess] = useState(false);

  const selectedUnit = useMemo(
    () => units.find((u) => u.id === unitId) || activeUnits[0] || units[0],
    [units, activeUnits, unitId]
  );

  // Sync duplicate detection on Step 1 identifiers
  useEffect(() => {
    let active = true;
    const run = async () => {
      if (!currentUser?.id || !unitId || !shiftDate || !shiftType) return;
      setIsCheckingDup(true);
      try {
        const dup = await checkDuplicateShift({
          professionalId: currentUser.id,
          unitId,
          shiftDate,
          shiftType,
          excludeShiftId: editingShiftId,
        });
        if (active) setDuplicateShift(dup);
      } catch {
        if (active) setDuplicateShift(null);
      } finally {
        if (active) setIsCheckingDup(false);
      }
    };
    run();
    return () => {
      active = false;
    };
  }, [currentUser?.id, unitId, shiftDate, shiftType, editingShiftId]);

  const issues = useMemo(() => validateShiftIndicators(metrics), [metrics]);
  const blockingErrors = useMemo(() => issues.filter((i) => i.severity === 'error'), [issues]);
  const warnings = useMemo(() => issues.filter((i) => i.severity === 'warning'), [issues]);
  const missingFields = useMemo(() => getMissingMetricFields(metrics), [metrics]);

  const updateMetric = (key: keyof IndicatorNumericMetrics, val: number | null) => {
    setMetrics((prev) => ({ ...prev, [key]: val }));
  };

  const loadExistingForEdit = (existing: CareIndicatorShift) => {
    setEditingShiftId(existing.id);
    setEditingStatus(existing.status);
    setShiftDate(existing.shift_date);
    setUnitId(existing.unit_id);
    setShiftType(existing.shift_type);
    const loaded = { ...EMPTY_METRICS };
    INDICATOR_FIELDS.forEach((f) => {
      loaded[f.key] = existing[f.key] ?? null;
    });
    setMetrics(loaded);
    setDuplicateShift(null);
    toast.info('Registro carregado para continuidade.');
  };

  const handleFillUnfilledWithZero = (categoryGroups?: string[]) => {
    setMetrics((prev) => {
      const next = { ...prev };
      INDICATOR_FIELDS.forEach((f) => {
        if (categoryGroups && !categoryGroups.includes(f.category)) return;
        if (next[f.key] === null || next[f.key] === undefined) {
          next[f.key] = 0;
        }
      });
      return next;
    });
    toast.success('Campos ainda não preenchidos definidos como 0.');
  };

  const handleSaveDraft = async () => {
    if (duplicateShift) {
      toast.error('Já existe um registro para este profissional, unidade, data e turno.');
      return;
    }
    setIsSaving(true);
    try {
      const saved = await saveIndicatorShift({
        shift: {
          id: editingShiftId,
          professional_id: currentUser.id,
          professional_name: currentUser.full_name,
          unit_id: selectedUnit?.id || unitId,
          unit_name: selectedUnit?.name || 'Unidade de Terapia Intensiva',
          shift_date: shiftDate,
          shift_type: shiftType,
          status: editingStatus === 'DEVOLVIDO_CORRECAO' ? 'DEVOLVIDO_CORRECAO' : 'RASCUNHO',
          ...metrics,
        },
        audit: {
          action: editingShiftId ? 'RASCUNHO_ATUALIZADO' : 'RASCUNHO_CRIADO',
          actor_id: currentUser.id,
          actor_name: currentUser.full_name,
          actor_role: indicatorRole,
          details: `Rascunho salvo para ${formatBrDate(shiftDate)} (${shiftType}).`,
        },
      });
      setEditingShiftId(saved.id);
      setEditingStatus(saved.status);
      toast.success('Rascunho salvo com sucesso!');
      await onSaved();
    } catch (err: any) {
      toast.error(err?.message || 'Não foi possível salvar o rascunho.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleFinalSubmit = async () => {
    if (duplicateShift) {
      toast.error('Já existe um registro para este profissional, unidade, data e turno.');
      setShowConfirmModal(false);
      return;
    }
    if (missingFields.length > 0) {
      toast.error(`Preencha todos os ${missingFields.length} campos pendentes (use 0 quando não houver ocorrências).`);
      setShowConfirmModal(false);
      return;
    }
    if (blockingErrors.length > 0) {
      toast.error('Corrija as inconsistências apontadas antes de enviar o plantão.');
      setShowConfirmModal(false);
      return;
    }

    setIsSaving(true);
    try {
      const now = new Date().toISOString();
      const isCorrectionResubmit = editingStatus === 'DEVOLVIDO_CORRECAO';
      await saveIndicatorShift({
        shift: {
          id: editingShiftId,
          professional_id: currentUser.id,
          professional_name: currentUser.full_name,
          unit_id: selectedUnit?.id || unitId,
          unit_name: selectedUnit?.name || 'Unidade de Terapia Intensiva',
          shift_date: shiftDate,
          shift_type: shiftType,
          status: 'AGUARDANDO_VALIDACAO',
          submitted_at: now,
          return_justification: isCorrectionResubmit ? initialShift?.return_justification || null : null,
          ...metrics,
        },
        audit: {
          action: isCorrectionResubmit ? 'CORRECAO_REENVIADA' : 'ENVIADO_PARA_VALIDACAO',
          actor_id: currentUser.id,
          actor_name: currentUser.full_name,
          actor_role: indicatorRole,
          details: isCorrectionResubmit
            ? `Registro corrigido e reenviado para validação (${formatBrDate(shiftDate)} • ${shiftType}).`
            : `Plantão finalizado e enviado para validação da coordenação (${formatBrDate(shiftDate)} • ${shiftType}).`,
        },
      });
      setShowConfirmModal(false);
      setSubmissionSuccess(true);
      await onSaved();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao enviar registro.');
      setShowConfirmModal(false);
    } finally {
      setIsSaving(false);
    }
  };

  if (submissionSuccess) {
    return (
      <div className="max-w-2xl mx-auto py-8">
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 p-8 sm:p-10 text-center shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center mx-auto mb-5 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <span className="inline-flex items-center px-3 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800 mb-4">
            Status: AGUARDANDO VALIDAÇÃO
          </span>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mb-3">
            Registro enviado com sucesso! Os dados foram encaminhados para validação da coordenação.
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-8">
            Unidade: <strong>{selectedUnit?.name}</strong> • Data: <strong>{formatBrDate(shiftDate)}</strong> • Turno:{' '}
            <strong>{shiftType}</strong>
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenMyRecords}
              className="w-full sm:w-auto h-12 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors"
            >
              Ver Meus Registros
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="w-full sm:w-auto h-12 px-6 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              Voltar ao Menu Principal
            </button>
          </div>
        </div>
      </div>
    );
  }

  const progressPct = (step / STEPS.length) * 100;
  const censoFields = INDICATOR_FIELDS.filter((f) => f.category === 'CENSO');
  const desmameFields = INDICATOR_FIELDS.filter((f) => f.category === 'DESMAME');
  const eventosVmFields = INDICATOR_FIELDS.filter((f) => f.category === 'EVENTOS_VM');
  const mobFields = INDICATOR_FIELDS.filter((f) => f.category === 'MOBILIZACAO');

  const getIssuesForField = (key: keyof IndicatorNumericMetrics) =>
    issues.filter((i) => i.fields.includes(key));

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Barra de Progresso Superior */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Etapa {step} de {STEPS.length}
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              {STEPS[step - 1].title}
            </h2>
          </div>
          {editingStatus === 'DEVOLVIDO_CORRECAO' && (
            <span className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800">
              Modo Correção Solicitada pela Coordenação
            </span>
          )}
        </div>

        <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-4">
          <div
            className="h-full bg-blue-600 transition-all duration-300 rounded-full"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="grid grid-cols-5 gap-2">
          {STEPS.map((s) => {
            const isCurrent = s.id === step;
            const isDone = s.id < step;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id as any)}
                className={`text-left px-2.5 py-2 rounded-xl border text-xs transition-all ${
                  isCurrent
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-bold'
                    : isDone
                    ? 'border-emerald-200 bg-emerald-50/50 dark:bg-emerald-950/30 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-semibold'
                    : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <span className="block text-[10px] opacity-75">Etapa {s.id}</span>
                <span className="truncate block">{s.title.split(' ')[0]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Justificativa de devolução se estiver em modo correção */}
      {initialShift?.return_justification && editingStatus === 'DEVOLVIDO_CORRECAO' && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 dark:bg-rose-950/30 dark:border-rose-800 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
              Motivo da Devolução pela Coordenação
            </p>
            <p className="text-sm text-rose-900 dark:text-rose-100 mt-0.5">
              {initialShift.return_justification}
            </p>
          </div>
        </div>
      )}

      {/* ETAPA 1 — IDENTIFICAÇÃO DO PLANTÃO */}
      {step === 1 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Profissional autenticado */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-1.5">
                <UserCheck className="w-4 h-4 text-blue-600" />
                Profissional Responsável
              </label>
              <p className="text-base font-bold text-slate-900 dark:text-white">
                {currentUser.full_name}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {currentUser.professional_register
                  ? `CREFITO: ${currentUser.professional_register}`
                  : 'Vinculado automaticamente ao usuário autenticado'}
              </p>
            </div>

            {/* Data */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/40 p-4">
              <label
                htmlFor="shift-date"
                className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-2"
              >
                <Calendar className="w-4 h-4 text-blue-600" />
                Data do Plantão
              </label>
              <input
                id="shift-date"
                type="date"
                value={shiftDate}
                onChange={(e) => setShiftDate(e.target.value)}
                disabled={Boolean(editingShiftId)}
                className="w-full h-12 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-semibold text-base outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
              />
            </div>
          </div>

          {/* Unidade */}
          <div>
            <label
              htmlFor="shift-unit"
              className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-2"
            >
              <Building2 className="w-4 h-4 text-blue-600" />
              Unidade
            </label>
            <select
              id="shift-unit"
              value={unitId}
              onChange={(e) => setUnitId(e.target.value)}
              disabled={Boolean(editingShiftId)}
              className="w-full h-12 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-semibold text-base outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
            >
              {(activeUnits.length > 0 ? activeUnits : units).map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.bed_count} leitos)
                </option>
              ))}
            </select>
          </div>

          {/* Turno — Dois Botões Grandes */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-3">
              Selecione o Turno
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                disabled={Boolean(editingShiftId)}
                onClick={() => setShiftType('Manhã')}
                className={`h-24 rounded-2xl border-2 flex items-center justify-center gap-4 px-6 transition-all ${
                  shiftType === 'Manhã'
                    ? 'border-blue-600 bg-blue-600 text-white shadow-md'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-200 hover:border-blue-300'
                } disabled:opacity-70`}
              >
                <Sun className="w-7 h-7" />
                <div className="text-left">
                  <span className="block text-lg font-bold">Manhã</span>
                  <span className={`text-xs ${shiftType === 'Manhã' ? 'text-blue-100' : 'text-slate-500'}`}>
                    Plantão Diurno
                  </span>
                </div>
              </button>

              <button
                type="button"
                disabled={Boolean(editingShiftId)}
                onClick={() => setShiftType('Noite')}
                className={`h-24 rounded-2xl border-2 flex items-center justify-center gap-4 px-6 transition-all ${
                  shiftType === 'Noite'
                    ? 'border-blue-600 bg-blue-600 text-white shadow-md'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-200 hover:border-blue-300'
                } disabled:opacity-70`}
              >
                <Moon className="w-7 h-7" />
                <div className="text-left">
                  <span className="block text-lg font-bold">Noite</span>
                  <span className={`text-xs ${shiftType === 'Noite' ? 'text-blue-100' : 'text-slate-500'}`}>
                    Plantão Noturno
                  </span>
                </div>
              </button>
            </div>
          </div>

          {/* Alerta de Duplicidade */}
          {!isCheckingDup && duplicateShift && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 dark:bg-rose-950/40 dark:border-rose-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-rose-900 dark:text-rose-200">
                    Registro duplicado detectado para este plantão
                  </p>
                  <p className="text-xs text-rose-700 dark:text-rose-300 mt-0.5">
                    Você já possui um registro em {formatBrDate(duplicateShift.shift_date)} ({duplicateShift.shift_type}) com situação{' '}
                    <strong>{duplicateShift.status.replace(/_/g, ' ')}</strong>.
                  </p>
                </div>
              </div>
              {['RASCUNHO', 'DEVOLVIDO_CORRECAO'].includes(duplicateShift.status) ? (
                <button
                  type="button"
                  onClick={() => loadExistingForEdit(duplicateShift)}
                  className="h-11 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shrink-0"
                >
                  Abrir Registro Existente
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenMyRecords}
                  className="h-11 px-4 rounded-xl border border-rose-300 bg-white text-rose-700 text-xs font-bold shrink-0 hover:bg-rose-100"
                >
                  Consultar em Meus Registros
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* ETAPA 2 — CENSO ASSISTENCIAL */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 px-1">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center border border-blue-200 dark:border-blue-800">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Censo Assistencial</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Informe os valores inteiros (≥ 0). Utilize 0 quando não houver ocorrência no turno.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleFillUnfilledWithZero(['CENSO'])}
              className="h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-400 hover:text-blue-700 transition-colors"
            >
              Definir vazios como 0
            </button>
          </div>

          <div className="space-y-3">
            {censoFields.map((field) => (
              <IndicatorStepperCard
                key={field.key}
                field={field}
                value={metrics[field.key]}
                onChange={(v) => updateMetric(field.key, v)}
                issues={getIssuesForField(field.key)}
              />
            ))}
          </div>
        </div>
      )}

      {/* ETAPA 3 — VENTILAÇÃO MECÂNICA E DESMAME */}
      {step === 3 && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 px-1">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center border border-blue-200 dark:border-blue-800">
                <Wind className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Ventilação Mecânica e Desmame
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Acompanhamento do processo de desmame separado dos eventos ventilatórios.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleFillUnfilledWithZero(['DESMAME', 'EVENTOS_VM'])}
              className="h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-400 hover:text-blue-700 transition-colors"
            >
              Definir vazios como 0
            </button>
          </div>

          {/* Subseção A: Acompanhamento do Desmame */}
          <div className="rounded-2xl border border-blue-200 dark:border-blue-900/70 bg-blue-50/40 dark:bg-blue-950/15 p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-blue-200/70 dark:border-blue-900/50 pb-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                1. Acompanhamento do Desmame
              </span>
              <span className="text-xs text-slate-500">
                VM informada no censo:{' '}
                <strong className="text-slate-800 dark:text-slate-200 tabular-nums">
                  {metrics.patients_on_mv ?? '—'}
                </strong>
              </span>
            </div>
            {desmameFields.map((field) => (
              <IndicatorStepperCard
                key={field.key}
                field={field}
                value={metrics[field.key]}
                onChange={(v) => updateMetric(field.key, v)}
                issues={getIssuesForField(field.key)}
              />
            ))}
          </div>

          {/* Subseção B: Eventos Ventilatórios */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 sm:p-5 space-y-3">
            <div className="border-b border-slate-200 dark:border-slate-800 pb-2.5 space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
                2. Eventos Ventilatórios e Acompanhamento (48h / 72h)
              </span>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Informe nos campos complementares apenas as extubações (48h) e retiradas de VM em TQT (72h) cujo período de acompanhamento já foi concluído. Eventos ainda em acompanhamento não entram no cálculo definitivo das taxas.
              </p>
            </div>
            {eventosVmFields.map((field) => (
              <IndicatorStepperCard
                key={field.key}
                field={field}
                value={metrics[field.key]}
                onChange={(v) => updateMetric(field.key, v)}
                issues={getIssuesForField(field.key)}
              />
            ))}
          </div>
        </div>
      )}

      {/* ETAPA 4 — MOBILIZAÇÃO E FUNCIONALIDADE */}
      {step === 4 && (
        <div className="rounded-2xl border-2 border-blue-200 dark:border-blue-900 bg-linear-to-b from-blue-50/60 to-white dark:from-blue-950/25 dark:to-slate-900 p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
                <PersonStanding className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                  Destaque Assistencial
                </span>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Mobilização e Funcionalidade
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleFillUnfilledWithZero(['MOBILIZACAO'])}
              className="h-10 px-3.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-800 text-xs font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-50 transition-colors"
            >
              Definir vazios como 0
            </button>
          </div>

          <div className="space-y-3">
            {mobFields.map((field) => (
              <IndicatorStepperCard
                key={field.key}
                field={field}
                value={metrics[field.key]}
                onChange={(v) => updateMetric(field.key, v)}
                issues={getIssuesForField(field.key)}
                accentVariant="teal"
              />
            ))}
          </div>
        </div>
      )}

      {/* ETAPA 5 — REVISÃO E ENVIO DO PLANTÃO */}
      {step === 5 && (
        <div className="space-y-5">
          {/* Resumo de identificação */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center border border-blue-200 dark:border-blue-800">
                <FileCheck2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Revisão Geral antes do Envio
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {currentUser.full_name} • {selectedUnit?.name} • {formatBrDate(shiftDate)} • Turno{' '}
                  {shiftType}
                </p>
              </div>
            </div>
            {missingFields.length > 0 && (
              <button
                type="button"
                onClick={() => handleFillUnfilledWithZero()}
                className="h-10 px-4 rounded-xl bg-amber-50 text-amber-800 border border-amber-300 text-xs font-bold hover:bg-amber-100 transition-colors"
              >
                Completar {missingFields.length} campo(s) vazio(s) com 0
              </button>
            )}
          </div>

          {/* Alertas de Validação Automática */}
          {missingFields.length > 0 && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-800 p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                  Existem {missingFields.length} indicador(es) ainda não preenchido(s)
                </p>
                <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">
                  Para evitar confusão entre valor zero e ausência de preenchimento, confirme todos os campos (informando 0 quando aplicável) antes do envio definitivo. Você ainda pode salvar como rascunho.
                </p>
              </div>
            </div>
          )}

          {blockingErrors.length > 0 && (
            <div className="rounded-2xl border border-rose-300 bg-rose-50 dark:bg-rose-950/40 dark:border-rose-800 p-4 space-y-2">
              <div className="flex items-center gap-2 text-rose-800 dark:text-rose-200 font-bold text-sm">
                <AlertCircle className="w-5 h-5 text-rose-600" />
                Inconsistências Detectadas — Envio Bloqueado até Correção
              </div>
              <ul className="space-y-1 pl-7 list-disc text-xs text-rose-700 dark:text-rose-300">
                {blockingErrors.map((err) => (
                  <li key={err.id}>{err.message}</li>
                ))}
              </ul>
            </div>
          )}

          {warnings.length > 0 && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-800 p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200 font-bold text-sm">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                Alertas Informativos (Verificação Recomendada)
              </div>
              <ul className="space-y-1 pl-7 list-disc text-xs text-amber-800 dark:text-amber-300">
                {warnings.map((w) => (
                  <li key={w.id}>{w.message}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Cards de Revisão por Categoria */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { title: 'Censo Assistencial', stepNum: 2 as const, fields: censoFields },
              { title: 'Acompanhamento do Desmame', stepNum: 3 as const, fields: desmameFields },
              { title: 'Eventos Ventilatórios', stepNum: 3 as const, fields: eventosVmFields },
              { title: 'Mobilização e Funcionalidade', stepNum: 4 as const, fields: mobFields },
            ].map((group) => (
              <div
                key={group.title}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs"
              >
                <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                    {group.title}
                  </h4>
                  <button
                    type="button"
                    onClick={() => setStep(group.stepNum)}
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    Editar Etapa {group.stepNum}
                  </button>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {group.fields.map((f) => {
                    const val = metrics[f.key];
                    const isEmpty = val === null || val === undefined;
                    return (
                      <div key={f.key} className="px-4 py-2.5 flex items-center justify-between gap-3">
                        <span className="text-xs text-slate-700 dark:text-slate-300">{f.shortLabel}</span>
                        <span
                          className={`text-sm font-bold tabular-nums ${
                            isEmpty
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {isEmpty ? 'Não preenchido' : val}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Rodapé de Navegação e Ações */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-2">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(1, s - 1) as any)}
              className="h-12 px-5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm flex items-center justify-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              {step === 5 ? 'VOLTAR E EDITAR' : 'Etapa Anterior'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onCancel}
              className="h-12 px-5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              Cancelar
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <button
            type="button"
            disabled={isSaving || Boolean(duplicateShift)}
            onClick={handleSaveDraft}
            className="h-12 px-5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-bold text-sm flex items-center justify-center gap-2 hover:bg-blue-100 disabled:opacity-50 transition-colors"
          >
            <Save className="w-4 h-4" />
            SALVAR COMO RASCUNHO
          </button>

          {step < 5 ? (
            <button
              type="button"
              disabled={step === 1 && Boolean(duplicateShift)}
              onClick={() => setStep((s) => Math.min(5, s + 1) as any)}
              className="h-12 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50 transition-colors shadow-xs"
            >
              Próxima Etapa
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={
                isSaving ||
                Boolean(duplicateShift) ||
                blockingErrors.length > 0 ||
                missingFields.length > 0
              }
              onClick={() => setShowConfirmModal(true)}
              className="h-12 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50 transition-colors shadow-xs"
            >
              <Send className="w-4 h-4" />
              FINALIZAR E ENVIAR
            </button>
          )}
        </div>
      </div>

      {/* Modal de Confirmação antes do envio definitivo */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full p-6 space-y-5">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center shrink-0">
                <Send className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                  Confirmar Envio do Plantão?
                </h4>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Após o envio definitivo, o registro ficará com status{' '}
                  <strong>AGUARDANDO VALIDAÇÃO</strong> e não poderá ser alterado silenciosamente.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5 text-xs text-slate-700 dark:text-slate-300 space-y-1">
              <p>
                <strong>Profissional:</strong> {currentUser.full_name}
              </p>
              <p>
                <strong>Unidade:</strong> {selectedUnit?.name}
              </p>
              <p>
                <strong>Data / Turno:</strong> {formatBrDate(shiftDate)} • {shiftType}
              </p>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setShowConfirmModal(false)}
                className="h-11 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Revisar
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleFinalSubmit}
                className="h-11 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold disabled:opacity-60"
              >
                {isSaving ? 'Enviando...' : 'Confirmar e Enviar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ShiftCollectionForm;
