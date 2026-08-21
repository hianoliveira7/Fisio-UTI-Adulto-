import React from 'react';
import { PatientParameters, MonitoredData } from '../../types/ventilation';
import { Activity, Droplets, Heart, AlertTriangle, ShieldCheck, Zap } from 'lucide-react';

interface LungVisualizerProps {
  monitored: MonitoredData;
  patient: PatientParameters;
}

export const LungVisualizer: React.FC<LungVisualizerProps> = ({ monitored, patient }) => {
  const spo2 = monitored.spo2 ?? 98;
  const pao2 = monitored.pao2 ?? 95;
  const pfRatio = monitored.pfRatio ?? 350;

  // SpO2 Classification and Dynamic Colors
  // Normal: >= 94% (Verde)
  // Alerta Leve / Amarelo: 90% - 93% (Hipoxemia leve/moderada)
  // Grave / Vermelho: < 90% (Hipoxemia grave / cianose / risco crítico)
  let spo2Theme: {
    status: string;
    textColor: string;
    bgColor: string;
    borderColor: string;
    glowColor: string;
    ringColor: string;
    badgeBg: string;
    iconColor: string;
    pulseSpeed: string;
    severity: 'normal' | 'moderate' | 'high' | 'critical';
  } = {
    status: 'Normoxemia (Normal)',
    textColor: 'text-emerald-400',
    bgColor: 'bg-emerald-950/40',
    borderColor: 'border-emerald-500/40',
    glowColor: 'bg-emerald-500/20',
    ringColor: 'stroke-emerald-400',
    badgeBg: 'bg-emerald-900/60 text-emerald-300 border-emerald-600/50',
    iconColor: 'text-emerald-400',
    pulseSpeed: 'animate-pulse',
    severity: 'normal',
  };

  if (spo2 < 85) {
    spo2Theme = {
      status: 'Hipoxemia Grave Crítica',
      textColor: 'text-rose-500 font-extrabold',
      bgColor: 'bg-rose-950/60 animate-pulse',
      borderColor: 'border-rose-600/80 shadow-[0_0_20px_rgba(225,29,72,0.4)]',
      glowColor: 'bg-rose-600/30',
      ringColor: 'stroke-rose-500',
      badgeBg: 'bg-rose-900/90 text-rose-200 border-rose-500 animate-bounce',
      iconColor: 'text-rose-400',
      pulseSpeed: 'animate-ping',
      severity: 'critical',
    };
  } else if (spo2 < 90) {
    spo2Theme = {
      status: 'Hipoxemia Grave (< 90%)',
      textColor: 'text-rose-400 font-bold',
      bgColor: 'bg-rose-950/40',
      borderColor: 'border-rose-500/60 shadow-[0_0_15px_rgba(244,63,94,0.25)]',
      glowColor: 'bg-rose-500/20',
      ringColor: 'stroke-rose-400',
      badgeBg: 'bg-rose-900/70 text-rose-300 border-rose-500/60',
      iconColor: 'text-rose-400',
      pulseSpeed: 'animate-pulse',
      severity: 'high',
    };
  } else if (spo2 < 94) {
    spo2Theme = {
      status: 'Alerta: Hipoxemia Leve/Mod',
      textColor: 'text-amber-400 font-bold',
      bgColor: 'bg-amber-950/40',
      borderColor: 'border-amber-500/50 shadow-[0_0_12px_rgba(245,158,11,0.2)]',
      glowColor: 'bg-amber-500/20',
      ringColor: 'stroke-amber-400',
      badgeBg: 'bg-amber-900/60 text-amber-300 border-amber-500/60',
      iconColor: 'text-amber-400',
      pulseSpeed: 'animate-pulse',
      severity: 'moderate',
    };
  }

  // Calculate circular SVG progress for SpO2 (0 - 100)
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.min(Math.max(spo2, 0), 100) / 100) * circumference;

  return (
    <div
      className={`rounded-2xl p-3 border ${spo2Theme.borderColor} ${spo2Theme.bgColor} shadow-xl flex flex-col justify-between relative overflow-hidden transition-all duration-300 h-full select-none`}
    >
      {/* Background Ambient Glow */}
      <div
        className={`absolute -right-6 -bottom-6 w-32 h-32 ${spo2Theme.glowColor} rounded-full blur-2xl pointer-events-none transition-all duration-500`}
      />

      {/* Header */}
      <div className="flex items-center justify-between w-full relative z-10">
        <div className="flex items-center gap-1.5">
          <Droplets className={`w-3.5 h-3.5 ${spo2Theme.iconColor}`} />
          <span className="text-[10px] font-display font-bold text-zinc-300 uppercase tracking-wider">
            OXIMETRIA & SpO₂
          </span>
        </div>
        <span
          className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border ${spo2Theme.badgeBg} transition-all`}
        >
          {spo2Theme.status}
        </span>
      </div>

      {/* Center Ring Gauge Display */}
      <div className="relative flex items-center justify-center my-auto py-1 z-10">
        <div className="relative w-24 h-24 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 96 96">
            {/* Track Circle */}
            <circle
              cx="48"
              cy="48"
              r={radius}
              className="stroke-zinc-800/80"
              strokeWidth="6"
              fill="transparent"
            />
            {/* Value Circle */}
            <circle
              cx="48"
              cy="48"
              r={radius}
              className={`${spo2Theme.ringColor} transition-all duration-500 ease-out`}
              strokeWidth="6"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="transparent"
            />
          </svg>

          {/* Value in Center */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className={`text-3xl font-mono font-black tracking-tighter ${spo2Theme.textColor} leading-none drop-shadow-sm`}>
              {spo2}
            </span>
            <span className="text-[9px] font-mono text-zinc-400 font-bold uppercase mt-0.5">
              % SpO₂
            </span>
          </div>
        </div>

        {/* Side Clinical Indices */}
        <div className="ml-3 flex flex-col justify-center gap-1.5 text-left font-mono">
          <div className="bg-[#0b0c12]/80 border border-zinc-800/80 px-2 py-1 rounded-md">
            <span className="text-[8px] text-zinc-500 uppercase block font-bold">PaO₂ estimada</span>
            <span className={`text-xs font-bold ${pao2 < 60 ? 'text-rose-400' : pao2 < 80 ? 'text-amber-400' : 'text-cyan-300'}`}>
              {Math.round(pao2)} <span className="text-[8px] text-zinc-500 font-normal">mmHg</span>
            </span>
          </div>

          <div className="bg-[#0b0c12]/80 border border-zinc-800/80 px-2 py-1 rounded-md">
            <span className="text-[8px] text-zinc-500 uppercase block font-bold">Relação P/F</span>
            <span className={`text-xs font-bold ${pfRatio < 100 ? 'text-rose-500 font-black' : pfRatio < 200 ? 'text-rose-400' : pfRatio < 300 ? 'text-amber-400' : 'text-emerald-400'}`}>
              {Math.round(pfRatio)} <span className="text-[8px] text-zinc-500 font-normal">Horovitz</span>
            </span>
          </div>
        </div>
      </div>

      {/* Footer / Dynamic Status Advice */}
      <div className="w-full flex items-center justify-between pt-1 border-t border-zinc-800/60 font-mono text-[9px] relative z-10">
        <div className="flex items-center gap-1 text-zinc-400 truncate">
          {spo2 < 90 ? (
            <span className="text-rose-400 font-bold flex items-center gap-1 truncate">
              <AlertTriangle className="w-3 h-3 text-rose-400 shrink-0" />
              Risco de hipóxia celular tecidual
            </span>
          ) : spo2 < 94 ? (
            <span className="text-amber-400 font-semibold flex items-center gap-1 truncate">
              <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0" />
              Abaixo do alvo ideal (94-98%)
            </span>
          ) : (
            <span className="text-emerald-400 font-medium flex items-center gap-1 truncate">
              <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
              Saturação tecidual protetora
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 bg-zinc-950/60 px-1.5 py-0.5 rounded border border-zinc-800 text-zinc-400">
          <span>Alvo:</span>
          <span className="text-zinc-200 font-bold">92-96%</span>
        </div>
      </div>
    </div>
  );
};
