import React, { useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, AlertTriangle, UserCheck } from 'lucide-react';
import { UserProfile } from '../../types';
import { CareIndicatorShift, CareUnitConfig, IndicatorShiftType } from '../../types/careIndicators';
import { formatBrDate } from '../../services/careIndicatorsApi';
import MissingShiftInvestigatorModal, { MissingShiftTarget } from './MissingShiftInvestigatorModal';
import ShiftDetailModal from './ShiftDetailModal';

interface Props {
  shifts: CareIndicatorShift[];
  units: CareUnitConfig[];
  profiles?: UserProfile[];
  showRotinaName?: boolean;
  month: number; // 0-11
  year: number;
  selectedUnitId: string | 'ALL';
  onSelectShift?: (shift: CareIndicatorShift) => void;
  onRegisterShift?: (preset: {
    unit_id: string;
    shift_date: string;
    shift_type: IndicatorShiftType;
  }) => void;
}

const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const ShiftCoverageCalendar: React.FC<Props> = ({
  shifts,
  units,
  profiles = [],
  showRotinaName = false,
  month,
  year,
  selectedUnitId,
  onSelectShift,
  onRegisterShift,
}) => {
  const [investigatingTarget, setInvestigatingTarget] = useState<MissingShiftTarget | null>(null);
  const [fallbackSelectedShift, setFallbackSelectedShift] = useState<CareIndicatorShift | null>(null);
  const daysInMonth = useMemo(() => new Date(year, month + 1, 0).getDate(), [year, month]);
  const days = useMemo(() => Array.from({ length: daysInMonth }, (_, i) => i + 1), [daysInMonth]);

  const todayIso = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, []);

  const visiblePostos = useMemo(() => {
    const active = units.filter((u) => u.is_active);
    const list = active.length > 0 ? active : units;
    const filtered = selectedUnitId === 'ALL' ? list : list.filter((u) => u.id === selectedUnitId);
    return filtered.slice().sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { numeric: true }));
  }, [units, selectedUnitId]);

  const rotinaByPostoMap = useMemo(() => {
    const map = new Map<string, string[]>();
    profiles.forEach((p) => {
      if (p.role === 'rotina' || p.is_rotina === true) {
        const postoNum = String(p.assigned_posto || '1').trim();
        const existing = map.get(postoNum) || [];
        if (p.full_name && !existing.includes(p.full_name)) {
          existing.push(p.full_name);
        }
        map.set(postoNum, existing);
      }
    });
    return map;
  }, [profiles]);

  const getRotinaNamesForPosto = (posto: CareUnitConfig): string[] => {
    const idMatch = String(posto.id || '').match(/(\d+)/);
    const nameMatch = String(posto.name || '').match(/(\d+)/);
    const key = nameMatch?.[1] || idMatch?.[1];
    if (!key) return [];
    return rotinaByPostoMap.get(key) || [];
  };

  // Indexa registros por unit_id::date::shift_type
  const slotMap = useMemo(() => {
    const map = new Map<string, CareIndicatorShift[]>();
    shifts.forEach((s) => {
      const k = `${s.unit_id}::${s.shift_date}::${s.shift_type}`;
      const list = map.get(k) || [];
      list.push(s);
      map.set(k, list);
    });
    return map;
  }, [shifts]);

  const summaryCounts = useMemo(() => {
    let done = 0;
    let missingPast = 0;

    visiblePostos.forEach((posto) => {
      days.forEach((day) => {
        const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        (['Manhã', 'Noite'] as IndicatorShiftType[]).forEach((st) => {
          const match = slotMap.get(`${posto.id}::${iso}::${st}`);
          if (match) {
            done += 1;
          } else if (iso <= todayIso) {
            missingPast += 1;
          }
        });
      });
    });

    return { done, missingPast };
  }, [visiblePostos, days, year, month, slotMap, todayIso]);

  const renderSlotCell = (posto: CareUnitConfig, iso: string, st: IndicatorShiftType) => {
    const matches = slotMap.get(`${posto.id}::${iso}::${st}`) || [];
    const match = matches[0];
    const isFuture = iso > todayIso;
    const shortTurn = st === 'Manhã' ? 'M' : 'N';

    if (!match) {
      if (isFuture) {
        return (
          <span
            key={st}
            title={`${posto.name} • ${formatBrDate(iso)} (${st}): Turno futuro`}
            className="w-5 h-3.5 rounded-[3px] text-[8px] font-bold flex items-center justify-center bg-slate-100/70 dark:bg-slate-800/40 text-slate-300 dark:text-slate-600"
          >
            {shortTurn}
          </span>
        );
      }

      return (
        <button
          key={st}
          type="button"
          onClick={() =>
            setInvestigatingTarget({
              unitId: posto.id,
              unitName: posto.name,
              dateIso: iso,
              shiftType: st,
            })
          }
          title={`${posto.name} • ${formatBrDate(iso)} (${st}): NÃO FEITO — Clique para avaliar evoluções e identificar quem estava no posto.`}
          className="w-5 h-3.5 rounded-[3px] text-[8px] font-bold flex items-center justify-center border border-dashed border-rose-400 bg-rose-50 text-rose-700 hover:bg-rose-100 hover:border-rose-600 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-900/60 cursor-pointer transition-colors"
        >
          {shortTurn}
        </button>
      );
    }

    const authorsLabel = Array.from(new Set(matches.map((m) => m.professional_name).filter(Boolean))).join(', ');

    return (
      <button
        key={st}
        type="button"
        onClick={() => (onSelectShift ? onSelectShift(match) : setFallbackSelectedShift(match))}
        title={`${posto.name} • ${formatBrDate(iso)} (${st}) — FEITO por ${authorsLabel}. Clique para visualizar.`}
        className="w-5 h-3.5 rounded-[3px] text-[8px] font-extrabold flex items-center justify-center bg-emerald-500 text-white hover:bg-emerald-600 cursor-pointer transition-colors"
      >
        {shortTurn}
      </button>
    );
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center border border-blue-200 dark:border-blue-800">
            <CalendarDays className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Mapa de Cobertura (Feito vs Não Feito) — {MONTH_NAMES[month]} / {year}
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cada célula avalia se o turno (<strong>M</strong>anhã / <strong>N</strong>oite) foi realizado por Posto. Clique no <strong className="text-emerald-600 dark:text-emerald-400">verde</strong> para ver quem fez ou no <strong className="text-rose-600 dark:text-rose-400">vermelho</strong> para investigar.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            Feito: {summaryCounts.done}
          </span>
          <span className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-300">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
            Não Feito (Lacunas até hoje): {summaryCounts.missingPast}
          </span>
          {(summaryCounts.done + summaryCounts.missingPast) > 0 && (
            <span className="px-2.5 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-bold tabular-nums">
              Cobertura: {Math.round((summaryCounts.done / (summaryCounts.done + summaryCounts.missingPast)) * 100)}%
            </span>
          )}
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={`text-left text-[11px] font-bold uppercase text-slate-500 pr-3 py-1.5 sticky left-0 bg-white dark:bg-slate-900 z-10 ${showRotinaName ? 'min-w-[230px]' : 'min-w-[110px]'}`}>
                {showRotinaName ? 'Posto / Rotina' : 'Posto'}
              </th>
              {days.map((d) => {
                const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                const isToday = iso === todayIso;
                return (
                  <th
                    key={d}
                    className={`text-center text-[10px] font-bold px-0.5 py-1.5 tabular-nums ${
                      isToday ? 'text-blue-600 underline' : 'text-slate-400'
                    }`}
                  >
                    {String(d).padStart(2, '0')}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {visiblePostos.map((posto) => {
              const rotinaNames = showRotinaName ? getRotinaNamesForPosto(posto) : [];
              return (
              <tr key={posto.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                <td className="pr-3 py-2 sticky left-0 bg-white dark:bg-slate-900 z-10">
                  <div className="flex items-center gap-2 whitespace-nowrap">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      {posto.name}
                    </span>
                    {showRotinaName && (
                      rotinaNames.length > 0 ? (
                        <span
                          title={`Rotina responsável: ${rotinaNames.join(', ')}`}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-[10px] font-bold max-w-[180px] truncate"
                        >
                          <UserCheck className="w-3 h-3 shrink-0" />
                          <span className="truncate">{rotinaNames.join(', ')}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-400 text-[10px] font-medium">
                          Sem rotina
                        </span>
                      )
                    )}
                  </div>
                  {posto.bed_range && (
                    <span className="text-[10px] text-slate-400 block whitespace-nowrap">
                      {posto.bed_range}
                    </span>
                  )}
                </td>
                {days.map((d) => {
                  const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                  return (
                    <td key={d} className="px-0.5 py-1.5 text-center">
                      <div className="flex flex-col items-center gap-0.5">
                        {renderSlotCell(posto, iso, 'Manhã')}
                        {renderSlotCell(posto, iso, 'Noite')}
                      </div>
                    </td>
                  );
                })}
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <MissingShiftInvestigatorModal
        target={investigatingTarget}
        allShifts={shifts}
        profiles={profiles}
        onRegisterShift={onRegisterShift}
        onClose={() => setInvestigatingTarget(null)}
      />

      <ShiftDetailModal
        shift={fallbackSelectedShift}
        onClose={() => setFallbackSelectedShift(null)}
      />
    </div>
  );
};

export default ShiftCoverageCalendar;
