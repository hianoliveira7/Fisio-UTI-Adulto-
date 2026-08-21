import React, { useState, useRef, useEffect } from 'react';
import { ManeuverState, PatientParameters } from '../../types/ventilation';
import { audioEngine } from '../../services/audioEngine';
import {
  Pause,
  Play,
  Flame,
  Wind,
  Zap,
  Activity,
  User,
  Sliders,
  FileText,
  HelpCircle,
  ChevronUp,
  LayoutGrid,
  Volume2,
  Stethoscope,
} from 'lucide-react';

interface ManeuverBarProps {
  maneuverState: ManeuverState;
  patient: PatientParameters;
  viewMode: 'waveforms' | 'loops' | 'split';
  onToggleInspHold: () => void;
  onToggleExpHold: () => void;
  onToggleO2Suction: () => void;
  onToggleNebulizer: () => void;
  onToggleRecruitment: () => void;
  onToggleSpontaneousDrive: () => void;
  onManualBreath: () => void;
  onToggleFreeze: () => void;
  onChangeViewMode: (mode: 'waveforms' | 'loops' | 'split') => void;
  onOpenPatientConfig?: () => void;
  onOpenSettings?: () => void;
  onOpenReport?: () => void;
  onOpenHelp?: () => void;
  onOpenAudio?: () => void;
  onOpenCases?: () => void;
}

export const ManeuverBar: React.FC<ManeuverBarProps> = ({
  maneuverState,
  patient,
  viewMode,
  onToggleInspHold,
  onToggleExpHold,
  onToggleO2Suction,
  onToggleNebulizer,
  onToggleRecruitment,
  onToggleSpontaneousDrive,
  onManualBreath,
  onToggleFreeze,
  onChangeViewMode,
  onOpenPatientConfig,
  onOpenSettings,
  onOpenReport,
  onOpenHelp,
  onOpenAudio,
  onOpenCases,
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isDropdownOpen]);

  return (
    <div className="bg-[#06070a] border-t border-zinc-800/90 px-3 py-1.5 flex items-center justify-between gap-2 select-none shadow-2xl shrink-0 z-20">
      {/* Left: Clinical Maneuvers Toolbar */}
      <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 scrollbar-none">
        <span className="text-[10px] font-mono text-zinc-500 font-bold uppercase tracking-wider hidden lg:inline mr-1">
          MANOBRAS:
        </span>

        {/* Inspiratory Hold (Plateau & Cstat) */}
        <button
          id="insp-hold-btn"
          onClick={() => {
            audioEngine.playClick(1000);
            onToggleInspHold();
          }}
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-mono font-bold text-xs transition-all cursor-pointer whitespace-nowrap ${
            maneuverState.inspiratoryHoldActive
              ? 'bg-cyan-500 text-zinc-950 shadow-md shadow-cyan-500/40 ring-1 ring-cyan-200 animate-pulse'
              : 'bg-[#0f111a] hover:bg-[#181c2b] text-cyan-300 border border-cyan-800/50'
          }`}
          title="Manter para medir Pressão de Platô (Pplat) e Complacência Estática (Cst)"
        >
          <Pause className="w-3 h-3" />
          <span>Pausa Insp. (Pplat)</span>
        </button>

        {/* Expiratory Hold (Auto-PEEP) */}
        <button
          id="exp-hold-btn"
          onClick={() => {
            audioEngine.playClick(900);
            onToggleExpHold();
          }}
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-mono font-bold text-xs transition-all cursor-pointer whitespace-nowrap ${
            maneuverState.expiratoryHoldActive
              ? 'bg-amber-500 text-zinc-950 shadow-md shadow-amber-500/40 ring-1 ring-amber-200 animate-pulse'
              : 'bg-[#0f111a] hover:bg-[#181c2b] text-amber-300 border border-amber-800/50'
          }`}
          title="Manter para medir Auto-PEEP e aprisionamento aéreo"
        >
          <Pause className="w-3 h-3" />
          <span>Pausa Exp. (Auto-PEEP)</span>
        </button>

        {/* O2 100% Suction */}
        <button
          onClick={() => {
            audioEngine.playClick(850);
            onToggleO2Suction();
          }}
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-mono font-bold text-xs transition-all cursor-pointer whitespace-nowrap ${
            maneuverState.o2SuctionActive
              ? 'bg-rose-600 text-white shadow-md shadow-rose-950 ring-1 ring-rose-300'
              : 'bg-[#0f111a] hover:bg-[#181c2b] text-rose-300 border border-rose-900/50'
          }`}
          title="Pré-oxigenação com FiO2 a 100% durante 2 minutos"
        >
          <Flame className="w-3 h-3" />
          <span>{maneuverState.o2SuctionActive ? `O₂ (${maneuverState.o2SuctionTimeRemaining}s)` : 'O₂ 100% (2 min)'}</span>
        </button>

        {/* Alveolar Recruitment */}
        <button
          onClick={() => {
            audioEngine.playClick(950);
            onToggleRecruitment();
          }}
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-mono font-bold text-xs transition-all cursor-pointer whitespace-nowrap ${
            maneuverState.recruitmentManeuverActive
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-950 ring-1 ring-indigo-300 animate-pulse'
              : 'bg-[#0f111a] hover:bg-[#181c2b] text-indigo-300 border border-indigo-900/50'
          }`}
          title="Manobra de recrutamento alveolar (CPAP 40 cmH2O por 40s)"
        >
          <Wind className="w-3 h-3" />
          <span>{maneuverState.recruitmentManeuverActive ? `Recrut. (${maneuverState.recruitmentTimeRemaining}s)` : 'Recrutamento Alveolar'}</span>
        </button>

        {/* Manual Breath */}
        <button
          onClick={() => {
            audioEngine.playClick(1100);
            onManualBreath();
          }}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0f111a] hover:bg-[#181c2b] text-amber-300 border border-amber-800/50 font-mono font-bold text-xs cursor-pointer transition-all whitespace-nowrap"
          title="Disparar um ciclo inspiratório manual"
        >
          <Zap className="w-3 h-3 text-amber-400" />
          <span>Insp. Manual</span>
        </button>
      </div>

      {/* Right Controls: Dropdown Menu Button + Pause/Freeze Button */}
      <div className="flex items-center gap-2 relative" ref={dropdownRef}>
        {/* Floating Dropdown Popup */}
        {isDropdownOpen && (
          <div className="absolute right-0 bottom-full mb-2 w-64 bg-[#0d0f17] border border-cyan-800/80 rounded-xl shadow-2xl overflow-hidden py-1 z-50 animate-fade-in divide-y divide-zinc-800/70">
            <div className="px-3 py-1.5 bg-[#121522] flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold text-cyan-400 uppercase tracking-wider">
                PAINÉIS & OPÇÕES DO SISTEMA
              </span>
            </div>

            <div className="p-1 space-y-0.5">
              {/* Paciente */}
              <button
                onClick={() => {
                  setIsDropdownOpen(false);
                  audioEngine.playClick(900);
                  onOpenPatientConfig?.();
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-zinc-800/80 text-left text-zinc-200 hover:text-white transition-all cursor-pointer"
              >
                <div className="p-1.5 rounded-md bg-blue-500/15 text-blue-400">
                  <User className="w-4 h-4" />
                </div>
                <div>
                  <span className="block text-xs font-bold font-display leading-tight">Paciente & Mecânica</span>
                  <span className="text-[10px] text-zinc-400">Peso predito, complacência e Raw</span>
                </div>
              </button>

              {/* Configurações de Alarmes */}
              <button
                onClick={() => {
                  setIsDropdownOpen(false);
                  audioEngine.playClick(900);
                  onOpenSettings?.();
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-zinc-800/80 text-left text-zinc-200 hover:text-white transition-all cursor-pointer"
              >
                <div className="p-1.5 rounded-md bg-amber-500/15 text-amber-400">
                  <Sliders className="w-4 h-4" />
                </div>
                <div>
                  <span className="block text-xs font-bold font-display leading-tight">Limites de Alarmes</span>
                  <span className="text-[10px] text-zinc-400">Pmax, volume minuto e apneia</span>
                </div>
              </button>

              {/* Relatório Gasométrico */}
              <button
                onClick={() => {
                  setIsDropdownOpen(false);
                  audioEngine.playClick(900);
                  onOpenReport?.();
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-zinc-800/80 text-left text-zinc-200 hover:text-white transition-all cursor-pointer"
              >
                <div className="p-1.5 rounded-md bg-emerald-500/15 text-emerald-400">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <span className="block text-xs font-bold font-display leading-tight">Laudo Gasométrico</span>
                  <span className="text-[10px] text-zinc-400">Análise de pH, PaCO₂, PaO₂ e P/F</span>
                </div>
              </button>

              {/* Casos Clínicos */}
              {onOpenCases && (
                <button
                  onClick={() => {
                    setIsDropdownOpen(false);
                    audioEngine.playClick(900);
                    onOpenCases();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-zinc-800/80 text-left text-zinc-200 hover:text-white transition-all cursor-pointer"
                >
                  <div className="p-1.5 rounded-md bg-cyan-500/15 text-cyan-400">
                    <Stethoscope className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="block text-xs font-bold font-display leading-tight">Casos Clínicos</span>
                    <span className="text-[10px] text-zinc-400">Cenários UTI (SDRA, DPOC, Asma)</span>
                  </div>
                </button>
              )}

              {/* Áudio do Ventilador */}
              {onOpenAudio && (
                <button
                  onClick={() => {
                    setIsDropdownOpen(false);
                    audioEngine.playClick(900);
                    onOpenAudio();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-zinc-800/80 text-left text-zinc-200 hover:text-white transition-all cursor-pointer"
                >
                  <div className="p-1.5 rounded-md bg-cyan-500/15 text-cyan-400">
                    <Volume2 className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="block text-xs font-bold font-display leading-tight">Áudio & Alarmes</span>
                    <span className="text-[10px] text-zinc-400">Mixer de sons e volume de UTI</span>
                  </div>
                </button>
              )}

              {/* Ajuda Educacional */}
              <button
                onClick={() => {
                  setIsDropdownOpen(false);
                  audioEngine.playClick(900);
                  onOpenHelp?.();
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-zinc-800/80 text-left text-zinc-200 hover:text-white transition-all cursor-pointer"
              >
                <div className="p-1.5 rounded-md bg-purple-500/15 text-purple-400">
                  <HelpCircle className="w-4 h-4" />
                </div>
                <div>
                  <span className="block text-xs font-bold font-display leading-tight">Guia Educacional</span>
                  <span className="text-[10px] text-zinc-400">Teoria da ventilação mecânica</span>
                </div>
              </button>
            </div>
          </div>
        )}

        {/* Dropdown Toggle Button (Next to Pause button) */}
        <button
          onClick={() => {
            audioEngine.playClick(900);
            setIsDropdownOpen(!isDropdownOpen)}
          }
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono font-bold text-xs transition-all cursor-pointer shadow-sm ${
            isDropdownOpen
              ? 'bg-cyan-950 text-cyan-200 border-cyan-500'
              : 'bg-[#10121b] hover:bg-[#191c2b] text-zinc-200 border-zinc-700/80'
          }`}
          title="Opções de painéis e configurações"
        >
          <LayoutGrid className="w-3.5 h-3.5 text-cyan-400" />
          <span>PAINÉIS & OPÇÕES</span>
          <ChevronUp className={`w-3 h-3 text-cyan-400 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
        </button>

        {/* Pause / Freeze Simulation Button */}
        <button
          onClick={() => {
            audioEngine.playClick(800);
            onToggleFreeze();
          }}
          className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg font-mono font-bold text-xs transition-all cursor-pointer shadow-md ${
            maneuverState.isFrozen
              ? 'bg-emerald-600 hover:bg-emerald-500 text-white ring-2 ring-emerald-300'
              : 'bg-[#181a26] hover:bg-[#222536] text-zinc-100 border border-zinc-700/80 hover:border-zinc-500'
          }`}
        >
          {maneuverState.isFrozen ? (
            <>
              <Play className="w-3.5 h-3.5 fill-current" /> <span>RETOMAR</span>
            </>
          ) : (
            <>
              <Pause className="w-3.5 h-3.5 fill-current text-cyan-400" /> <span>PAUSAR</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
