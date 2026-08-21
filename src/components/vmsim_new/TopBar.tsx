import React from 'react';
import { VentilationMode, PatientParameters, AlarmItem } from '../../types/ventilation';
import {
  Bell,
  Volume2,
  VolumeX,
  User,
  Activity,
  ShieldCheck,
  Menu,
  Clock,
  ArrowLeft,
} from 'lucide-react';

interface TopBarProps {
  mode: VentilationMode;
  patient: PatientParameters;
  activeAlarms: AlarmItem[];
  simulationTimeSeconds: number;
  onOpenPatientConfig: () => void;
  onOpenAlarmsModal: () => void;
  onOpenAudioSettings: () => void;
  onOpenMenu?: () => void;
  onBack?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  mode,
  patient,
  activeAlarms,
  simulationTimeSeconds,
  onOpenPatientConfig,
  onOpenAlarmsModal,
  onOpenAudioSettings,
  onOpenMenu,
  onBack,
}) => {
  const formatTime = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600).toString().padStart(2, '0');
    const mins = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, '0');
    const secs = (totalSeconds % 60).toString().padStart(2, '0');
    return `${hrs}:${mins}:${secs}`;
  };

  const topAlarm = activeAlarms.length > 0 ? activeAlarms[0] : null;

  return (
    <header className="bg-[#050508] border-b border-zinc-800/90 px-4 py-2 flex items-center justify-between select-none shrink-0 shadow-lg">
      {/* Left: Back Button + Brand & Mode */}
      <div className="flex items-center gap-3">
        {onBack && (
          <button
            onClick={onBack}
            className="p-1.5 rounded-lg bg-zinc-900/80 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-700/50 transition-all flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            title="Voltar ao Painel Principal"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Voltar</span>
          </button>
        )}

        <div className="flex flex-col">
          <span className="font-display font-black text-cyan-400 tracking-wider text-sm leading-none">
            VM - FISIO
          </span>
          <span className="font-mono text-[9px] text-zinc-400 tracking-widest uppercase">
            SIMULADOR
          </span>
        </div>

        <div className="h-6 w-px bg-zinc-800 mx-1" />

        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-mono text-zinc-400 uppercase">MODO</span>
          <span className="px-2.5 py-1 rounded-lg bg-cyan-950/80 text-cyan-300 border border-cyan-500/60 font-mono font-black text-xs tracking-wider shadow-sm">
            {mode.replace('_', '-')}
          </span>
        </div>
      </div>

      {/* Center Status: Patient & Ventilation Status & Audio & Alarms & Time */}
      <div className="flex items-center gap-6">
        {/* Patient */}
        <button
          onClick={onOpenPatientConfig}
          className="hidden md:flex items-center gap-2 hover:bg-zinc-800/50 px-2 py-1 rounded-lg transition-all cursor-pointer"
        >
          <User className="w-4 h-4 text-cyan-400" />
          <div className="flex flex-col text-left">
            <span className="text-[10px] font-mono text-zinc-400 leading-tight">PACIENTE</span>
            <span className="text-xs font-display font-bold text-zinc-200 truncate max-w-[120px]">
              {patient.gender === 'male' ? 'Homem' : 'Mulher'}, {patient.heightCm}cm
            </span>
          </div>
        </button>

        <div className="hidden md:block h-5 w-px bg-zinc-800" />

        {/* Audio Volume */}
        <button
          onClick={onOpenAudioSettings}
          className="hidden sm:flex items-center gap-2 hover:bg-zinc-800/50 px-2 py-1 rounded-lg transition-all cursor-pointer"
        >
          <Volume2 className="w-4 h-4 text-cyan-400" />
          <div className="flex flex-col text-left">
            <span className="text-[10px] font-mono text-zinc-400 leading-tight">SOM</span>
            <span className="text-xs font-display font-bold text-zinc-200">Ligado</span>
          </div>
        </button>

        <div className="hidden sm:block h-5 w-px bg-zinc-800" />

        {/* Alarms Count */}
        <button
          onClick={onOpenAlarmsModal}
          className="flex items-center gap-2 hover:bg-zinc-800/50 px-2 py-1 rounded-lg transition-all cursor-pointer"
        >
          <Bell className="w-4 h-4 text-cyan-400" />
          <div className="flex flex-col text-left">
            <span className="text-[10px] font-mono text-zinc-400 leading-tight">ALARMES</span>
            <span className="text-xs font-display font-bold text-zinc-200">
              {activeAlarms.length} ativos
            </span>
          </div>
        </button>

        <div className="h-5 w-px bg-zinc-800" />

        {/* Time Elapsed */}
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-cyan-400" />
          <div className="flex flex-col text-left">
            <span className="text-[10px] font-mono text-zinc-400 leading-tight">TEMPO</span>
            <span className="text-xs font-mono font-bold text-zinc-200">
              {formatTime(simulationTimeSeconds)}
            </span>
          </div>
        </div>
      </div>

      {/* Right: Hamburger Menu */}
      <div className="flex items-center gap-2">
        <button
          onClick={onOpenMenu}
          className="p-2 rounded-xl bg-[#0f1018] hover:bg-[#181a26] text-zinc-300 border border-zinc-800 transition-all cursor-pointer"
          title="Menu"
        >
          <Menu className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
