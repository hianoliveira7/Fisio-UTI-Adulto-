import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';

export type VentMode = 'VCV' | 'PCV' | 'PSV' | 'PRVC';
export type FlowWaveType = 'desacelerado' | 'quadrado';

interface PatientPreset {
  id: string;
  name: string;
  category: 'Fisiológico' | 'Restritivo' | 'Obstrutivo' | 'Desmame' | 'Assincronia';
  badgeColor: string;
  description: string;
  clinicalNote: string;
  compliance: number; // mL/cmH2O
  resistance: number; // cmH2O/(L/s)
  patientEffort: number; // cmH2O (Pmus)
  spontaneousRate: number; // rpm
  deadSpace: number; // mL
  gender: 'M' | 'F';
  heightCm: number;
  initialMode: VentMode;
  suggestedSettings: {
    vt?: number;
    fr?: number;
    peep?: number;
    fio2?: number;
    pinsp?: number;
    tinsp?: number;
    psup?: number;
    flow?: number;
    flowWave?: FlowWaveType;
    trigger?: number;
    esens?: number;
  };
}

const PRESETS: PatientPreset[] = [
  {
    id: 'normal',
    name: '1. Pulmão Normal (Pós-Op)',
    category: 'Fisiológico',
    badgeColor: 'emerald',
    description: 'Complacência e resistência normais. Paciente sedado em pós-operatório sem drive ativo.',
    clinicalNote: 'Mantenha estratégia protetora padrão (6-8 mL/kg de peso predito).',
    compliance: 55,
    resistance: 8,
    patientEffort: 0,
    spontaneousRate: 0,
    deadSpace: 150,
    gender: 'M',
    heightCm: 175,
    initialMode: 'VCV',
    suggestedSettings: {
      vt: 420,
      fr: 16,
      peep: 5,
      fio2: 30,
      flow: 50,
      flowWave: 'desacelerado',
      tinsp: 0.9,
      trigger: 2.0
    }
  },
  {
    id: 'sdra_grave',
    name: '2. SDRA Grave (Pulmão Rígido)',
    category: 'Restritivo',
    badgeColor: 'rose',
    description: 'Complacência muito baixa (20 mL/cmH2O). Risco crítico de volutrauma, barotrauma e ergotrauma.',
    clinicalNote: 'Ventilação Protetora: VT 6 mL/kg PBW, Driving Pressure < 15 cmH2O e PEEP titulada.',
    compliance: 20,
    resistance: 11,
    patientEffort: 1,
    spontaneousRate: 0,
    deadSpace: 180,
    gender: 'M',
    heightCm: 170,
    initialMode: 'VCV',
    suggestedSettings: {
      vt: 360,
      fr: 26,
      peep: 14,
      fio2: 70,
      flow: 55,
      flowWave: 'desacelerado',
      tinsp: 0.75,
      trigger: 2.0
    }
  },
  {
    id: 'dpoc_asma',
    name: '3. DPOC / Broncoespasmo (Auto-PEEP)',
    category: 'Obstrutivo',
    badgeColor: 'amber',
    description: 'Resistência de via aérea extrema (28 cmH2O/L/s) com constante de tempo prolongada e aprisionamento aéreo.',
    clinicalNote: 'Priorize tempo expiratório prolongado (I:E 1:3 ou 1:4), fluxo inspiratório alto e FR baixa.',
    compliance: 60,
    resistance: 28,
    patientEffort: 3,
    spontaneousRate: 0,
    deadSpace: 210,
    gender: 'M',
    heightCm: 168,
    initialMode: 'VCV',
    suggestedSettings: {
      vt: 380,
      fr: 12,
      peep: 5,
      fio2: 35,
      flow: 65,
      flowWave: 'desacelerado',
      tinsp: 0.75,
      trigger: 2.5
    }
  },
  {
    id: 'desmame_tre',
    name: '4. Desmame / Teste TRE (PSV)',
    category: 'Desmame',
    badgeColor: 'cyan',
    description: 'Paciente lúcido em Teste de Respiração Espontânea. Monitorização de FR, Vt e Índice de Tobin (RSBI).',
    clinicalNote: 'Alvo: Tobin < 105 rpm/L, conforto clínico, estabilidade hemodinâmica e gasométrica.',
    compliance: 50,
    resistance: 9,
    patientEffort: 8,
    spontaneousRate: 20,
    deadSpace: 140,
    gender: 'F',
    heightCm: 162,
    initialMode: 'PSV',
    suggestedSettings: {
      psup: 8,
      peep: 5,
      fio2: 30,
      tinsp: 0.8,
      trigger: 2.0,
      esens: 25
    }
  },
  {
    id: 'assincronia_fome_fluxo',
    name: '5. Assincronia: Fome de Fluxo',
    category: 'Assincronia',
    badgeColor: 'purple',
    description: 'Fluxo em VCV insuficiente diante do alto drive inspiratório. Note a concavidade na curva Paw.',
    clinicalNote: 'Aumente o pico de fluxo, mude a rampa para desacelerada ou migre para modo pressórico (PCV/PSV).',
    compliance: 45,
    resistance: 9,
    patientEffort: 15,
    spontaneousRate: 24,
    deadSpace: 150,
    gender: 'M',
    heightCm: 172,
    initialMode: 'VCV',
    suggestedSettings: {
      vt: 420,
      fr: 16,
      peep: 5,
      fio2: 40,
      flow: 30, // Fluxo inadequado proposital
      flowWave: 'quadrado',
      tinsp: 0.9,
      trigger: 2.0
    }
  },
  {
    id: 'assincronia_duplo_disparo',
    name: '6. Assincronia: Duplo Disparo',
    category: 'Assincronia',
    badgeColor: 'purple',
    description: 'Tempo inspiratório mecânico muito curto para o tempo neural do paciente, disparando 2 ciclos colados.',
    clinicalNote: 'Ajuste o Tinsp mecânico para coincidir com o tempo inspiratório neural ou aumente o volume corrente.',
    compliance: 35,
    resistance: 10,
    patientEffort: 16,
    spontaneousRate: 26,
    deadSpace: 160,
    gender: 'F',
    heightCm: 160,
    initialMode: 'PCV',
    suggestedSettings: {
      pinsp: 13,
      tinsp: 0.5, // Tinsp propositalmente curto
      fr: 18,
      peep: 8,
      fio2: 45,
      trigger: 1.5
    }
  }
];

const getPredictedWeight = (heightCm: number, gender: 'M' | 'F'): number => {
  if (!heightCm || heightCm < 130) return 60;
  const base = gender === 'M' ? 50 : 45.5;
  const weight = base + 0.91 * (heightCm - 152.4);
  return Math.max(30, parseFloat(weight.toFixed(1)));
};

export const VMSimulatorView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  // Configurações Gerais
  const [activeMode, setActiveMode] = useState<VentMode>('VCV');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'curves' | 'loops' | 'dynamic_lung' | 'mechanics'>('curves');
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [activePresetId, setActivePresetId] = useState<string>('normal');
  const [showPresetBar, setShowPresetBar] = useState<boolean>(true);
  const [showPatientDrawer, setShowPatientDrawer] = useState<boolean>(false);

  // Parâmetros do Ventilador
  const [vt, setVt] = useState<number>(420); // mL
  const [fr, setFr] = useState<number>(16); // rpm
  const [peep, setPeep] = useState<number>(5); // cmH2O
  const [fio2, setFio2] = useState<number>(35); // %
  const [flow, setFlow] = useState<number>(50); // L/min
  const [flowWave, setFlowWave] = useState<FlowWaveType>('desacelerado');
  const [tinsp, setTinsp] = useState<number>(0.9); // s
  const [pinsp, setPinsp] = useState<number>(15); // cmH2O
  const [psup, setPsup] = useState<number>(10); // cmH2O
  const [tPause, setTPause] = useState<number>(0.3); // s
  const [triggerSens, setTriggerSens] = useState<number>(2.0); // L/min
  const [esens, setEsens] = useState<number>(25); // %
  const [riseTime, setRiseTime] = useState<number>(0.15); // s

  // Mecânica do Paciente
  const [compliance, setCompliance] = useState<number>(50); // mL/cmH2O
  const [resistance, setResistance] = useState<number>(8); // cmH2O/(L/s)
  const [patientEffort, setPatientEffort] = useState<number>(0); // cmH2O (Pmus)
  const [spontaneousRate, setSpontaneousRate] = useState<number>(0); // rpm
  const [deadSpace, setDeadSpace] = useState<number>(150); // mL
  const [heightCm, setHeightCm] = useState<number>(170); // cm
  const [gender, setGender] = useState<'M' | 'F'>('M');

  // Manobras
  const [isInspHoldActive, setIsInspHoldActive] = useState<boolean>(false);
  const [isExpHoldActive, setIsExpHoldActive] = useState<boolean>(false);
  const [holdCountdown, setHoldCountdown] = useState<number>(0);

  // Alarmes
  const [pmaxAlarm, setPmaxAlarm] = useState<number>(40);
  const [pminAlarm, setPminAlarm] = useState<number>(4);
  const [veLowAlarm, setVeLowAlarm] = useState<number>(3.5);
  const [veHighAlarm, setVeHighAlarm] = useState<number>(15.0);
  const [alarmSilenced, setAlarmSilenced] = useState<boolean>(false);
  const [activeAlarms, setActiveAlarms] = useState<string[]>([]);

  // Referências
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loopCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Estado do Motor de Simulação
  const simRef = useRef({
    time: 0,
    cycleStartTime: 0,
    historyP: [] as number[],
    historyF: [] as number[],
    historyV: [] as number[],
    loopPoints: [] as { p: number; f: number; v: number }[],
    animLungScale: 1
  });

  const predictedWeight = useMemo(() => getPredictedWeight(heightCm, gender), [heightCm, gender]);
  const vtPerKg = useMemo(() => (vt / predictedWeight).toFixed(1), [vt, predictedWeight]);

  // Carregar Cenário
  const handleSelectPreset = (preset: PatientPreset) => {
    setActivePresetId(preset.id);
    setCompliance(preset.compliance);
    setResistance(preset.resistance);
    setPatientEffort(preset.patientEffort);
    setSpontaneousRate(preset.spontaneousRate);
    setDeadSpace(preset.deadSpace);
    setGender(preset.gender);
    setHeightCm(preset.heightCm);
    setActiveMode(preset.initialMode);

    const s = preset.suggestedSettings;
    if (s.vt !== undefined) setVt(s.vt);
    if (s.fr !== undefined) setFr(s.fr);
    if (s.peep !== undefined) setPeep(s.peep);
    if (s.fio2 !== undefined) setFio2(s.fio2);
    if (s.flow !== undefined) setFlow(s.flow);
    if (s.flowWave !== undefined) setFlowWave(s.flowWave);
    if (s.tinsp !== undefined) setTinsp(s.tinsp);
    if (s.pinsp !== undefined) setPinsp(s.pinsp);
    if (s.psup !== undefined) setPsup(s.psup);
    if (s.trigger !== undefined) setTriggerSens(s.trigger);
    if (s.esens !== undefined) setEsens(s.esens);
  };

  // Alternar Tela Inteira
  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!isFullscreen) {
      if (containerRef.current.requestFullscreen) {
        containerRef.current.requestFullscreen().catch(() => {});
      }
      setIsFullscreen(true);
    } else {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handleFS = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFS);
    return () => document.removeEventListener('fullscreenchange', handleFS);
  }, []);

  // Cálculos Fisiológicos e Gasométricos
  const stats = useMemo(() => {
    const totalFR = Math.max(fr, fr + Math.round(spontaneousRate * (patientEffort > 3 ? 0.8 : 0)));
    
    let effectiveVt = vt;
    let pPlatCalculated = 0;
    let pPeakCalculated = 0;

    if (activeMode === 'VCV') {
      effectiveVt = vt;
      const flowL_s = flow / 60;
      const deltaPres = flowL_s * resistance;
      const deltaPelast = effectiveVt / compliance;
      pPlatCalculated = peep + deltaPelast;
      pPeakCalculated = pPlatCalculated + deltaPres;
    } else if (activeMode === 'PCV') {
      const deltaP = pinsp;
      effectiveVt = Math.round(deltaP * compliance * (1 - Math.exp(-tinsp / ((resistance * compliance) / 1000))));
      pPlatCalculated = peep + deltaP;
      pPeakCalculated = peep + deltaP;
    } else if (activeMode === 'PSV') {
      const deltaP = psup + (patientEffort * 0.6);
      effectiveVt = Math.round(deltaP * compliance * 0.95);
      pPlatCalculated = peep + deltaP * 0.85;
      pPeakCalculated = peep + deltaP;
    } else { // PRVC
      effectiveVt = vt;
      const deltaPelast = effectiveVt / compliance;
      pPlatCalculated = peep + deltaPelast;
      pPeakCalculated = pPlatCalculated + ((flow / 60) * resistance * 0.6);
    }

    const drivingPressure = Math.max(0, pPlatCalculated - peep);
    const minuteVolume = (effectiveVt * totalFR) / 1000;
    const alveolarVentilation = Math.max(0.5, ((effectiveVt - deadSpace) * totalFR) / 1000);
    
    const tau = (resistance * compliance) / 1000; // segundos
    const tCycle = 60 / totalFR;
    const effectiveTinsp = activeMode === 'VCV' ? (effectiveVt / (flow * (1000 / 60))) + tPause : tinsp;
    const tExp = Math.max(0.2, tCycle - effectiveTinsp);
    const teOverTau = tExp / Math.max(0.1, tau);
    const estimatedAutoPeep = teOverTau < 3.0 ? Math.round((Math.exp(-teOverTau) * (effectiveVt / compliance)) * 0.7) : 0;

    // Estimativa de Gasometria
    const basePaCO2 = (200 * 0.863) / Math.max(1.2, alveolarVentilation);
    const paCO2 = Math.min(115, Math.max(18, Math.round(basePaCO2)));
    const ph = parseFloat((7.40 - (paCO2 - 40) * 0.008).toFixed(2));
    
    const pAO2 = (fio2 / 100) * (760 - 47) - (paCO2 / 0.8);
    const shuntFactor = Math.max(0.04, 0.45 - (compliance / 150) - (peep * 0.015));
    const paO2 = Math.min(550, Math.max(35, Math.round(pAO2 * (1 - shuntFactor))));
    const pfRatio = Math.round(paO2 / (fio2 / 100));
    const spo2 = Math.min(100, Math.max(50, Math.round(100 / (1 + Math.exp(-0.06 * (paO2 - 40))))));
    
    const tobinIndex = effectiveVt > 0 ? Math.round(totalFR / (effectiveVt / 1000)) : 0;
    const ieRatio = (tExp / Math.max(0.1, effectiveTinsp)).toFixed(1);

    return {
      totalFR,
      effectiveVt,
      effectiveVtKg: (effectiveVt / predictedWeight).toFixed(1),
      minuteVolume: parseFloat(minuteVolume.toFixed(1)),
      pPeak: Math.round(pPeakCalculated),
      pPlat: Math.round(pPlatCalculated),
      pMean: Math.round(peep + (pPlatCalculated - peep) * (effectiveTinsp / tCycle) + estimatedAutoPeep * 0.5),
      drivingPressure: Math.round(drivingPressure),
      estimatedAutoPeep,
      tau: parseFloat(tau.toFixed(2)),
      tExp: parseFloat(tExp.toFixed(2)),
      ieRatio: `1:${ieRatio}`,
      paCO2,
      ph,
      paO2,
      pfRatio,
      spo2,
      tobinIndex,
      cStat: compliance,
      raw: resistance
    };
  }, [
    activeMode, vt, fr, peep, fio2, flow, flowWave, tinsp, pinsp, psup, tPause,
    compliance, resistance, patientEffort, spontaneousRate, deadSpace, predictedWeight
  ]);

  // Checagem de Alarmes
  useEffect(() => {
    const alarms: string[] = [];
    if (stats.pPeak >= pmaxAlarm) alarms.push(`Pressão de Pico Elevada (${stats.pPeak} cmH2O)`);
    if (stats.pPeak <= pminAlarm) alarms.push('Pressão em Via Aérea Baixa / Desconexão');
    if (stats.minuteVolume < veLowAlarm) alarms.push(`Volume Minuto Baixo (${stats.minuteVolume} L/min)`);
    if (stats.minuteVolume > veHighAlarm) alarms.push(`Volume Minuto Alto (${stats.minuteVolume} L/min)`);
    if (stats.drivingPressure > 15) alarms.push(`Driving Pressure > 15 cmH2O (${stats.drivingPressure})`);
    if (stats.estimatedAutoPeep >= 4) alarms.push(`Auto-PEEP Detectado (+${stats.estimatedAutoPeep} cmH2O)`);
    setActiveAlarms(alarms);
  }, [stats, pmaxAlarm, pminAlarm, veLowAlarm, veHighAlarm]);

  // Loop de Animação do Canvas (Ondas 60 FPS com Estilo Dräger / Hamilton)
  useEffect(() => {
    if (viewMode !== 'curves') return;
    let animationFrameId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;
    const panelHeight = height / 3;

    let localTime = 0;
    const sampleRate = 60;
    const dt = 1 / sampleRate;

    const render = () => {
      if (!isPaused) {
        localTime += dt;
        simRef.current.time = localTime;

        const totalFR = stats.totalFR;
        const cycleDuration = 60 / totalFR;
        const cycleTime = localTime % cycleDuration;

        let tInsp = activeMode === 'VCV' ? (vt / (flow * (1000 / 60))) : tinsp;
        if (activeMode === 'VCV') tInsp += tPause;
        tInsp = Math.min(cycleDuration * 0.7, Math.max(0.4, tInsp));

        let currentP = peep;
        let currentFlow = 0;
        let currentVol = 0;

        const tau = (resistance * compliance) / 1000;
        const triggerDip = (patientEffort > 0 && cycleTime < 0.12) ? -patientEffort * (1 - cycleTime / 0.12) : 0;

        if (isInspHoldActive) {
          currentP = stats.pPlat;
          currentFlow = 0;
          currentVol = stats.effectiveVt;
        } else if (isExpHoldActive) {
          currentP = peep + stats.estimatedAutoPeep;
          currentFlow = 0;
          currentVol = 0;
        } else if (cycleTime < tInsp) {
          // Inspiratória
          const tInInsp = cycleTime;
          const inspProgress = tInInsp / tInsp;

          if (activeMode === 'VCV') {
            if (tInInsp < (tInsp - tPause)) {
              currentFlow = flowWave === 'quadrado' ? flow : flow * (1 - 0.7 * (tInInsp / (tInsp - tPause)));
              if (patientEffort > 6) currentFlow += patientEffort * 1.4;
              currentVol = Math.min(vt, (vt * (tInInsp / (tInsp - tPause))));
              const pResist = (currentFlow / 60) * resistance;
              const pElast = currentVol / compliance;
              const effortScoop = (patientEffort > 6) ? -patientEffort * Math.sin(inspProgress * Math.PI) * 0.8 : 0;
              currentP = peep + pResist + pElast + effortScoop + triggerDip;
            } else {
              currentFlow = 0;
              currentVol = vt;
              currentP = stats.pPlat;
            }
          } else if (activeMode === 'PCV') {
            const riseFraction = Math.min(1, tInInsp / Math.max(0.05, riseTime));
            currentP = peep + pinsp * riseFraction + triggerDip;
            const deltaP = pinsp;
            currentFlow = (deltaP / resistance) * 60 * Math.exp(-tInInsp / tau);
            currentVol = deltaP * compliance * (1 - Math.exp(-tInInsp / tau));
          } else if (activeMode === 'PSV') {
            const riseFraction = Math.min(1, tInInsp / Math.max(0.05, riseTime));
            currentP = peep + psup * riseFraction + triggerDip;
            const deltaP = psup + patientEffort * 0.5;
            currentFlow = (deltaP / resistance) * 60 * Math.exp(-tInInsp / tau);
            currentVol = deltaP * compliance * (1 - Math.exp(-tInInsp / tau));
          } else { // PRVC
            currentP = peep + (stats.pPlat - peep) * (1 - Math.exp(-tInInsp / (tau * 0.7))) + triggerDip;
            currentFlow = flow * Math.exp(-tInInsp / (tau * 1.2));
            currentVol = vt * (tInInsp / tInsp);
          }
        } else {
          // Expiratória
          const tInExp = cycleTime - tInsp;
          const peakExpFlow = -(stats.effectiveVt / (tau * 1000)) * 60;
          currentFlow = peakExpFlow * Math.exp(-tInExp / tau);
          currentVol = stats.effectiveVt * Math.exp(-tInExp / tau);
          const autoPeepDecay = stats.estimatedAutoPeep * Math.exp(-tInExp / (tau * 1.5));
          currentP = peep + autoPeepDecay;
        }

        const bioNoise = (Math.sin(localTime * 35) * 0.1) + (Math.random() * 0.08);
        currentP += bioNoise;

        const maxPoints = Math.floor(width / 2);
        simRef.current.historyP.push(currentP);
        simRef.current.historyF.push(currentFlow);
        simRef.current.historyV.push(currentVol);

        if (simRef.current.historyP.length > maxPoints) {
          simRef.current.historyP.shift();
          simRef.current.historyF.shift();
          simRef.current.historyV.shift();
        }

        simRef.current.loopPoints.push({ p: currentP, f: currentFlow, v: currentVol });
        if (simRef.current.loopPoints.length > 200) {
          simRef.current.loopPoints.shift();
        }
      }

      // RENDERIZAÇÃO ESTILO MONITOR MÉDICO TOPO DE LINHA
      // Fundo Preto Profundo com sutil gradiente
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, '#070a12');
      bgGrad.addColorStop(1, '#05070d');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Grid de Alta Precisão (Escala Milimétrica)
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
      ctx.lineWidth = 0.5;
      for (let x = 0; x < width; x += 30) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += 24) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Linhas divisórias das 3 seções com glow sutil
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.8)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, panelHeight);
      ctx.lineTo(width, panelHeight);
      ctx.moveTo(0, panelHeight * 2);
      ctx.lineTo(width, panelHeight * 2);
      ctx.stroke();

      const histP = simRef.current.historyP;
      const histF = simRef.current.historyF;
      const histV = simRef.current.historyV;
      const len = histP.length;

      // 1. CURVA DE PRESSÃO Paw (Amarelo / Âmbar Médico)
      const pScaleY = panelHeight / 55;
      const pZeroY = panelHeight - 16;

      // Header do Canal Paw
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 12px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText('Paw', 14, 20);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText('cmH2O', 44, 20);
      ctx.fillStyle = '#64748b';
      ctx.fillText(`Pico: ${stats.pPeak}  Platô: ${stats.pPlat}  PEEP: ${peep}`, 110, 20);

      // Linha PEEP tracejada
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.25)';
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(0, pZeroY - peep * pScaleY);
      ctx.lineTo(width, pZeroY - peep * pScaleY);
      ctx.stroke();
      ctx.setLineDash([]);

      if (len > 1) {
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.2;
        ctx.shadowColor = 'rgba(251, 191, 36, 0.6)';
        ctx.shadowBlur = 6;
        ctx.beginPath();
        for (let i = 0; i < len; i++) {
          const x = (i / len) * width;
          const y = pZeroY - (histP[i] * pScaleY);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // 2. CURVA DE FLUXO Flow (Ciano Neon)
      const fZeroY = panelHeight + panelHeight / 2;
      const fScaleY = (panelHeight / 2 - 16) / 75;

      ctx.fillStyle = '#22d3ee';
      ctx.font = 'bold 12px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText('Fluxo', 14, panelHeight + 20);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText('L/min', 56, panelHeight + 20);
      ctx.fillStyle = '#64748b';
      ctx.fillText(`Insp: +${flow}  Exp: ${stats.estimatedAutoPeep > 0 ? `AutoPEEP +${stats.estimatedAutoPeep}` : 'Livre'}`, 110, panelHeight + 20);

      // Linha Zero de Fluxo
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.25)';
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(0, fZeroY);
      ctx.lineTo(width, fZeroY);
      ctx.stroke();
      ctx.setLineDash([]);

      if (len > 1) {
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2.2;
        ctx.shadowColor = 'rgba(34, 211, 238, 0.6)';
        ctx.shadowBlur = 6;
        ctx.beginPath();
        for (let i = 0; i < len; i++) {
          const x = (i / len) * width;
          const y = fZeroY - (histF[i] * fScaleY);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // 3. CURVA DE VOLUME (Verde Esmeralda)
      const vZeroY = height - 16;
      const vScaleY = (panelHeight - 26) / 750;

      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 12px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText('Volume', 14, panelHeight * 2 + 20);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText('mL', 62, panelHeight * 2 + 20);
      ctx.fillStyle = '#64748b';
      ctx.fillText(`VTe: ${stats.effectiveVt} (${stats.effectiveVtKg} mL/kg)  VE: ${stats.minuteVolume} L/min`, 110, panelHeight * 2 + 20);

      if (len > 1) {
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2.2;
        ctx.shadowColor = 'rgba(52, 211, 153, 0.6)';
        ctx.shadowBlur = 6;
        ctx.beginPath();
        for (let i = 0; i < len; i++) {
          const x = (i / len) * width;
          const y = vZeroY - (histV[i] * vScaleY);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // Linha de Varredura Branca Vertical (Sweep Cursor)
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 4;
      ctx.beginPath();
      ctx.moveTo(width - 2, 0);
      ctx.lineTo(width - 2, height);
      ctx.stroke();
      ctx.shadowBlur = 0;

      animationFrameId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animationFrameId);
  }, [viewMode, isPaused, activeMode, vt, fr, peep, fio2, flow, flowWave, tinsp, pinsp, psup, tPause, triggerSens, esens, riseTime, compliance, resistance, patientEffort, spontaneousRate, deadSpace, stats, isInspHoldActive, isExpHoldActive]);

  // Loop de Renderização das Alças (Loops P-V e F-V)
  useEffect(() => {
    if (viewMode !== 'loops') return;
    const canvas = loopCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;
    const halfWidth = width / 2;

    let loopFrameId: number;

    const drawLoops = () => {
      ctx.fillStyle = '#070a12';
      ctx.fillRect(0, 0, width, height);

      // Linha divisória
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(halfWidth, 0);
      ctx.lineTo(halfWidth, height);
      ctx.stroke();

      const points = simRef.current.loopPoints;

      // 1. Alça Pressão-Volume
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      ctx.fillText('Alça Pressão - Volume (P-V)', 18, 26);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.fillText(`Complacência Estática: ${stats.cStat} mL/cmH2O`, 18, 42);

      const pvZeroX = 40;
      const pvZeroY = height - 40;
      const pvScaleX = (halfWidth - 70) / 55;
      const pvScaleY = (height - 80) / 750;

      ctx.strokeStyle = 'rgba(30, 41, 59, 0.8)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pvZeroX, 60);
      ctx.lineTo(pvZeroX, pvZeroY);
      ctx.lineTo(halfWidth - 20, pvZeroY);
      ctx.stroke();

      ctx.fillStyle = '#64748b';
      ctx.font = '9px monospace';
      ctx.fillText('Paw (cmH2O) →', halfWidth - 110, pvZeroY + 24);
      ctx.fillText('↑ Vol (mL)', pvZeroX - 10, 56);

      if (points.length > 3) {
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.2;
        ctx.shadowColor = 'rgba(251, 191, 36, 0.7)';
        ctx.shadowBlur = 6;
        ctx.beginPath();
        for (let i = 0; i < points.length; i++) {
          const pt = points[i];
          const x = pvZeroX + pt.p * pvScaleX;
          const y = pvZeroY - pt.v * pvScaleY;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // 2. Alça Fluxo-Volume
      ctx.fillStyle = '#22d3ee';
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      ctx.fillText('Alça Fluxo - Volume (F-V)', halfWidth + 18, 26);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.fillText(`Resistência: ${stats.raw} cmH2O/L/s`, halfWidth + 18, 42);

      const fvZeroY = height / 2;
      const fvScaleX = (halfWidth - 80) / 750;
      const fvScaleY = (height / 2 - 50) / 75;

      ctx.strokeStyle = 'rgba(30, 41, 59, 0.8)';
      ctx.beginPath();
      ctx.moveTo(halfWidth + 30, fvZeroY);
      ctx.lineTo(width - 20, fvZeroY);
      ctx.stroke();

      ctx.fillStyle = '#64748b';
      ctx.font = '9px monospace';
      ctx.fillText('Insp (+)', halfWidth + 30, fvZeroY - 12);
      ctx.fillText('Exp (-)', halfWidth + 30, fvZeroY + 20);
      ctx.fillText('Volume (mL) →', width - 100, fvZeroY - 12);

      if (points.length > 3) {
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2.2;
        ctx.shadowColor = 'rgba(34, 211, 238, 0.7)';
        ctx.shadowBlur = 6;
        ctx.beginPath();
        for (let i = 0; i < points.length; i++) {
          const pt = points[i];
          const x = halfWidth + 40 + pt.v * fvScaleX;
          const y = fvZeroY - pt.f * fvScaleY;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      loopFrameId = requestAnimationFrame(drawLoops);
    };

    drawLoops();
    return () => cancelAnimationFrame(loopFrameId);
  }, [viewMode, stats]);

  // Manobras
  const triggerInspHold = () => {
    setIsInspHoldActive(true);
    setHoldCountdown(3);
    const iv = setInterval(() => {
      setHoldCountdown((c) => {
        if (c <= 1) {
          clearInterval(iv);
          setIsInspHoldActive(false);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  };

  const triggerExpHold = () => {
    setIsExpHoldActive(true);
    setHoldCountdown(3);
    const iv = setInterval(() => {
      setHoldCountdown((c) => {
        if (c <= 1) {
          clearInterval(iv);
          setIsExpHoldActive(false);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  };

  return (
    <div 
      ref={containerRef}
      className={`flex flex-col bg-[#070a13] text-slate-100 font-sans select-none transition-all duration-300 ${
        isFullscreen ? 'fixed inset-0 z-[9999] h-screen w-screen p-3 overflow-y-auto' : 'rounded-3xl border border-slate-800/90 shadow-2xl p-3 sm:p-5 min-h-[90vh]'
      }`}
    >
      {/* 1. BARRA SUPERIOR DO VENTILADOR (TOP STATUS & HARDWARE STRIP) */}
      <div className="bg-[#0b101d] border border-slate-800/80 rounded-2xl p-3 mb-3 shadow-lg flex flex-wrap items-center justify-between gap-3">
        
        {/* Lado Esquerdo: Identidade do Dispositivo & Voltar */}
        <div className="flex items-center gap-3">
          <button 
            onClick={onBack}
            className="w-9 h-9 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-300 flex items-center justify-center transition-all hover:scale-105 active:scale-95 shadow-sm"
            title="Voltar ao Portal"
          >
            <i className="fas fa-chevron-left text-xs"></i>
          </button>
          
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-600 via-brand-600 to-emerald-500 text-white flex items-center justify-center text-sm shadow-md shadow-brand-500/20">
              <i className="fas fa-lungs animate-pulse"></i>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-black tracking-tight text-white uppercase font-mono">VENT-SIM</span>
                <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-[10px] font-black uppercase tracking-wider">
                  ADULTO UTI
                </span>
                <span className="hidden md:inline px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px] font-mono">
                  v3.4 PRO
                </span>
              </div>
              <div className="text-[11px] text-slate-400 flex items-center gap-2">
                <span>{gender === 'M' ? 'Homem' : 'Mulher'}, {heightCm}cm</span>
                <span className="text-slate-600">•</span>
                <span className="text-brand-400 font-semibold">PBW {predictedWeight} kg</span>
              </div>
            </div>
          </div>
        </div>

        {/* Centro: Faixa de Alarme / Status Fisiológico */}
        <div className="flex-1 max-w-xl">
          {activeAlarms.length > 0 ? (
            <div className={`flex items-center justify-between px-3 py-1.5 rounded-xl border transition-all ${
              alarmSilenced ? 'bg-amber-950/40 border-amber-500/40 text-amber-300' : 'bg-rose-950/60 border-rose-500/60 text-rose-200 animate-pulse'
            }`}>
              <div className="flex items-center gap-2 text-xs font-bold truncate">
                <i className={`fas ${alarmSilenced ? 'fa-bell-slash text-amber-400' : 'fa-exclamation-triangle text-rose-400'}`}></i>
                <span className="truncate">{activeAlarms[0]}</span>
                {activeAlarms.length > 1 && (
                  <span className="px-1.5 py-0.2 bg-black/40 rounded text-[10px]">+{activeAlarms.length - 1}</span>
                )}
              </div>
              <button 
                onClick={() => setAlarmSilenced(!alarmSilenced)}
                className="px-2 py-0.5 rounded bg-black/40 hover:bg-black/60 text-[10px] font-black uppercase tracking-wider transition-all shrink-0 ml-2"
              >
                {alarmSilenced ? 'Ativar Áudio' : 'Silenciar 2m'}
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-3 px-3 py-1.5 rounded-xl bg-emerald-950/20 border border-emerald-500/20 text-emerald-400 text-xs font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              <span>Parâmetros Estáveis • Ventilação Adequada</span>
            </div>
          )}
        </div>

        {/* Lado Direito: Ações Rápidas, Visão e Tela Inteira */}
        <div className="flex items-center gap-2">
          {/* Seletor de Visão */}
          <div className="flex bg-slate-900/90 p-0.5 rounded-xl border border-slate-800 text-xs">
            <button
              onClick={() => setViewMode('curves')}
              className={`px-2.5 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                viewMode === 'curves' ? 'bg-brand-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Curvas de Pressão, Fluxo e Volume"
            >
              <i className="fas fa-chart-line text-[11px]"></i>
              <span className="hidden sm:inline">Curvas</span>
            </button>

            <button
              onClick={() => setViewMode('loops')}
              className={`px-2.5 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                viewMode === 'loops' ? 'bg-brand-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Alças Pressão-Volume e Fluxo-Volume"
            >
              <i className="fas fa-circle-notch text-[11px]"></i>
              <span className="hidden sm:inline">Alças</span>
            </button>

            <button
              onClick={() => setViewMode('dynamic_lung')}
              className={`px-2.5 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                viewMode === 'dynamic_lung' ? 'bg-brand-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Pulmão Anatômico Dinâmico 2D"
            >
              <i className="fas fa-lungs text-[11px]"></i>
              <span className="hidden sm:inline">Pulmão</span>
            </button>

            <button
              onClick={() => setViewMode('mechanics')}
              className={`px-2.5 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                viewMode === 'mechanics' ? 'bg-brand-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Calculadora & Gasometria Completa"
            >
              <i className="fas fa-flask text-[11px]"></i>
              <span className="hidden sm:inline">Gasometria</span>
            </button>
          </div>

          {/* Congelar */}
          <button
            onClick={() => setIsPaused(!isPaused)}
            className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-all text-xs ${
              isPaused ? 'bg-amber-500 border-amber-400 text-black font-black' : 'bg-slate-900 border-slate-700/80 text-slate-300 hover:bg-slate-800'
            }`}
            title={isPaused ? "Retomar Varredura" : "Congelar Ondas para Medição"}
          >
            <i className={`fas ${isPaused ? 'fa-play' : 'fa-pause'}`}></i>
          </button>

          {/* BOTÃO TELA INTEIRA (SOLICITADO PELO USUÁRIO) */}
          <button
            onClick={toggleFullscreen}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white text-xs font-black uppercase tracking-wider transition-all shadow-md shadow-brand-600/30 flex items-center gap-2 active:scale-95"
            title={isFullscreen ? "Sair da Tela Inteira (ESC)" : "Expandir para Tela Inteira"}
          >
            <i className={`fas ${isFullscreen ? 'fa-compress' : 'fa-expand'}`}></i>
            <span className="hidden sm:inline">{isFullscreen ? 'Sair' : 'Tela Inteira'}</span>
          </button>
        </div>
      </div>

      {/* 2. BARRA DE CENÁRIOS CLÍNICOS RÁPIDOS */}
      <div className="bg-[#0b101d]/90 border border-slate-800/80 rounded-2xl px-3 py-2 mb-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400 shrink-0 pr-2 border-r border-slate-800">
          <i className="fas fa-stethoscope text-brand-400"></i>
          <span className="text-[10px] uppercase tracking-wider">Cenários:</span>
        </div>
        
        {PRESETS.map((p) => {
          const isActive = activePresetId === p.id;
          return (
            <button
              key={p.id}
              onClick={() => handleSelectPreset(p)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-2 shrink-0 ${
                isActive
                  ? 'bg-brand-600 text-white shadow-md shadow-brand-600/30 ring-1 ring-brand-400'
                  : 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-800/80'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${
                p.badgeColor === 'emerald' ? 'bg-emerald-400' :
                p.badgeColor === 'rose' ? 'bg-rose-400' :
                p.badgeColor === 'amber' ? 'bg-amber-400' :
                p.badgeColor === 'cyan' ? 'bg-cyan-400' : 'bg-purple-400'
              }`}></span>
              <span>{p.name.split('(')[0]}</span>
            </button>
          );
        })}

        <button
          onClick={() => setShowPatientDrawer(!showPatientDrawer)}
          className="ml-auto px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-brand-400 text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5"
        >
          <i className="fas fa-sliders text-xs"></i>
          <span>Ajustar Paciente</span>
        </button>
      </div>

      {/* DRAWER EXPANSÍVEL: AJUSTES DA MECÂNICA DO PACIENTE */}
      {showPatientDrawer && (
        <div className="bg-[#0e1424] border border-brand-500/30 rounded-2xl p-4 mb-3 shadow-xl animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
            <h4 className="text-xs font-black uppercase text-brand-400 tracking-wider flex items-center gap-2">
              <i className="fas fa-user-injured"></i> Biomecânica & Drive do Paciente
            </h4>
            <button 
              onClick={() => setShowPatientDrawer(false)}
              className="text-slate-400 hover:text-white text-xs"
            >
              <i className="fas fa-times"></i>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
            {/* Complacência */}
            <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
              <div className="flex justify-between text-slate-400">
                <span className="font-bold">Complacência (Cst)</span>
                <span className="text-amber-400 font-mono font-black">{compliance}</span>
              </div>
              <input 
                type="range" min={10} max={100} step={2} value={compliance} 
                onChange={(e) => setCompliance(parseInt(e.target.value))}
                className="w-full accent-amber-500 mt-2 cursor-pointer"
              />
              <span className="text-[10px] text-slate-500">mL/cmH2O (N: 50-80)</span>
            </div>

            {/* Resistência */}
            <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
              <div className="flex justify-between text-slate-400">
                <span className="font-bold">Resistência (Raw)</span>
                <span className="text-cyan-400 font-mono font-black">{resistance}</span>
              </div>
              <input 
                type="range" min={4} max={40} step={1} value={resistance} 
                onChange={(e) => setResistance(parseInt(e.target.value))}
                className="w-full accent-cyan-500 mt-2 cursor-pointer"
              />
              <span className="text-[10px] text-slate-500">cmH2O/L/s (N: &lt;10)</span>
            </div>

            {/* Esforço do Paciente (Pmus) */}
            <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
              <div className="flex justify-between text-slate-400">
                <span className="font-bold">Drive / Pmus</span>
                <span className="text-purple-400 font-mono font-black">{patientEffort}</span>
              </div>
              <input 
                type="range" min={0} max={25} step={1} value={patientEffort} 
                onChange={(e) => setPatientEffort(parseInt(e.target.value))}
                className="w-full accent-purple-500 mt-2 cursor-pointer"
              />
              <span className="text-[10px] text-slate-500">cmH2O (0 = Curarizado)</span>
            </div>

            {/* FR Espontânea */}
            <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
              <div className="flex justify-between text-slate-400">
                <span className="font-bold">FR Própria</span>
                <span className="text-white font-mono font-black">{spontaneousRate}</span>
              </div>
              <input 
                type="range" min={0} max={35} step={1} value={spontaneousRate} 
                onChange={(e) => setSpontaneousRate(parseInt(e.target.value))}
                className="w-full accent-white mt-2 cursor-pointer"
              />
              <span className="text-[10px] text-slate-500">rpm adicionais</span>
            </div>

            {/* Altura */}
            <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
              <div className="flex justify-between text-slate-400">
                <span className="font-bold">Altura</span>
                <span className="text-brand-400 font-mono font-black">{heightCm} cm</span>
              </div>
              <input 
                type="range" min={140} max={205} step={1} value={heightCm} 
                onChange={(e) => setHeightCm(parseInt(e.target.value))}
                className="w-full accent-brand-500 mt-2 cursor-pointer"
              />
              <span className="text-[10px] text-slate-500">PBW: {predictedWeight} kg</span>
            </div>

            {/* Sexo Biológico */}
            <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800 flex flex-col justify-between">
              <span className="text-slate-400 font-bold">Sexo Biológico</span>
              <div className="grid grid-cols-2 gap-1 mt-1">
                <button
                  onClick={() => setGender('M')}
                  className={`py-1 rounded text-[11px] font-black ${gender === 'M' ? 'bg-brand-600 text-white' : 'bg-slate-900 text-slate-400'}`}
                >
                  Masc
                </button>
                <button
                  onClick={() => setGender('F')}
                  className={`py-1 rounded text-[11px] font-black ${gender === 'F' ? 'bg-pink-600 text-white' : 'bg-slate-900 text-slate-400'}`}
                >
                  Fem
                </button>
              </div>
              <span className="text-[10px] text-slate-500">Fórmula ARDSNet</span>
            </div>
          </div>
        </div>
      )}

      {/* 3. GRID CENTRAL: TELA DO MONITOR (70%) + PAINEL NUMÉRICO DIGITAL (30%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1">
        
        {/* ÁREA PRINCIPAL DO MONITOR (8 COLS) */}
        <div className="lg:col-span-8 xl:col-span-9 flex flex-col gap-3">
          
          {/* BARRA DE SELEÇÃO DE MODO & MANOBRAS */}
          <div className="bg-[#0b101d] border border-slate-800/80 rounded-2xl p-2.5 flex flex-wrap items-center justify-between gap-2 shadow-inner">
            {/* Modos Ventilatórios */}
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">MODO:</span>
              {(['VCV', 'PCV', 'PSV', 'PRVC'] as VentMode[]).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setActiveMode(mode)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-black tracking-wider transition-all ${
                    activeMode === mode
                      ? 'bg-brand-600 text-white shadow-md shadow-brand-600/40 ring-2 ring-brand-400/60 scale-105'
                      : 'bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            {/* Manobras Diagnósticas */}
            <div className="flex items-center gap-2">
              <button
                onClick={triggerInspHold}
                disabled={isInspHoldActive || activeMode === 'PSV'}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 shadow-sm ${
                  isInspHoldActive
                    ? 'bg-emerald-600 border-emerald-400 text-white animate-pulse'
                    : 'bg-slate-900 hover:bg-slate-800 border-slate-700/80 text-emerald-400 disabled:opacity-40'
                }`}
                title="Pausa Inspiratória de 3s (Mede Pressão de Platô e Cst)"
              >
                <i className="fas fa-hand-paper text-xs"></i>
                <span>Pausa Insp {isInspHoldActive && `(${holdCountdown}s)`}</span>
              </button>

              <button
                onClick={triggerExpHold}
                disabled={isExpHoldActive}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 shadow-sm ${
                  isExpHoldActive
                    ? 'bg-amber-600 border-amber-400 text-white animate-pulse'
                    : 'bg-slate-900 hover:bg-slate-800 border-slate-700/80 text-amber-400 disabled:opacity-40'
                }`}
                title="Pausa Expiratória de 3s (Mede Auto-PEEP intrínseco)"
              >
                <i className="fas fa-lungs text-xs"></i>
                <span>Pausa Exp {isExpHoldActive && `(${holdCountdown}s)`}</span>
              </button>
            </div>
          </div>

          {/* DISPLAY PRINCIPAL DO OSCILOSCÓPIO / PULMÃO */}
          <div className="relative flex-1 min-h-[360px] lg:min-h-[400px] rounded-2xl overflow-hidden border border-slate-800/90 shadow-2xl bg-[#070a13] flex flex-col justify-center">
            {viewMode === 'curves' && (
              <canvas ref={canvasRef} className="w-full h-full block cursor-crosshair" />
            )}

            {viewMode === 'loops' && (
              <canvas ref={loopCanvasRef} className="w-full h-full block cursor-crosshair" />
            )}

            {viewMode === 'dynamic_lung' && (
              <div className="p-6 h-full flex flex-col items-center justify-center gap-6">
                <div className="text-center">
                  <h3 className="text-sm font-black uppercase text-brand-400 tracking-wider font-mono">
                    Visualizador Pulmonar Dinâmico (Mecânica 2D)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Insuflando {stats.effectiveVt} mL a cada ciclo de {(60/stats.totalFR).toFixed(1)} segundos
                  </p>
                </div>

                <div className="relative flex items-center justify-center w-64 h-64 bg-slate-900/60 rounded-full border border-slate-800 shadow-inner">
                  {/* Pulmão 2D com animação suave */}
                  <div 
                    className="transition-all duration-300 ease-out flex items-center justify-center"
                    style={{
                      transform: `scale(${1 + (stats.effectiveVt / 1000) * 0.45})`,
                      filter: compliance < 30 ? 'hue-rotate(300deg)' : resistance > 20 ? 'hue-rotate(45deg)' : 'none'
                    }}
                  >
                    <i className="fas fa-lungs text-7xl text-brand-400 opacity-90 drop-shadow-[0_0_20px_rgba(59,130,246,0.5)]"></i>
                  </div>

                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-slate-950/80 border border-slate-800 text-[11px] font-mono text-slate-300">
                    ΔP: <span className={stats.drivingPressure > 15 ? 'text-rose-400 font-bold' : 'text-emerald-400'}>{stats.drivingPressure} cmH2O</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 max-w-lg w-full text-center text-xs">
                  <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Estado Parenquimatoso</span>
                    <span className="font-bold text-white mt-1 block">
                      {compliance < 25 ? 'Pulmão Rígido (SDRA)' : compliance > 65 ? 'Hiperinsuflado' : 'Fisiológico'}
                    </span>
                  </div>
                  <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Resistência de Vias</span>
                    <span className="font-bold text-white mt-1 block">
                      {resistance > 20 ? 'Broncoespasmo Grave' : resistance > 12 ? 'Resistência Aumentada' : 'Normal'}
                    </span>
                  </div>
                  <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Trabalho Respiratório</span>
                    <span className="font-bold text-white mt-1 block">
                      {patientEffort > 10 ? 'Alto Esforço (Tiragem)' : patientEffort > 3 ? 'Espontâneo Leve' : 'Passivo / Sedado'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {viewMode === 'mechanics' && (
              <div className="p-6 h-full overflow-y-auto max-h-[460px]">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Card Gasometria Arterial Estimada */}
                  <div className="bg-[#0b101d] p-4 rounded-2xl border border-slate-800">
                    <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
                      <h4 className="text-xs font-black uppercase text-rose-400 tracking-wider flex items-center gap-2">
                        <i className="fas fa-tint"></i> Gasometria Arterial Estimada
                      </h4>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-400">
                        FiO2: {fio2}%
                      </span>
                    </div>

                    <div className="space-y-2.5 text-xs">
                      <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded-xl border border-slate-800/80">
                        <span className="text-slate-400 font-medium">pH Arterial:</span>
                        <span className={`font-mono font-black text-sm ${stats.ph < 7.30 ? 'text-rose-400' : stats.ph > 7.45 ? 'text-amber-400' : 'text-emerald-400'}`}>
                          {stats.ph}
                        </span>
                      </div>
                      <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded-xl border border-slate-800/80">
                        <span className="text-slate-400 font-medium">PaCO2:</span>
                        <span className={`font-mono font-black text-sm ${stats.paCO2 > 45 ? 'text-amber-400' : stats.paCO2 < 35 ? 'text-cyan-400' : 'text-emerald-400'}`}>
                          {stats.paCO2} mmHg
                        </span>
                      </div>
                      <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded-xl border border-slate-800/80">
                        <span className="text-slate-400 font-medium">PaO2:</span>
                        <span className={`font-mono font-black text-sm ${stats.paO2 < 60 ? 'text-rose-400' : 'text-emerald-400'}`}>
                          {stats.paO2} mmHg
                        </span>
                      </div>
                      <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded-xl border border-slate-800/80">
                        <span className="text-slate-400 font-medium">Relação P/F (PaO2/FiO2):</span>
                        <span className={`font-mono font-black text-sm ${stats.pfRatio < 200 ? 'text-rose-400' : stats.pfRatio < 300 ? 'text-amber-400' : 'text-emerald-400'}`}>
                          {stats.pfRatio} {stats.pfRatio < 200 ? '(SDRA Moderada/Grave)' : '(Adequada)'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded-xl border border-slate-800/80">
                        <span className="text-slate-400 font-medium">SpO2 Calculada:</span>
                        <span className="font-mono font-black text-sm text-emerald-400">
                          {stats.spo2}%
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Mecânica & Índices Ventilatórios */}
                  <div className="bg-[#0b101d] p-4 rounded-2xl border border-slate-800">
                    <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
                      <h4 className="text-xs font-black uppercase text-cyan-400 tracking-wider flex items-center gap-2">
                        <i className="fas fa-calculator"></i> Índices de Mecânica & Desmame
                      </h4>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-400">
                        Constante τ: {stats.tau}s
                      </span>
                    </div>

                    <div className="space-y-2.5 text-xs">
                      <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded-xl border border-slate-800/80">
                        <span className="text-slate-400 font-medium">Driving Pressure (ΔP = Pplat - PEEP):</span>
                        <span className={`font-mono font-black text-sm ${stats.drivingPressure > 15 ? 'text-rose-400 font-bold' : 'text-emerald-400'}`}>
                          {stats.drivingPressure} cmH2O {stats.drivingPressure > 15 ? '(Risco Barotrauma)' : '(Seguro)'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded-xl border border-slate-800/80">
                        <span className="text-slate-400 font-medium">Índice de Tobin (RSBI = f/Vt):</span>
                        <span className={`font-mono font-black text-sm ${stats.tobinIndex > 105 ? 'text-rose-400' : 'text-emerald-400'}`}>
                          {stats.tobinIndex} rpm/L {stats.tobinIndex <= 105 ? '(Favorável Desmame)' : '(Alto risco de falha)'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded-xl border border-slate-800/80">
                        <span className="text-slate-400 font-medium">Auto-PEEP Estimada:</span>
                        <span className={`font-mono font-black text-sm ${stats.estimatedAutoPeep > 3 ? 'text-amber-400' : 'text-slate-300'}`}>
                          +{stats.estimatedAutoPeep} cmH2O
                        </span>
                      </div>
                      <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded-xl border border-slate-800/80">
                        <span className="text-slate-400 font-medium">Relação I:E:</span>
                        <span className="font-mono font-black text-sm text-brand-400">
                          {stats.ieRatio}
                        </span>
                      </div>
                      <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded-xl border border-slate-800/80">
                        <span className="text-slate-400 font-medium">Volume Minuto Total:</span>
                        <span className="font-mono font-black text-sm text-white">
                          {stats.minuteVolume} L/min
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* HUD Overlay de Status Rápido no Canto Superior Direito */}
            <div className="absolute top-3 right-3 flex items-center gap-2 bg-slate-900/85 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-800/80 text-[11px] font-mono text-slate-300 shadow-md">
              <span className="text-amber-400 font-bold">Paw: {stats.pPeak}</span>
              <span className="text-slate-600">|</span>
              <span className="text-cyan-400 font-bold">Flow: {flow}L</span>
              <span className="text-slate-600">|</span>
              <span className="text-emerald-400 font-bold">Vt: {stats.effectiveVt}mL</span>
            </div>
          </div>
        </div>

        {/* PAINEL DIGITAL LATERAL DIREITO: TELEMETRIA EM TEMPO REAL (4 COLS) */}
        <div className="lg:col-span-4 xl:col-span-3 flex flex-col gap-2.5">
          <div className="bg-[#0b101d] border border-slate-800/80 rounded-2xl p-3 shadow-lg flex-1 flex flex-col justify-between gap-2.5">
            
            <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
              <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
                <i className="fas fa-tv text-brand-400"></i> Monitor Digital UTI
              </span>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-500/30">
                AO VIVO
              </span>
            </div>

            {/* Grid 2x3 de Valores Numéricos com Cores Padrão UTI */}
            <div className="grid grid-cols-2 gap-2">
              
              {/* 1. PRESSÃO DE PICO */}
              <div className="bg-[#070a13] p-2.5 rounded-xl border border-amber-500/20 flex flex-col justify-between relative overflow-hidden">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] font-black uppercase text-amber-400 tracking-wider">P. Pico</span>
                  <span className="text-[9px] text-slate-500 font-mono">cmH2O</span>
                </div>
                <div className="text-2xl font-black font-mono text-amber-400 my-0.5 tracking-tight drop-shadow-[0_0_8px_rgba(251,191,36,0.3)]">
                  {stats.pPeak}
                </div>
                <div className="text-[9px] text-slate-400 flex justify-between">
                  <span>Platô: {stats.pPlat}</span>
                  <span>PEEP: {peep}</span>
                </div>
              </div>

              {/* 2. DRIVING PRESSURE */}
              <div className={`p-2.5 rounded-xl border flex flex-col justify-between relative overflow-hidden ${
                stats.drivingPressure > 15 
                  ? 'bg-rose-950/30 border-rose-500/40' 
                  : 'bg-[#070a13] border-emerald-500/20'
              }`}>
                <div className="flex justify-between items-start">
                  <span className={`text-[10px] font-black uppercase tracking-wider ${stats.drivingPressure > 15 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    ΔP (Drive)
                  </span>
                  <span className="text-[9px] text-slate-500 font-mono">cmH2O</span>
                </div>
                <div className={`text-2xl font-black font-mono my-0.5 tracking-tight ${stats.drivingPressure > 15 ? 'text-rose-400 drop-shadow-[0_0_8px_rgba(244,63,94,0.4)]' : 'text-emerald-400'}`}>
                  {stats.drivingPressure}
                </div>
                <div className="text-[9px] text-slate-400">
                  {stats.drivingPressure > 15 ? 'Alvo: < 15 cmH2O' : 'Protetor'}
                </div>
              </div>

              {/* 3. VOLUME CORRENTE */}
              <div className="bg-[#070a13] p-2.5 rounded-xl border border-emerald-500/20 flex flex-col justify-between">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] font-black uppercase text-emerald-400 tracking-wider">VTe</span>
                  <span className="text-[9px] text-slate-500 font-mono">mL</span>
                </div>
                <div className="text-2xl font-black font-mono text-emerald-400 my-0.5 tracking-tight drop-shadow-[0_0_8px_rgba(52,211,153,0.3)]">
                  {stats.effectiveVt}
                </div>
                <div className="text-[9px] text-slate-400 flex justify-between">
                  <span>{stats.effectiveVtKg} mL/kg</span>
                  <span>PBW: {predictedWeight}kg</span>
                </div>
              </div>

              {/* 4. VOLUME MINUTO */}
              <div className="bg-[#070a13] p-2.5 rounded-xl border border-cyan-500/20 flex flex-col justify-between">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] font-black uppercase text-cyan-400 tracking-wider">V. Minuto</span>
                  <span className="text-[9px] text-slate-500 font-mono">L/min</span>
                </div>
                <div className="text-2xl font-black font-mono text-cyan-400 my-0.5 tracking-tight drop-shadow-[0_0_8px_rgba(34,211,238,0.3)]">
                  {stats.minuteVolume}
                </div>
                <div className="text-[9px] text-slate-400 flex justify-between">
                  <span>FR: {stats.totalFR} rpm</span>
                  <span>I:E {stats.ieRatio}</span>
                </div>
              </div>

              {/* 5. COMPLACÊNCIA ESTÁTICA */}
              <div className="bg-[#070a13] p-2.5 rounded-xl border border-slate-800 flex flex-col justify-between">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] font-black uppercase text-slate-300 tracking-wider">C. Estática</span>
                  <span className="text-[9px] text-slate-500 font-mono">mL/cm</span>
                </div>
                <div className="text-xl font-black font-mono text-slate-200 my-0.5 tracking-tight">
                  {stats.cStat}
                </div>
                <div className="text-[9px] text-slate-500">
                  Normal: 50-80
                </div>
              </div>

              {/* 6. RESISTÊNCIA DE VIAS */}
              <div className="bg-[#070a13] p-2.5 rounded-xl border border-slate-800 flex flex-col justify-between">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] font-black uppercase text-slate-300 tracking-wider">Resistência</span>
                  <span className="text-[9px] text-slate-500 font-mono">cm/L/s</span>
                </div>
                <div className={`text-xl font-black font-mono my-0.5 tracking-tight ${stats.raw > 15 ? 'text-amber-400' : 'text-slate-200'}`}>
                  {stats.raw}
                </div>
                <div className="text-[9px] text-slate-500">
                  Auto-PEEP: +{stats.estimatedAutoPeep}
                </div>
              </div>

            </div>

            {/* MINI STRIP GASOMÉTRICO INTEGRADO */}
            <div className="bg-[#070a13] p-2.5 rounded-xl border border-slate-800/90 text-xs">
              <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider mb-1.5 flex items-center justify-between">
                <span>Gasometria e Troca</span>
                <span className="text-rose-400 font-mono">FiO2 {fio2}%</span>
              </div>
              <div className="grid grid-cols-4 gap-1 text-center font-mono">
                <div className="bg-slate-900/90 p-1.5 rounded border border-slate-800">
                  <span className="text-[9px] text-slate-500 block">pH</span>
                  <span className="font-bold text-white">{stats.ph}</span>
                </div>
                <div className="bg-slate-900/90 p-1.5 rounded border border-slate-800">
                  <span className="text-[9px] text-slate-500 block">PaCO2</span>
                  <span className="font-bold text-white">{stats.paCO2}</span>
                </div>
                <div className="bg-slate-900/90 p-1.5 rounded border border-slate-800">
                  <span className="text-[9px] text-slate-500 block">PaO2</span>
                  <span className="font-bold text-white">{stats.paO2}</span>
                </div>
                <div className="bg-slate-900/90 p-1.5 rounded border border-slate-800">
                  <span className="text-[9px] text-slate-500 block">SpO2</span>
                  <span className="font-bold text-emerald-400">{stats.spo2}%</span>
                </div>
              </div>
            </div>

            {/* Dica Rápida do Cenário Atual */}
            <div className="bg-slate-900/70 p-2.5 rounded-xl border border-slate-800/80 text-[11px] text-slate-300">
              <span className="font-bold text-brand-400 block mb-0.5">
                <i className="fas fa-lightbulb mr-1"></i> Dica Clínica:
              </span>
              <p className="line-clamp-2 text-slate-400 text-[10px] leading-relaxed">
                {PRESETS.find(p => p.id === activePresetId)?.clinicalNote || 'Mantenha vigilância constante da mecânica pulmonar.'}
              </p>
            </div>

          </div>
        </div>

      </div>

      {/* 4. PAINEL DE CONTROLE VENTILATÓRIO INFERIOR (TACTILE ROTARY & SLIDERS) */}
      <div className="bg-[#0b101d] border border-slate-800/90 rounded-2xl p-3 sm:p-4 mt-3 shadow-xl">
        <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
          <h3 className="text-xs font-black uppercase text-slate-300 tracking-wider flex items-center gap-2">
            <i className="fas fa-sliders-h text-brand-400"></i> Parâmetros Ventilatórios ({activeMode})
          </h3>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[10px] text-slate-400">Atalho VT:</span>
            <button 
              onClick={() => setVt(Math.round(predictedWeight * 4))}
              className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[10px] font-mono text-slate-300"
            >
              4 mL/kg
            </button>
            <button 
              onClick={() => setVt(Math.round(predictedWeight * 6))}
              className="px-2 py-0.5 rounded bg-brand-600/30 hover:bg-brand-600/50 border border-brand-500/40 text-[10px] font-mono text-brand-300 font-bold"
            >
              6 mL/kg (Padrão)
            </button>
            <button 
              onClick={() => setVt(Math.round(predictedWeight * 8))}
              className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[10px] font-mono text-slate-300"
            >
              8 mL/kg
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
          
          {/* VCV: Volume Corrente (VT) */}
          {activeMode === 'VCV' && (
            <div className="bg-[#070a13] p-3 rounded-xl border border-slate-800 flex flex-col justify-between">
              <div className="flex justify-between items-center text-slate-400">
                <span className="font-bold">VT (mL)</span>
                <span className="text-emerald-400 font-black font-mono text-sm">{vt}</span>
              </div>
              <input 
                type="range" min={200} max={750} step={10} value={vt} 
                onChange={(e) => setVt(parseInt(e.target.value))}
                className="w-full accent-emerald-500 mt-2 cursor-pointer"
              />
              <div className="flex justify-between text-[9px] text-slate-500 mt-1">
                <span>{vtPerKg} mL/kg</span>
                <span>Alvo 6: {(predictedWeight*6).toFixed(0)}mL</span>
              </div>
            </div>
          )}

          {/* PCV: Pressão Inspiratória (Pinsp) */}
          {activeMode === 'PCV' && (
            <div className="bg-[#070a13] p-3 rounded-xl border border-slate-800 flex flex-col justify-between">
              <div className="flex justify-between items-center text-slate-400">
                <span className="font-bold">Δ Pinsp (cmH2O)</span>
                <span className="text-amber-400 font-black font-mono text-sm">{pinsp}</span>
              </div>
              <input 
                type="range" min={6} max={35} step={1} value={pinsp} 
                onChange={(e) => setPinsp(parseInt(e.target.value))}
                className="w-full accent-amber-500 mt-2 cursor-pointer"
              />
              <span className="text-[9px] text-slate-500 mt-1">Pmax: {peep + pinsp} cmH2O</span>
            </div>
          )}

          {/* PSV: Pressão de Suporte (Δ PS) */}
          {activeMode === 'PSV' && (
            <div className="bg-[#070a13] p-3 rounded-xl border border-slate-800 flex flex-col justify-between">
              <div className="flex justify-between items-center text-slate-400">
                <span className="font-bold">Δ PS (cmH2O)</span>
                <span className="text-cyan-400 font-black font-mono text-sm">{psup}</span>
              </div>
              <input 
                type="range" min={4} max={25} step={1} value={psup} 
                onChange={(e) => setPsup(parseInt(e.target.value))}
                className="w-full accent-cyan-500 mt-2 cursor-pointer"
              />
              <span className="text-[9px] text-slate-500 mt-1">Pico: {peep + psup} cmH2O</span>
            </div>
          )}

          {/* Frequência Respiratória (FR) */}
          <div className="bg-[#070a13] p-3 rounded-xl border border-slate-800 flex flex-col justify-between">
            <div className="flex justify-between items-center text-slate-400">
              <span className="font-bold">FR (rpm)</span>
              <span className="text-white font-black font-mono text-sm">{fr}</span>
            </div>
            <input 
              type="range" min={8} max={38} step={1} value={fr} 
              onChange={(e) => setFr(parseInt(e.target.value))}
              className="w-full accent-brand-500 mt-2 cursor-pointer"
            />
            <span className="text-[9px] text-slate-500 mt-1">FR Total: {stats.totalFR} rpm</span>
          </div>

          {/* PEEP */}
          <div className="bg-[#070a13] p-3 rounded-xl border border-slate-800 flex flex-col justify-between">
            <div className="flex justify-between items-center text-slate-400">
              <span className="font-bold">PEEP (cmH2O)</span>
              <span className="text-amber-400 font-black font-mono text-sm">{peep}</span>
            </div>
            <input 
              type="range" min={0} max={24} step={1} value={peep} 
              onChange={(e) => setPeep(parseInt(e.target.value))}
              className="w-full accent-amber-500 mt-2 cursor-pointer"
            />
            <span className="text-[9px] text-slate-500 mt-1">AutoPEEP: +{stats.estimatedAutoPeep}</span>
          </div>

          {/* FiO2 */}
          <div className="bg-[#070a13] p-3 rounded-xl border border-slate-800 flex flex-col justify-between">
            <div className="flex justify-between items-center text-slate-400">
              <span className="font-bold">FiO2 (%)</span>
              <span className="text-rose-400 font-black font-mono text-sm">{fio2}%</span>
            </div>
            <input 
              type="range" min={21} max={100} step={1} value={fio2} 
              onChange={(e) => setFio2(parseInt(e.target.value))}
              className="w-full accent-rose-500 mt-2 cursor-pointer"
            />
            <span className="text-[9px] text-slate-500 mt-1">PaO2 estimada: ~{stats.paO2}</span>
          </div>

          {/* VCV: Fluxo Inspiratório */}
          {activeMode === 'VCV' && (
            <div className="bg-[#070a13] p-3 rounded-xl border border-slate-800 flex flex-col justify-between">
              <div className="flex justify-between items-center text-slate-400">
                <span className="font-bold">Fluxo (L/min)</span>
                <span className="text-cyan-400 font-black font-mono text-sm">{flow}</span>
              </div>
              <input 
                type="range" min={25} max={90} step={5} value={flow} 
                onChange={(e) => setFlow(parseInt(e.target.value))}
                className="w-full accent-cyan-500 mt-2 cursor-pointer"
              />
              <div className="flex items-center gap-1 mt-1">
                <button
                  onClick={() => setFlowWave('desacelerado')}
                  className={`flex-1 py-0.5 rounded text-[9px] font-bold ${flowWave === 'desacelerado' ? 'bg-cyan-600 text-white' : 'bg-slate-900 text-slate-400'}`}
                >
                  Desac.
                </button>
                <button
                  onClick={() => setFlowWave('quadrado')}
                  className={`flex-1 py-0.5 rounded text-[9px] font-bold ${flowWave === 'quadrado' ? 'bg-cyan-600 text-white' : 'bg-slate-900 text-slate-400'}`}
                >
                  Quad.
                </button>
              </div>
            </div>
          )}

          {/* PCV/PRVC: Tempo Inspiratório (Tinsp) */}
          {(activeMode === 'PCV' || activeMode === 'PRVC') && (
            <div className="bg-[#070a13] p-3 rounded-xl border border-slate-800 flex flex-col justify-between">
              <div className="flex justify-between items-center text-slate-400">
                <span className="font-bold">T. Insp (s)</span>
                <span className="text-purple-400 font-black font-mono text-sm">{tinsp}s</span>
              </div>
              <input 
                type="range" min={0.4} max={2.5} step={0.05} value={tinsp} 
                onChange={(e) => setTinsp(parseFloat(e.target.value))}
                className="w-full accent-purple-500 mt-2 cursor-pointer"
              />
              <span className="text-[9px] text-slate-500 mt-1">I:E: {stats.ieRatio}</span>
            </div>
          )}

          {/* PSV: Ciclagem (Esens %) */}
          {activeMode === 'PSV' && (
            <div className="bg-[#070a13] p-3 rounded-xl border border-slate-800 flex flex-col justify-between">
              <div className="flex justify-between items-center text-slate-400">
                <span className="font-bold">Ciclagem (Esens)</span>
                <span className="text-cyan-400 font-black font-mono text-sm">{esens}%</span>
              </div>
              <input 
                type="range" min={10} max={60} step={5} value={esens} 
                onChange={(e) => setEsens(parseInt(e.target.value))}
                className="w-full accent-cyan-500 mt-2 cursor-pointer"
              />
              <span className="text-[9px] text-slate-500 mt-1">% do pico de fluxo</span>
            </div>
          )}

          {/* Sensibilidade do Disparo (Trigger) */}
          <div className="bg-[#070a13] p-3 rounded-xl border border-slate-800 flex flex-col justify-between">
            <div className="flex justify-between items-center text-slate-400">
              <span className="font-bold">Trigger (Sens)</span>
              <span className="text-brand-400 font-black font-mono text-sm">{triggerSens}</span>
            </div>
            <input 
              type="range" min={0.5} max={6.0} step={0.5} value={triggerSens} 
              onChange={(e) => setTriggerSens(parseFloat(e.target.value))}
              className="w-full accent-brand-500 mt-2 cursor-pointer"
            />
            <span className="text-[9px] text-slate-500 mt-1">L/min (Fluxo)</span>
          </div>

        </div>
      </div>

    </div>
  );
};

export default VMSimulatorView;
