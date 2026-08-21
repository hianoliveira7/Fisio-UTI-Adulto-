import React from 'react';
import { MonitoredData, PatientParameters } from '../../types/ventilation';
import {
  Activity,
  Gauge,
  Zap,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Wind,
  Compass,
  FileText,
  ShieldCheck,
  Flame,
} from 'lucide-react';
import { audioEngine } from '../../services/audioEngine';

interface MonitorPanelProps {
  monitored: MonitoredData;
  patient: PatientParameters;
  onOpenGasometry: () => void;
}

export const MonitorPanel: React.FC<MonitorPanelProps> = ({
  monitored,
  patient,
  onOpenGasometry,
}) => {
  // Driving Pressure Severity
  const dpValue = monitored.isPlateauMeasured ? monitored.drivingPressure : null;
  let dpBadge = { text: 'Protegido (≤15)', color: 'text-emerald-400', bg: 'bg-emerald-950/40 border-emerald-500/40' };
  if (dpValue !== null) {
    if (dpValue > 18) {
      dpBadge = { text: 'Crítica (>18)', color: 'text-rose-400 font-extrabold', bg: 'bg-rose-950/70 border-rose-500/70 animate-pulse' };
    } else if (dpValue > 15) {
      dpBadge = { text: 'Alerta (>15)', color: 'text-amber-400 font-bold', bg: 'bg-amber-950/50 border-amber-500/50' };
    }
  }

  // Mechanical Power Severity (< 17 J/min is safe)
  const mpValue = monitored.mechanicalPower;
  let mpBadge = { text: 'Seguro (<17)', color: 'text-emerald-400', bg: 'bg-emerald-950/40 border-emerald-500/40' };
  if (mpValue > 22) {
    mpBadge = { text: 'Risco VILI (>22)', color: 'text-rose-400 font-extrabold', bg: 'bg-rose-950/70 border-rose-500/70' };
  } else if (mpValue > 17) {
    mpBadge = { text: 'Atenção (>17)', color: 'text-amber-400 font-bold', bg: 'bg-amber-950/50 border-amber-500/50' };
  }

  // Vt/kg IBW status (4 - 8 mL/kg is lung protective)
  const vtKg = monitored.vtPerKgIBW;
  let vtBadgeColor = 'text-emerald-400';
  if (vtKg > 8) {
    vtBadgeColor = 'text-rose-400 font-bold';
  } else if (vtKg < 4) {
    vtBadgeColor = 'text-amber-400 font-bold';
  }

  // Driving Pressure progress bar percentage (0 to 25 cmH2O range)
  const dpBarPercent = dpValue !== null ? Math.min(100, Math.max(0, (dpValue / 25) * 100)) : 48;

  return (
    <div className="flex flex-col h-full bg-[#0a0a0e] rounded-2xl border border-zinc-800/90 shadow-2xl overflow-hidden select-none p-2.5 gap-2">
      {/* Top Header */}
      <div className="px-2.5 py-1.5 bg-[#0e0f14] rounded-xl border border-zinc-800 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <div className="p-1 rounded-md bg-cyan-950/80 border border-cyan-800/60 text-cyan-400">
            <Activity className="w-3.5 h-3.5" />
          </div>
          <span className="text-[11px] font-display font-bold text-zinc-100 uppercase tracking-wider">
            MONITORIZAÇÃO & MECÂNICA
          </span>
        </div>

        <button
          onClick={() => {
            audioEngine.playClick(900);
            onOpenGasometry();
          }}
          className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-950/60 hover:bg-purple-900/80 text-purple-300 border border-purple-800/60 text-[9.5px] font-mono font-bold transition-all cursor-pointer shadow-sm"
          title="Abrir laudo completo de gasometria arterial"
        >
          <FileText className="w-3 h-3 text-purple-400" />
          <span>GASOMETRIA</span>
        </button>
      </div>

      {/* ROW 1: PRIMARY PRESSURES (PIP, Pplat, Pmean) */}
      <div className="grid grid-cols-3 gap-1.5 shrink-0">
        <div className="bg-[#0e0f14] rounded-xl p-2 border border-zinc-800/80 flex flex-col justify-between hover:border-cyan-800/50 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-[9.5px] font-display font-bold text-cyan-400 uppercase">P. PICO</span>
            <span className="text-[7.5px] text-zinc-500 font-mono">cmH₂O</span>
          </div>
          <span className="text-xl sm:text-2xl font-bold font-mono text-cyan-300 my-0.5">
            {monitored.peakPressure.toFixed(0)}
          </span>
          <span className="text-[7.5px] text-zinc-500 font-mono">PIP Máx</span>
        </div>

        <div className="bg-[#0e0f14] rounded-xl p-2 border border-zinc-800/80 flex flex-col justify-between hover:border-cyan-800/50 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-[9.5px] font-display font-bold text-cyan-400 uppercase">P. PLATÔ</span>
            <span className="text-[7.5px] text-zinc-500 font-mono">cmH₂O</span>
          </div>
          <span className={`text-xl sm:text-2xl font-bold font-mono my-0.5 ${monitored.isPlateauMeasured && monitored.plateauPressure > 30 ? 'text-rose-400' : 'text-cyan-300'}`}>
            {monitored.isPlateauMeasured ? monitored.plateauPressure.toFixed(0) : '--'}
          </span>
          <span className="text-[7.5px] text-zinc-500 font-mono">Pplat (Pausa)</span>
        </div>

        <div className="bg-[#0e0f14] rounded-xl p-2 border border-zinc-800/80 flex flex-col justify-between hover:border-zinc-700 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-[9.5px] font-display font-bold text-zinc-400 uppercase">P. MÉDIA</span>
            <span className="text-[7.5px] text-zinc-500 font-mono">cmH₂O</span>
          </div>
          <span className="text-xl sm:text-2xl font-bold font-mono text-zinc-200 my-0.5">
            {monitored.meanPressure.toFixed(1)}
          </span>
          <span className="text-[7.5px] text-zinc-500 font-mono">Pmean</span>
        </div>
      </div>

      {/* ROW 2: VOLUMES & FREQUENCY (Vte, VE, FR Total) */}
      <div className="grid grid-cols-3 gap-1.5 shrink-0">
        <div className="bg-[#0e0f14] rounded-xl p-2 border border-zinc-800/80 flex flex-col justify-between hover:border-orange-800/50 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-[9.5px] font-display font-bold text-orange-400 uppercase">Vᴛ EXP</span>
            <span className="text-[7.5px] text-orange-400/80 font-mono">mL</span>
          </div>
          <span className="text-xl sm:text-2xl font-bold font-mono text-orange-300 my-0.5">
            {monitored.vte}
          </span>
          <span className={`text-[8px] font-mono ${vtBadgeColor}`}>
            {monitored.vtPerKgIBW.toFixed(1)} mL/kg
          </span>
        </div>

        <div className="bg-[#0e0f14] rounded-xl p-2 border border-zinc-800/80 flex flex-col justify-between hover:border-orange-800/50 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-[9.5px] font-display font-bold text-orange-400 uppercase">V̇E MINUTO</span>
            <span className="text-[7.5px] text-orange-400/80 font-mono">L/min</span>
          </div>
          <span className="text-xl sm:text-2xl font-bold font-mono text-orange-300 my-0.5">
            {monitored.minuteVolume.toFixed(1)}
          </span>
          <span className="text-[7.5px] text-zinc-500 font-mono">Vent. Minuto</span>
        </div>

        <div className="bg-[#0e0f14] rounded-xl p-2 border border-zinc-800/80 flex flex-col justify-between hover:border-emerald-800/50 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-[9.5px] font-display font-bold text-emerald-400 uppercase">FR TOTAL</span>
            <span className="text-[7.5px] text-emerald-400/80 font-mono">rpm</span>
          </div>
          <span className="text-xl sm:text-2xl font-bold font-mono text-emerald-300 my-0.5">
            {monitored.totalRate}
          </span>
          <span className="text-[7.5px] text-zinc-500 font-mono">I:E {monitored.ieRatioString}</span>
        </div>
      </div>

      {/* FULL EXTENDED MECÂNICA PULMONAR & BIOMECÂNICA CARD (Stretches to fill 100% height) */}
      <div className="flex-1 min-h-0 bg-[#0e0f16] rounded-xl p-2.5 border border-purple-900/60 shadow-lg flex flex-col justify-between gap-2 overflow-y-auto">
        {/* Header Mecânica */}
        <div className="flex items-center justify-between pb-1.5 border-b border-purple-900/40 shrink-0">
          <div className="flex items-center gap-1.5">
            <Gauge className="w-3.5 h-3.5 text-purple-400" />
            <span className="text-[11px] font-display font-bold text-purple-200 uppercase tracking-wider">
              MECÂNICA & BIOMECÂNICA
            </span>
          </div>
          <div className="flex items-center gap-1 text-[8.5px] font-mono text-zinc-400">
            <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
            <span>CALCULADA</span>
          </div>
        </div>

        {/* Primary Biomechanical Metrics: Cst, Raw, Driving Pressure */}
        <div className="grid grid-cols-3 gap-1.5">
          {/* Complacência Estática */}
          <div className="bg-[#07080e] p-2 rounded-lg border border-purple-800/40 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-display font-bold text-purple-300 uppercase">Cst (ESTÁTICA)</span>
              <span className="text-[7px] text-zinc-500 font-mono">mL/cmH₂O</span>
            </div>
            <span className="text-lg sm:text-xl font-bold font-mono text-purple-200 mt-0.5">
              {monitored.isPlateauMeasured ? monitored.staticCompliance : '--'}
            </span>
            <span className="text-[7.5px] text-zinc-500 font-mono">Ref: 50–80</span>
          </div>

          {/* Resistência das Vias Aéreas */}
          <div className="bg-[#07080e] p-2 rounded-lg border border-purple-800/40 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-display font-bold text-purple-300 uppercase">RAW (RESIST.)</span>
              <span className="text-[7px] text-zinc-500 font-mono">cmH₂O/L/s</span>
            </div>
            <span className={`text-lg sm:text-xl font-bold font-mono mt-0.5 ${monitored.isPlateauMeasured && monitored.airwayResistance > 15 ? 'text-amber-300' : 'text-purple-200'}`}>
              {monitored.isPlateauMeasured ? monitored.airwayResistance : '--'}
            </span>
            <span className="text-[7.5px] text-zinc-500 font-mono">Ref: &lt; 10–12</span>
          </div>

          {/* Driving Pressure */}
          <div className={`p-2 rounded-lg border flex flex-col justify-between ${dpBadge.bg}`}>
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-display font-bold uppercase text-zinc-300">ΔP (DRIVING)</span>
              <span className="text-[7px] text-zinc-400 font-mono">cmH₂O</span>
            </div>
            <span className={`text-lg sm:text-xl font-bold font-mono mt-0.5 ${dpBadge.color}`}>
              {monitored.isPlateauMeasured ? monitored.drivingPressure.toFixed(0) : '--'}
            </span>
            <span className="text-[7.5px] font-mono text-zinc-400">Meta ≤ 15</span>
          </div>
        </div>

        {/* Secondary Biomechanics Grid: Cdyn, Auto-PEEP, PEEP Total, Time Constant */}
        <div className="grid grid-cols-4 gap-1 text-center">
          <div className="bg-[#07080e] p-1.5 rounded-lg border border-zinc-800">
            <span className="text-[8.5px] text-zinc-400 block font-mono font-semibold">C. DIN</span>
            <span className="text-xs sm:text-sm font-bold font-mono text-zinc-200 mt-0.5 block">
              {monitored.dynamicCompliance.toFixed(0)}
            </span>
            <span className="text-[6.5px] text-zinc-500 font-mono">mL/cmH₂O</span>
          </div>

          <div className="bg-[#07080e] p-1.5 rounded-lg border border-zinc-800">
            <span className="text-[8.5px] text-zinc-400 block font-mono font-semibold">AUTO-PEEP</span>
            <span className={`text-xs sm:text-sm font-bold font-mono mt-0.5 block ${monitored.autoPeep > 2 ? 'text-amber-400' : 'text-zinc-200'}`}>
              {monitored.autoPeep.toFixed(1)}
            </span>
            <span className="text-[6.5px] text-zinc-500 font-mono">cmH₂O</span>
          </div>

          <div className="bg-[#07080e] p-1.5 rounded-lg border border-zinc-800">
            <span className="text-[8.5px] text-zinc-400 block font-mono font-semibold">PEEP TOT</span>
            <span className="text-xs sm:text-sm font-bold font-mono text-cyan-300 mt-0.5 block">
              {monitored.peepTotal.toFixed(0)}
            </span>
            <span className="text-[6.5px] text-zinc-500 font-mono">cmH₂O</span>
          </div>

          <div className="bg-[#07080e] p-1.5 rounded-lg border border-zinc-800">
            <span className="text-[8.5px] text-zinc-400 block font-mono font-semibold">τ (TAU)</span>
            <span className="text-xs sm:text-sm font-bold font-mono text-zinc-200 mt-0.5 block">
              {monitored.timeConstant.toFixed(2)}s
            </span>
            <span className="text-[6.5px] text-zinc-500 font-mono">Const. Exp</span>
          </div>
        </div>

        {/* Tertiary Indices: Mechanical Power & Tobin Index */}
        <div className="grid grid-cols-2 gap-1.5">
          {/* Mechanical Power */}
          <div className={`p-2 rounded-lg border flex items-center justify-between ${mpBadge.bg}`}>
            <div className="flex flex-col">
              <span className="text-[8.5px] font-display font-bold text-zinc-300 uppercase">
                POTÊNCIA MECÂNICA
              </span>
              <span className="text-[7px] text-zinc-400 font-mono">Mechanical Power</span>
            </div>
            <div className="text-right">
              <span className={`text-sm sm:text-base font-mono font-bold ${mpBadge.color}`}>
                {monitored.mechanicalPower.toFixed(1)} <span className="text-[8px] font-normal text-zinc-400">J/min</span>
              </span>
              <span className="text-[7px] text-zinc-400 font-mono block">Limite: &lt; 17</span>
            </div>
          </div>

          {/* Tobin Index / RSBI */}
          <div className="bg-[#07080e] p-2 rounded-lg border border-zinc-800 flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-[8.5px] font-display font-bold text-zinc-300 uppercase">
                ÍNDICE DE TOBIN (RSBI)
              </span>
              <span className="text-[7px] text-zinc-400 font-mono">f / Vt (L) Desmame</span>
            </div>
            <div className="text-right">
              <span className={`text-sm sm:text-base font-mono font-bold ${monitored.rapidShallowBreathingIndex > 105 ? 'text-amber-400' : 'text-emerald-400'}`}>
                {monitored.rapidShallowBreathingIndex} <span className="text-[8px] font-normal text-zinc-400">rpm/L</span>
              </span>
              <span className="text-[7px] text-zinc-400 font-mono block">Meta: &lt; 105</span>
            </div>
          </div>
        </div>

        {/* VENTILATION SAFETY & BIOMECHANICAL PROTECTION BAR (Fills the lower right corner perfectly) */}
        <div className="bg-[#07080e] p-2 rounded-lg border border-zinc-800 space-y-1.5">
          <div className="flex items-center justify-between text-[9px] font-mono">
            <span className="text-zinc-400 font-semibold flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-cyan-400" />
              Barômetro de Proteção Alveolar (ΔP)
            </span>
            <span className={`font-bold ${dpBadge.color}`}>{dpBadge.text}</span>
          </div>

          {/* Visual Gauge Bar */}
          <div className="w-full h-2 rounded-full bg-zinc-900 overflow-hidden flex relative border border-zinc-700/60">
            {/* Safe zone: 0 - 15 cmH2O (60% width) */}
            <div className="w-[60%] h-full bg-emerald-950/80 border-r border-emerald-500/50" />
            {/* Alert zone: 15 - 18 cmH2O (12% width) */}
            <div className="w-[12%] h-full bg-amber-950/80 border-r border-amber-500/50" />
            {/* Critical zone: > 18 cmH2O (28% width) */}
            <div className="flex-1 h-full bg-rose-950/80" />

            {/* Current Driving Pressure Needle Marker */}
            <div
              className="absolute top-0 bottom-0 w-1 bg-white shadow-[0_0_8px_#ffffff] rounded-full transition-all duration-300"
              style={{ left: `${dpBarPercent}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[7.5px] font-mono text-zinc-500 pt-0.5">
            <span>0 cmH₂O</span>
            <span className="text-emerald-400 font-bold">Meta ≤ 15</span>
            <span className="text-amber-400">18</span>
            <span className="text-rose-400">25+ cmH₂O</span>
          </div>
        </div>
      </div>
    </div>
  );
};
