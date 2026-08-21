import React from 'react';
import { VentilationMode, PatientParameters, AlarmItem } from '../../types/ventilation';
import {
  Bell,
  Volume2,
  VolumeX,
  User,
  Activity,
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

  return (
    <header className="bg-[#050508] border-b border-zinc-800/90 px-3 py-1.5 flex items-center justify-between select-none shrink-0 shadow-lg z-30">
      {/* Left: 3-Bars Menu Button + Back Button + Brand & Mode */}
      <div className="flex items-center gap-2">
        {/* 3-Bars Hamburger Menu at Top Left */}
        <button
          onClick={onOpenMenu}
          className="p-1.5 rounded-lg bg-[#0e1018] hover:bg-[#1c1f2e] text-cyan-300 hover:text-white border border-cyan-800/50 hover:border-cyan-500 transition-all cursor-pointer shadow-sm flex items-center gap-1.5 text-xs font-semibold"
          title="Menu de Ajustes & Áudio do Ventilador"
        >
          <Menu className="w-4 h-4 text-cyan-400" />
          <span className="hidden sm:inline font-mono text-[11px] text-zinc-200">MENU</span>
        </button>

        {onBack && (
          <button
            onClick={onBack}
            className="p-1.5 rounded-lg bg-zinc-900/80 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-700/50 transition-all flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            title="Voltar ao Painel Principal"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden md:inline text-[11px]">Voltar</span>
          </button>
        )}

        <div className="h-5 w-px bg-zinc-800 mx-0.5" />

        <div className="flex flex-col">
          <span className="font-display font-black text-cyan-400 tracking-wider text-sm leading-none">
            VM - FISIO
          </span>
          <span className="font-mono text-[8px] text-zinc-500 tracking-widest uppercase">
            SIMULADOR
          </span>
        </div>

        <div className="h-5 w-px bg-zinc-800 mx-0.5" />

        <div className="flex items-center gap-1">
          <span className="text-[9px] font-mono text-zinc-500 uppercase hidden sm:inline">MODO</span>
          <span className="px-2 py-0.5 rounded-md bg-cyan-950/90 text-cyan-300 border border-cyan-500/60 font-mono font-black text-xs tracking-wider shadow-sm">
            {mode.replace('_', '-')}
          </span>
        </div>
      </div>

      {/* Center & Right Status Info */}
      <div className="flex items-center gap-3 sm:gap-5">
        {/* Patient Quick Info */}
        <button
          onClick={onOpenPatientConfig}
          className="flex items-center gap-1.5 hover:bg-zinc-800/60 px-2 py-1 rounded-lg transition-all cursor-pointer"
          title="Ver configurações do paciente"
        >
          <User className="w-3.5 h-3.5 text-cyan-400" />
          <div className="flex flex-col text-left">
            <span className="text-[9px] font-mono text-zinc-500 leading-tight">PACIENTE</span>
            <span className="text-xs font-display font-bold text-zinc-200 truncate max-w-[110px]">
              {patient.gender === 'male' ? 'Homem' : 'Mulher'}, {patient.heightCm}cm
            </span>
          </div>
        </button>

        <div className="h-4 w-px bg-zinc-800" />

        {/* Audio Quick Access */}
        <button
          onClick={onOpenAudioSettings}
          className="flex items-center gap-1.5 hover:bg-zinc-800/60 px-2 py-1 rounded-lg transition-all cursor-pointer"
          title="Configurar sons do ventilador e alarmes"
        >
          <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
          <div className="flex flex-col text-left">
            <span className="text-[9px] font-mono text-zinc-500 leading-tight">ÁUDIO</span>
            <span className="text-xs font-display font-bold text-zinc-200">Sons</span>
          </div>
        </button>

        <div className="h-4 w-px bg-zinc-800" />

        {/* Alarms Count */}
        <button
          onClick={onOpenAlarmsModal}
          className={`flex items-center gap-1.5 px-2 py-1 rounded-lg transition-all cursor-pointer ${
            activeAlarms.length > 0
              ? 'bg-rose-950/60 border border-rose-600/60 text-rose-300 animate-pulse'
              : 'hover:bg-zinc-800/60 text-zinc-200'
          }`}
          title="Gerenciar alarmes"
        >
          <Bell className={`w-3.5 h-3.5 ${activeAlarms.length > 0 ? 'text-rose-400' : 'text-cyan-400'}`} />
          <div className="flex flex-col text-left">
            <span className="text-[9px] font-mono text-zinc-500 leading-tight">ALARMES</span>
            <span className="text-xs font-display font-bold">
              {activeAlarms.length} {activeAlarms.length === 1 ? 'ativo' : 'ativos'}
            </span>
          </div>
        </button>

        <div className="hidden sm:block h-4 w-px bg-zinc-800" />

        {/* Time Elapsed */}
        <div className="hidden sm:flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-zinc-500" />
          <div className="flex flex-col text-left">
            <span className="text-[9px] font-mono text-zinc-500 leading-tight">TEMPO</span>
            <span className="text-xs font-mono font-bold text-zinc-300">
              {formatTime(simulationTimeSeconds)}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
