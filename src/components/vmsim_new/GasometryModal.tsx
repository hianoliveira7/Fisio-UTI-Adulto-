import React from 'react';
import { MonitoredData, PatientParameters, VentilatorSettings } from '../../types/ventilation';
import { FileText, X, AlertTriangle, CheckCircle2, HeartPulse, Activity, Zap, ShieldAlert, ShieldCheck } from 'lucide-react';
import { getGasometrySeverity } from './GasometryCard';

interface GasometryModalProps {
  isOpen: boolean;
  onClose: () => void;
  monitored: MonitoredData;
  patient: PatientParameters;
  settings: VentilatorSettings;
}

export const GasometryModal: React.FC<GasometryModalProps> = ({
  isOpen,
  onClose,
  monitored,
  patient,
  settings,
}) => {
  if (!isOpen) return null;

  const phStyle = getGasometrySeverity('ph', monitored.ph);
  const paco2Style = getGasometrySeverity('paco2', monitored.paco2);
  const pao2Style = getGasometrySeverity('pao2', monitored.pao2);
  const hco3Style = getGasometrySeverity('hco3', monitored.hco3);
  const spo2Style = getGasometrySeverity('spo2', monitored.spo2);
  const beStyle = getGasometrySeverity('be', monitored.baseExcess);
  const pfStyle = getGasometrySeverity('pf', monitored.pfRatio);

  // Clinical Diagnostic Synthesis
  let acidBaseStatus = 'Equilíbrio Ácido-Base Normal';
  let acidBaseColor = 'text-emerald-400';
  let acidBaseBg = 'bg-emerald-950/30 border-emerald-500/40';

  if (monitored.ph < 7.35) {
    if (monitored.paco2 > 45) {
      acidBaseStatus = monitored.ph < 7.25 ? 'Acidose Respiratória Aguda Grave' : 'Acidose Respiratória Aguda';
      acidBaseColor = monitored.ph < 7.25 ? 'text-rose-500 font-extrabold' : 'text-rose-400';
      acidBaseBg = monitored.ph < 7.25 ? 'bg-rose-950/60 border-rose-500/80 shadow-[0_0_15px_rgba(244,63,94,0.2)]' : 'bg-rose-950/40 border-rose-500/50';
    } else {
      acidBaseStatus = 'Acidose Metabólica / Mista';
      acidBaseColor = 'text-rose-400';
      acidBaseBg = 'bg-rose-950/40 border-rose-500/50';
    }
  } else if (monitored.ph > 7.45) {
    if (monitored.paco2 < 35) {
      acidBaseStatus = 'Alcalose Respiratória (Hiperventilação)';
      acidBaseColor = 'text-amber-400 font-bold';
      acidBaseBg = 'bg-amber-950/40 border-amber-500/50';
    } else {
      acidBaseStatus = 'Alcalose Metabólica';
      acidBaseColor = 'text-amber-400 font-bold';
      acidBaseBg = 'bg-amber-950/40 border-amber-500/50';
    }
  }

  // Oxygenation status (Berlin Definition)
  let oxygenationStatus = 'Oxigenação Normal (P/F ≥ 300)';
  let oxygenationColor = 'text-emerald-400';
  let oxygenationBg = 'bg-emerald-950/30 border-emerald-500/40';

  if (monitored.pfRatio < 100) {
    oxygenationStatus = 'Hipoxemia Grave (Critério SDRA Grave: P/F < 100)';
    oxygenationColor = 'text-rose-500 font-extrabold';
    oxygenationBg = 'bg-rose-950/60 border-rose-500/80 shadow-[0_0_15px_rgba(244,63,94,0.2)]';
  } else if (monitored.pfRatio < 200) {
    oxygenationStatus = 'Hipoxemia Moderada (Critério SDRA Moderada: P/F 100-200)';
    oxygenationColor = 'text-rose-400 font-bold';
    oxygenationBg = 'bg-rose-950/40 border-rose-500/50';
  } else if (monitored.pfRatio < 300) {
    oxygenationStatus = 'Hipoxemia Leve (Critério SDRA Leve: P/F 200-300)';
    oxygenationColor = 'text-amber-400 font-semibold';
    oxygenationBg = 'bg-amber-950/40 border-amber-500/50';
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 animate-fade-in">
      <div className="bg-[#0a0a0e] border border-zinc-800 rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-4 bg-[#0e0f14] border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-[#0e1626] border border-cyan-800/80 text-cyan-400">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-display font-bold text-zinc-100 flex items-center gap-2">
                Laudo de Gasometria Arterial
              </h2>
              <p className="text-xs text-zinc-400 font-mono">
                Amostra de sangue arterial em tempo real ({patient.name || 'Paciente Adulto'})
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#161720] hover:bg-[#222432] text-zinc-400 hover:text-white transition-all cursor-pointer border border-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 overflow-y-auto space-y-4">
          {/* Summary Status Badges with Dynamic Colors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className={`p-3 rounded-lg border space-y-1 ${acidBaseBg}`}>
              <span className="text-[10px] font-display font-bold text-zinc-400 uppercase">
                Diagnóstico Ácido-Base
              </span>
              <p className={`text-sm font-mono ${acidBaseColor}`}>{acidBaseStatus}</p>
            </div>

            <div className={`p-3 rounded-lg border space-y-1 ${oxygenationBg}`}>
              <span className="text-[10px] font-display font-bold text-zinc-400 uppercase">
                Status de Oxigenação (Horovitz)
              </span>
              <p className={`text-sm font-mono ${oxygenationColor}`}>{oxygenationStatus}</p>
            </div>
          </div>

          {/* Blood Gas Values Table */}
          <div className="bg-[#0e0f14] rounded-lg border border-zinc-800/80 overflow-hidden">
            <div className="px-3 py-2 bg-[#12131a] border-b border-zinc-800 text-xs font-display font-bold text-zinc-300 uppercase tracking-wider flex items-center justify-between">
              <span>Parâmetros Medidos</span>
              <div className="flex items-center gap-2 text-[9px] font-mono font-normal">
                <span className="text-emerald-400">● Normal</span>
                <span className="text-amber-400">● Alerta</span>
                <span className="text-rose-500 font-bold">● Crítico</span>
              </div>
            </div>

            <div className="divide-y divide-zinc-800/80 text-xs">
              <div className="grid grid-cols-3 p-2.5 items-center">
                <span className="text-zinc-400 font-semibold">FiO₂ (Fração Inspirada de O₂)</span>
                <span className="font-mono font-bold text-cyan-400">{settings.fio2}% ({settings.fio2 > 60 ? 'Hiperóxia' : 'O₂ Ofertado'})</span>
                <span className="text-zinc-500 text-[11px] font-mono">Parâmetro ventilatório</span>
              </div>

              <div className={`grid grid-cols-3 p-2.5 items-center ${phStyle.bg}`}>
                <span className="text-zinc-300 font-semibold">pH</span>
                <span className={`font-mono text-sm ${phStyle.color}`}>{monitored.ph.toFixed(2)}</span>
                <span className="text-zinc-400 text-[11px] font-mono">Ref: 7.35 – 7.45</span>
              </div>

              <div className={`grid grid-cols-3 p-2.5 items-center ${paco2Style.bg}`}>
                <span className="text-zinc-300 font-semibold">PaCO₂ (Pressão Parcial de CO₂)</span>
                <span className={`font-mono text-sm ${paco2Style.color}`}>{monitored.paco2} mmHg</span>
                <span className="text-zinc-400 text-[11px] font-mono">Ref: 35 – 45 mmHg</span>
              </div>

              <div className={`grid grid-cols-3 p-2.5 items-center ${pao2Style.bg}`}>
                <span className="text-zinc-300 font-semibold">PaO₂ (Pressão Parcial de O₂)</span>
                <span className={`font-mono text-sm ${pao2Style.color}`}>{monitored.pao2} mmHg</span>
                <span className="text-zinc-400 text-[11px] font-mono">Ref: 80 – 100 mmHg</span>
              </div>

              <div className={`grid grid-cols-3 p-2.5 items-center ${hco3Style.bg}`}>
                <span className="text-zinc-300 font-semibold">HCO₃⁻ (Bicarbonato)</span>
                <span className={`font-mono text-sm ${hco3Style.color}`}>{monitored.hco3} mEq/L</span>
                <span className="text-zinc-400 text-[11px] font-mono">Ref: 22 – 26 mEq/L</span>
              </div>

              <div className={`grid grid-cols-3 p-2.5 items-center ${beStyle.bg}`}>
                <span className="text-zinc-300 font-semibold">Base Excess (BE)</span>
                <span className={`font-mono text-sm ${beStyle.color}`}>{monitored.baseExcess > 0 ? `+${monitored.baseExcess.toFixed(1)}` : monitored.baseExcess.toFixed(1)} mEq/L</span>
                <span className="text-zinc-400 text-[11px] font-mono">Ref: -2.0 a +2.0</span>
              </div>

              <div className={`grid grid-cols-3 p-2.5 items-center ${spo2Style.bg}`}>
                <span className="text-zinc-300 font-semibold">SpO₂ (Saturação de O₂)</span>
                <span className={`font-mono text-sm ${spo2Style.color}`}>{monitored.spo2}%</span>
                <span className="text-zinc-400 text-[11px] font-mono">Ref: ≥ 94% (≥ 88% em DPOC)</span>
              </div>

              <div className={`grid grid-cols-3 p-2.5 items-center ${pfStyle.bg}`}>
                <span className="text-zinc-300 font-semibold">Relação PaO₂ / FiO₂ (Horovitz)</span>
                <span className={`font-mono text-sm ${pfStyle.color}`}>{monitored.pfRatio}</span>
                <span className="text-zinc-400 text-[11px] font-mono">Ref: &gt; 300 mmHg</span>
              </div>

              <div className="grid grid-cols-3 p-2.5 items-center">
                <span className="text-zinc-400 font-semibold">Gradiente Alvéolo-Arterial (A-a DO₂)</span>
                <span className="font-mono font-bold text-zinc-100">{monitored.aaGradient} mmHg</span>
                <span className="text-zinc-500 text-[11px] font-mono">PAO₂: {monitored.alveolarPaO2} mmHg</span>
              </div>

              <div className="grid grid-cols-3 p-2.5 items-center">
                <span className="text-zinc-400 font-semibold">EtCO₂ (Capnometria)</span>
                <span className={`font-mono font-bold ${monitored.etco2 > 45 || monitored.etco2 < 30 ? 'text-amber-400' : 'text-emerald-300'}`}>{monitored.etco2} mmHg</span>
                <span className="text-zinc-500 text-[11px] font-mono">Espaço Morto Vd/Vt: {(patient.deadSpaceFraction * 100).toFixed(0)}%</span>
              </div>
            </div>
          </div>

          {/* Clinical Interpretation & Management Notes */}
          <div className="bg-[#0a121e] p-3.5 rounded-lg border border-cyan-900/50 text-xs text-cyan-200 space-y-1.5 font-sans">
            <div className="flex items-center gap-1.5 font-display font-bold text-cyan-300">
              <Zap className="w-4 h-4 text-cyan-400" />
              <span>Conduta Ventilatória Sugerida</span>
            </div>
            {monitored.ph < 7.35 && monitored.paco2 > 45 && (
              <p>
                • O paciente apresenta retenção de CO₂. Se a Driving Pressure e o Pplat permitirem, considere aumentar a Ventilação Minuto (ajustando FR ou Vt protetor). Em DPOC, aceite hipercapnia permissiva se pH &gt; 7.20.
              </p>
            )}
            {monitored.ph > 7.45 && monitored.paco2 < 35 && (
              <p>
                • Paciente hiperventilando (alcalose respiratória). Reduza a frequência respiratória ou o volume corrente para evitar vasoconstrição cerebral e hipocalemia.
              </p>
            )}
            {monitored.pfRatio < 200 && (
              <p>
                • Shunt intrapulmonar elevado compatível com SDRA. Titule a PEEP para recrutamento alveolar e otimize a FiO₂ evitando toxicidade hiperóxica prolongada (&gt; 60%).
              </p>
            )}
            {monitored.ph >= 7.35 && monitored.ph <= 7.45 && monitored.pfRatio >= 300 && (
              <p>• Troca gasosa e equilíbrio ácido-base perfeitamente ajustados aos parâmetros ventilatórios atuais.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
