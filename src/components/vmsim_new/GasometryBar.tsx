import React from 'react';
import { MonitoredData, PatientParameters, VentilatorSettings } from '../../types/ventilation';
import { FileText, ChevronRight, Droplets, HeartPulse, AlertTriangle, ShieldCheck, ShieldAlert } from 'lucide-react';
import { getGasometrySeverity } from './GasometryCard';

interface GasometryBarProps {
  monitored: MonitoredData;
  patient: PatientParameters;
  settings: VentilatorSettings;
  onOpenFullModal: () => void;
}

export const GasometryBar: React.FC<GasometryBarProps> = ({
  monitored,
  patient,
  settings,
  onOpenFullModal,
}) => {
  const phStyle = getGasometrySeverity('ph', monitored.ph);
  const pao2Style = getGasometrySeverity('pao2', monitored.pao2);
  const paco2Style = getGasometrySeverity('paco2', monitored.paco2);
  const hco3Style = getGasometrySeverity('hco3', monitored.hco3);
  const spo2Style = getGasometrySeverity('spo2', monitored.spo2);
  const pfStyle = getGasometrySeverity('pf', monitored.pfRatio);

  // Acid-base quick diagnosis
  let diagQuick = 'Equilíbrio Ácido-Base Normal';
  let diagColor = 'text-emerald-400 border-emerald-700/50 bg-emerald-950/40';

  if (monitored.ph < 7.35) {
    if (monitored.paco2 > 45) {
      diagQuick = monitored.ph < 7.25 ? 'Acidose Resp. Grave' : 'Acidose Respiratória';
      diagColor = monitored.ph < 7.25 ? 'text-rose-400 border-rose-600/60 bg-rose-950/60' : 'text-amber-400 border-amber-600/60 bg-amber-950/40';
    } else {
      diagQuick = 'Acidose Metabólica/Mista';
      diagColor = 'text-rose-400 border-rose-600/60 bg-rose-950/60';
    }
  } else if (monitored.ph > 7.45) {
    if (monitored.paco2 < 35) {
      diagQuick = 'Alcalose Resp. (Hiperventilação)';
      diagColor = 'text-amber-400 border-amber-600/60 bg-amber-950/40';
    } else {
      diagQuick = 'Alcalose Metabólica';
      diagColor = 'text-amber-400 border-amber-600/60 bg-amber-950/40';
    }
  }

  return (
    <div
      onClick={onOpenFullModal}
      className="bg-[#090a0f] border-t border-zinc-800/80 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs select-none cursor-pointer hover:bg-[#0e1017] transition-all"
      title="Clique para abrir o laudo completo e interpretação de gasometria arterial"
    >
      {/* Left Label & Diagnosis */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1 text-[11px] font-display font-bold text-cyan-400 uppercase tracking-wider">
          <FileText className="w-3.5 h-3.5 text-cyan-400" />
          <span>Gasometria em Tempo Real:</span>
        </div>
        <span className={`font-mono px-2 py-0.5 rounded-sm border text-[11px] font-bold ${diagColor}`}>
          {diagQuick}
        </span>
      </div>

      {/* Center Values Strip with Severity colors */}
      <div className="flex items-center gap-3 font-mono text-[11px]">
        {/* pH */}
        <div className="flex items-baseline gap-1">
          <span className="text-zinc-500">pH:</span>
          <span className={`font-bold ${phStyle.color}`}>{monitored.ph.toFixed(2)}</span>
        </div>

        {/* PaCO2 */}
        <div className="flex items-baseline gap-1">
          <span className="text-zinc-500">PaCO₂:</span>
          <span className={`font-bold ${paco2Style.color}`}>{monitored.paco2}</span>
        </div>

        {/* PaO2 */}
        <div className="flex items-baseline gap-1">
          <span className="text-zinc-500">PaO₂:</span>
          <span className={`font-bold ${pao2Style.color}`}>{monitored.pao2}</span>
        </div>

        {/* HCO3 */}
        <div className="flex items-baseline gap-1">
          <span className="text-zinc-500">HCO₃⁻:</span>
          <span className={`font-bold ${hco3Style.color}`}>{monitored.hco3}</span>
        </div>

        {/* SpO2 */}
        <div className="flex items-baseline gap-1">
          <span className="text-zinc-500">SpO₂:</span>
          <span className={`font-bold ${spo2Style.color}`}>{monitored.spo2}%</span>
        </div>

        {/* P/F Ratio */}
        <div className="flex items-baseline gap-1">
          <span className="text-zinc-500">P/F:</span>
          <span className={`font-bold ${pfStyle.color}`}>{monitored.pfRatio}</span>
        </div>
      </div>

      {/* Right Open Action */}
      <div className="flex items-center gap-1 text-[11px] font-mono text-cyan-400 hover:text-cyan-300">
        <span>Ver Laudo</span>
        <ChevronRight className="w-3.5 h-3.5" />
      </div>
    </div>
  );
};
