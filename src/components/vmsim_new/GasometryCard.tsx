import React from 'react';
import { MonitoredData, PatientParameters } from '../../types/ventilation';
import { audioEngine } from '../../services/audioEngine';
import {
  HeartPulse,
  AlertTriangle,
  CheckCircle2,
  FileText,
  ShieldAlert,
} from 'lucide-react';

interface GasometryCardProps {
  monitored: MonitoredData;
  patient: PatientParameters;
  onOpenModal: () => void;
}

export const getGasometrySeverity = (
  param: 'ph' | 'paco2' | 'pao2' | 'hco3' | 'spo2' | 'be' | 'pf',
  value: number
): { color: string; bg: string; border: string; level: 'normal' | 'moderate' | 'high' | 'critical' } => {
  switch (param) {
    case 'ph':
      if (value >= 7.35 && value <= 7.45) {
        return { color: 'text-emerald-400 font-bold', bg: 'bg-emerald-950/20', border: 'border-emerald-500/30', level: 'normal' };
      }
      if (value < 7.25 || value > 7.55) {
        return { color: 'text-rose-400 font-extrabold', bg: 'bg-rose-950/40', border: 'border-rose-500/70', level: 'critical' };
      }
      if (value < 7.30 || value > 7.50) {
        return { color: 'text-rose-400 font-bold', bg: 'bg-rose-950/30', border: 'border-rose-500/50', level: 'high' };
      }
      return { color: 'text-amber-400 font-bold', bg: 'bg-amber-950/25', border: 'border-amber-500/40', level: 'moderate' };

    case 'paco2':
      if (value >= 35 && value <= 45) {
        return { color: 'text-emerald-400 font-bold', bg: 'bg-emerald-950/20', border: 'border-emerald-500/30', level: 'normal' };
      }
      if (value > 60 || value < 25) {
        return { color: 'text-rose-400 font-extrabold', bg: 'bg-rose-950/40', border: 'border-rose-500/70', level: 'critical' };
      }
      if (value > 50 || value < 30) {
        return { color: 'text-rose-400 font-bold', bg: 'bg-rose-950/30', border: 'border-rose-500/50', level: 'high' };
      }
      return { color: 'text-amber-400 font-bold', bg: 'bg-amber-950/25', border: 'border-amber-500/40', level: 'moderate' };

    case 'pao2':
      if (value >= 80 && value <= 100) {
        return { color: 'text-emerald-400 font-bold', bg: 'bg-emerald-950/20', border: 'border-emerald-500/30', level: 'normal' };
      }
      if (value < 60) {
        return { color: 'text-rose-400 font-extrabold', bg: 'bg-rose-950/40', border: 'border-rose-500/70', level: 'critical' };
      }
      if (value < 70 || value > 120) {
        return { color: 'text-amber-400 font-bold', bg: 'bg-amber-950/25', border: 'border-amber-500/40', level: 'moderate' };
      }
      return { color: 'text-emerald-400 font-bold', bg: 'bg-emerald-950/20', border: 'border-emerald-500/30', level: 'normal' };

    case 'hco3':
      if (value >= 22 && value <= 26) {
        return { color: 'text-emerald-400 font-bold', bg: 'bg-emerald-950/20', border: 'border-emerald-500/30', level: 'normal' };
      }
      if (value < 16 || value > 32) {
        return { color: 'text-rose-400 font-extrabold', bg: 'bg-rose-950/40', border: 'border-rose-500/70', level: 'critical' };
      }
      return { color: 'text-amber-400 font-bold', bg: 'bg-amber-950/25', border: 'border-amber-500/40', level: 'moderate' };

    case 'spo2':
      if (value >= 94) {
        return { color: 'text-emerald-400 font-bold', bg: 'bg-emerald-950/20', border: 'border-emerald-500/30', level: 'normal' };
      }
      if (value < 88) {
        return { color: 'text-rose-400 font-extrabold', bg: 'bg-rose-950/40', border: 'border-rose-500/70', level: 'critical' };
      }
      if (value < 92) {
        return { color: 'text-rose-400 font-bold', bg: 'bg-rose-950/30', border: 'border-rose-500/50', level: 'high' };
      }
      return { color: 'text-amber-400 font-bold', bg: 'bg-amber-950/25', border: 'border-amber-500/40', level: 'moderate' };

    case 'be':
      if (value >= -2 && value <= 2) {
        return { color: 'text-emerald-400 font-bold', bg: 'bg-emerald-950/20', border: 'border-emerald-500/30', level: 'normal' };
      }
      if (value < -5 || value > 5) {
        return { color: 'text-rose-400 font-bold', bg: 'bg-rose-950/30', border: 'border-rose-500/50', level: 'high' };
      }
      return { color: 'text-amber-400 font-bold', bg: 'bg-amber-950/25', border: 'border-amber-500/40', level: 'moderate' };

    case 'pf':
      if (value >= 300) {
        return { color: 'text-emerald-400 font-bold', bg: 'bg-emerald-950/20', border: 'border-emerald-500/30', level: 'normal' };
      }
      if (value < 100) {
        return { color: 'text-rose-400 font-extrabold', bg: 'bg-rose-950/40', border: 'border-rose-500/70', level: 'critical' };
      }
      if (value < 200) {
        return { color: 'text-rose-400 font-bold', bg: 'bg-rose-950/30', border: 'border-rose-500/50', level: 'high' };
      }
      return { color: 'text-amber-400 font-bold', bg: 'bg-amber-950/25', border: 'border-amber-500/40', level: 'moderate' };

    default:
      return { color: 'text-white font-bold', bg: 'bg-zinc-900', border: 'border-zinc-800', level: 'normal' };
  }
};

export const GasometryCard: React.FC<GasometryCardProps> = ({
  monitored,
  patient,
  onOpenModal,
}) => {
  const phStyle = getGasometrySeverity('ph', monitored.ph);
  const paco2Style = getGasometrySeverity('paco2', monitored.paco2);
  const pao2Style = getGasometrySeverity('pao2', monitored.pao2);
  const hco3Style = getGasometrySeverity('hco3', monitored.hco3);
  const spo2Style = getGasometrySeverity('spo2', monitored.spo2);
  const beStyle = getGasometrySeverity('be', monitored.baseExcess);
  const pfStyle = getGasometrySeverity('pf', monitored.pfRatio);

  // General Status Summary
  const isAnyCritical = [phStyle, paco2Style, pao2Style, hco3Style, spo2Style, pfStyle].some(
    (s) => s.level === 'critical' || s.level === 'high'
  );
  const isAnyModerate = [phStyle, paco2Style, pao2Style, hco3Style, spo2Style, pfStyle].some(
    (s) => s.level === 'moderate'
  );

  let overallBadge = {
    text: 'Equilibrada',
    bg: 'bg-emerald-950/80 text-emerald-300 border-emerald-600/60',
    icon: CheckCircle2,
  };

  if (isAnyCritical) {
    overallBadge = {
      text: 'Alteração Crítica',
      bg: 'bg-rose-950/90 text-rose-300 border-rose-500 animate-pulse',
      icon: ShieldAlert,
    };
  } else if (isAnyModerate) {
    overallBadge = {
      text: 'Em Alerta',
      bg: 'bg-amber-950/80 text-amber-300 border-amber-500/60',
      icon: AlertTriangle,
    };
  }

  const BadgeIcon = overallBadge.icon;

  return (
    <div className="bg-[#0a0a0e] rounded-xl border border-zinc-800/90 shadow-lg overflow-hidden flex flex-col h-full select-none justify-between p-2">
      {/* Header with Title, Status & Laudo Button */}
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-zinc-800/70 shrink-0">
        <div className="flex items-center gap-1.5">
          <HeartPulse className="w-3.5 h-3.5 text-rose-400" />
          <span className="text-[11px] font-display font-bold text-cyan-400 uppercase tracking-wider">
            GASOMETRIA ARTERIAL
          </span>
          <div className={`text-[9px] font-mono px-1.5 py-0.2 rounded-full border flex items-center gap-1 font-bold ${overallBadge.bg}`}>
            <BadgeIcon className="w-2.5 h-2.5" />
            <span>{overallBadge.text}</span>
          </div>
        </div>

        <button
          onClick={() => {
            audioEngine.playClick(900);
            onOpenModal();
          }}
          className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#141622] hover:bg-[#1d2133] text-cyan-300 font-mono text-[10px] font-bold border border-cyan-800/60 hover:border-cyan-400 transition-all cursor-pointer shadow-sm"
        >
          <FileText className="w-3 h-3 text-cyan-400" />
          <span>LAUDO COMPLETO</span>
        </button>
      </div>

      {/* Main Parameters Grid - Fitted & Compact */}
      <div className="grid grid-cols-6 gap-1.5 my-1 text-center items-center flex-1">
        {/* pH */}
        <div className={`p-1 rounded-md border flex flex-col justify-center transition-all ${phStyle.bg} ${phStyle.border}`}>
          <span className="text-[9px] text-zinc-400 font-mono font-semibold">pH</span>
          <span className={`text-xs sm:text-sm font-mono leading-tight ${phStyle.color}`}>{monitored.ph.toFixed(2)}</span>
          <span className="text-[7.5px] text-zinc-500 font-mono">7.35-7.45</span>
        </div>

        {/* PaCO2 */}
        <div className={`p-1 rounded-md border flex flex-col justify-center transition-all ${paco2Style.bg} ${paco2Style.border}`}>
          <span className="text-[9px] text-zinc-400 font-mono font-semibold">PaCO₂</span>
          <span className={`text-xs sm:text-sm font-mono leading-tight ${paco2Style.color}`}>{monitored.paco2}</span>
          <span className="text-[7.5px] text-zinc-500 font-mono">35-45</span>
        </div>

        {/* PaO2 */}
        <div className={`p-1 rounded-md border flex flex-col justify-center transition-all ${pao2Style.bg} ${pao2Style.border}`}>
          <span className="text-[9px] text-zinc-400 font-mono font-semibold">PaO₂</span>
          <span className={`text-xs sm:text-sm font-mono leading-tight ${pao2Style.color}`}>{monitored.pao2}</span>
          <span className="text-[7.5px] text-zinc-500 font-mono">80-100</span>
        </div>

        {/* HCO3 */}
        <div className={`p-1 rounded-md border flex flex-col justify-center transition-all ${hco3Style.bg} ${hco3Style.border}`}>
          <span className="text-[9px] text-zinc-400 font-mono font-semibold">HCO₃⁻</span>
          <span className={`text-xs sm:text-sm font-mono leading-tight ${hco3Style.color}`}>{monitored.hco3}</span>
          <span className="text-[7.5px] text-zinc-500 font-mono">22-26</span>
        </div>

        {/* SpO2 */}
        <div className={`p-1 rounded-md border flex flex-col justify-center transition-all ${spo2Style.bg} ${spo2Style.border}`}>
          <span className="text-[9px] text-zinc-400 font-mono font-semibold">SpO₂</span>
          <span className={`text-xs sm:text-sm font-mono leading-tight ${spo2Style.color}`}>{monitored.spo2}%</span>
          <span className="text-[7.5px] text-zinc-500 font-mono">≥ 94%</span>
        </div>

        {/* PaO2/FiO2 (P/F Horovitz) */}
        <div className={`p-1 rounded-md border flex flex-col justify-center transition-all ${pfStyle.bg} ${pfStyle.border}`}>
          <span className="text-[9px] text-zinc-400 font-mono font-semibold">P/F</span>
          <span className={`text-xs sm:text-sm font-mono leading-tight ${pfStyle.color}`}>{monitored.pfRatio}</span>
          <span className="text-[7.5px] text-zinc-500 font-mono">&gt; 300</span>
        </div>
      </div>

      {/* Secondary Parameters Bar (BE, FiO2, EtCO2, Gradient) */}
      <div className="flex items-center justify-between px-1.5 py-0.5 bg-[#0d0e14] rounded-md border border-zinc-800/80 text-[9px] font-mono text-zinc-400 shrink-0">
        <div className="flex items-center gap-1">
          <span>BE:</span>
          <span className={`font-bold ${beStyle.color}`}>
            {monitored.baseExcess > 0 ? `+${monitored.baseExcess.toFixed(1)}` : monitored.baseExcess.toFixed(1)}
          </span>
        </div>

        <div className="h-3 w-px bg-zinc-800" />

        <div className="flex items-center gap-1">
          <span>EtCO₂:</span>
          <span className={`font-bold ${monitored.etco2 > 45 || monitored.etco2 < 30 ? 'text-amber-400' : 'text-emerald-400'}`}>
            {monitored.etco2} mmHg
          </span>
        </div>

        <div className="h-3 w-px bg-zinc-800" />

        <div className="flex items-center gap-1">
          <span>(A-a)DO₂:</span>
          <span className="font-bold text-zinc-200">
            {monitored.aaGradient} mmHg
          </span>
        </div>

        <div className="h-3 w-px bg-zinc-800" />

        <div className="flex items-center gap-1.5 text-[8.5px]">
          <span className="text-emerald-400">● Normal</span>
          <span className="text-amber-400">● Alerta</span>
          <span className="text-rose-400">● Crítico</span>
        </div>
      </div>
    </div>
  );
};
