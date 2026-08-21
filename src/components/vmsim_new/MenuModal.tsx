import React from 'react';
import { X, BookOpen, Stethoscope, Calculator, Bell, Sliders, Shield, Volume2 } from 'lucide-react';

interface MenuModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenClinicalCases: () => void;
  onOpenEducational: () => void;
  onOpenCalculator: () => void;
  onOpenAlarms: () => void;
  onOpenAudio: () => void;
  onOpenPatient: () => void;
}

export const MenuModal: React.FC<MenuModalProps> = ({
  isOpen,
  onClose,
  onOpenClinicalCases,
  onOpenEducational,
  onOpenCalculator,
  onOpenAlarms,
  onOpenAudio,
  onOpenPatient,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in">
      <div className="w-full max-w-md bg-[#0a0b10] border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#0f111a] border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-cyan-400" />
            <span className="font-display font-bold text-white text-sm tracking-wide">
              MENU DO SIMULADOR VM - FISIO
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Menu Items */}
        <div className="p-4 space-y-2">
          {/* Audio Item Prominent */}
          <button
            onClick={() => {
              onClose();
              onOpenAudio();
            }}
            className="w-full flex items-center gap-3 p-3 rounded-xl bg-[#121524] hover:bg-[#1a1f33] border border-cyan-800/60 hover:border-cyan-500 text-left transition-all cursor-pointer group shadow-sm"
          >
            <div className="p-2.5 rounded-lg bg-cyan-500/15 text-cyan-400 group-hover:bg-cyan-500/25">
              <Volume2 className="w-5 h-5" />
            </div>
            <div>
              <span className="block text-sm font-display font-bold text-cyan-200">
                Áudio do Ventilador & Sons de UTI
              </span>
              <span className="text-xs text-zinc-400">
                Volume, beeps de oximetria SpO₂, fluxo inspiratório e alarmes sonoros
              </span>
            </div>
          </button>

          <button
            onClick={() => {
              onClose();
              onOpenClinicalCases();
            }}
            className="w-full flex items-center gap-3 p-3 rounded-xl bg-[#11131a] hover:bg-[#191d29] border border-zinc-800 text-left transition-all cursor-pointer group"
          >
            <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-400 group-hover:bg-emerald-500/20">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <span className="block text-sm font-display font-bold text-white">Casos Clínicos & Cenários</span>
              <span className="text-xs text-zinc-400">SDRA, DPOC, Asma grave, Pneumotórax, Desmame</span>
            </div>
          </button>

          <button
            onClick={() => {
              onClose();
              onOpenEducational();
            }}
            className="w-full flex items-center gap-3 p-3 rounded-xl bg-[#11131a] hover:bg-[#191d29] border border-zinc-800 text-left transition-all cursor-pointer group"
          >
            <div className="p-2.5 rounded-lg bg-purple-500/10 text-purple-400 group-hover:bg-purple-500/20">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <span className="block text-sm font-display font-bold text-white">Guia Educacional & Teoria</span>
              <span className="text-xs text-zinc-400">Mecânica respiratória, curvas e gasometria passo a passo</span>
            </div>
          </button>

          <button
            onClick={() => {
              onClose();
              onOpenCalculator();
            }}
            className="w-full flex items-center gap-3 p-3 rounded-xl bg-[#11131a] hover:bg-[#191d29] border border-zinc-800 text-left transition-all cursor-pointer group"
          >
            <div className="p-2.5 rounded-lg bg-amber-500/10 text-amber-400 group-hover:bg-amber-500/20">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <span className="block text-sm font-display font-bold text-white">Calculadora de Peso Predito & VT</span>
              <span className="text-xs text-zinc-400">Cálculo de volume corrente protetor (4 a 8 mL/kg)</span>
            </div>
          </button>

          <button
            onClick={() => {
              onClose();
              onOpenAlarms();
            }}
            className="w-full flex items-center gap-3 p-3 rounded-xl bg-[#11131a] hover:bg-[#191d29] border border-zinc-800 text-left transition-all cursor-pointer group"
          >
            <div className="p-2.5 rounded-lg bg-rose-500/10 text-rose-400 group-hover:bg-rose-500/20">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <span className="block text-sm font-display font-bold text-white">Gerenciador de Alarmes</span>
              <span className="text-xs text-zinc-400">Limites de pressão de pico, volume minuto e apneia</span>
            </div>
          </button>

          <button
            onClick={() => {
              onClose();
              onOpenPatient();
            }}
            className="w-full flex items-center gap-3 p-3 rounded-xl bg-[#11131a] hover:bg-[#191d29] border border-zinc-800 text-left transition-all cursor-pointer group"
          >
            <div className="p-2.5 rounded-lg bg-blue-500/10 text-blue-400 group-hover:bg-blue-500/20">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <span className="block text-sm font-display font-bold text-white">Perfil do Paciente & Biomecânica</span>
              <span className="text-xs text-zinc-400">Complacência (Cst), resistência (Raw) e esforço muscular</span>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
