
import React, { useState, useMemo } from 'react';

const getIdealWeight = (heightCm: number, gender: 'M' | 'F'): number | null => {
  if (!heightCm || heightCm < 140) return null;
  // Fórmula de Devine para Adultos
  const baseWeight = gender === 'M' ? 50 : 45.5;
  const weight = baseWeight + 0.91 * (heightCm - 152.4);
  return parseFloat(weight.toFixed(1));
};

const CalculatorsView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [activeTab, setActiveTab] = useState<'gas' | 'mec' | 'des'>('gas');

  // Gasometria
  const [ph, setPh] = useState('');
  const [paco2, setPaco2] = useState('');
  const [hco3, setHco3] = useState('');
  const [pao2, setPao2] = useState('');
  const [fio2, setFio2] = useState('');
  const [paco2Desejado, setPaco2Desejado] = useState('40');
  const [veAtual, setVeAtual] = useState('');
  const [idade, setIdade] = useState('50');
  const [altitude, setAltitude] = useState('0');

  // Mecânica
  const [pPlato, setPPlato] = useState('');
  const [pPico, setPPico] = useState('');
  const [vCorrente, setVCorrente] = useState('');
  const [peep, setPeep] = useState('5');
  const [fluxo, setFluxo] = useState('60');
  const [frMec, setFrMec] = useState('20');
  const [tInsp, setTInsp] = useState('1.0');
  const [altura, setAltura] = useState('');
  const [genero, setGenero] = useState<'M' | 'F'>('M');

  // Desmame
  const [frEsp, setFrEsp] = useState('');
  const [vtEsp, setVtEsp] = useState('');
  const [pimax, setPimax] = useState('');
  const [p01, setP01] = useState('');
  const [cv, setCv] = useState('');

  const gasResults = useMemo(() => {
    const p = parseFloat(ph);
    const co2 = parseFloat(paco2);
    const h = parseFloat(hco3);
    const fi = parseFloat(fio2) / 100;
    const po2 = parseFloat(pao2);
    const ve = parseFloat(veAtual);
    const target = parseFloat(paco2Desejado);
    const age = parseFloat(idade);
    const alt = parseFloat(altitude);

    if (isNaN(p) || isNaN(co2)) return null;

    let disturbio = "Normal";
    let analise = "";
    
    if (p < 7.35) {
      if (co2 > 45) {
        disturbio = "Acidose Respiratória";
        const hAgudo = 24 + ((co2 - 40) / 10);
        const hCronico = 24 + (3.5 * (co2 - 40) / 10);
        if (h && Math.abs(h - hAgudo) <= 2) analise = "Provável Acidose Respiratória Aguda.";
        else if (h && Math.abs(h - hCronico) <= 2) analise = "Provável Acidose Respiratória Crônica.";
      } else {
        disturbio = "Acidose Metabólica";
        if (h) {
          const pco2Esp = (1.5 * h) + 8;
          if (co2 > pco2Esp + 2) analise = "Acidose Metabólica com Acidose Respiratória associada.";
          else if (co2 < pco2Esp - 2) analise = "Acidose Metabólica com Alcalose Respiratória associada.";
          else analise = "Acidose Metabólica com compensação respiratória adequada.";
        }
      }
    } else if (p > 7.45) {
      if (co2 < 35) {
        disturbio = "Alcalose Respiratória";
        const hAgudo = 24 - (2 * (40 - co2) / 10);
        const hCronico = 24 - (5 * (40 - co2) / 10);
        if (h && Math.abs(h - hAgudo) <= 2) analise = "Provável Alcalose Respiratória Aguda.";
        else if (h && Math.abs(h - hCronico) <= 2) analise = "Provável Alcalose Respiratória Crônica.";
      } else {
        disturbio = "Alcalose Metabólica";
        if (h) {
          const pco2Esp = (0.7 * h) + 20;
          if (co2 < pco2Esp - 5) analise = "Alcalose Metabólica com Alcalose Respiratória associada.";
          else if (co2 > pco2Esp + 5) analise = "Alcalose Metabólica com Acidose Respiratória associada.";
          else analise = "Alcalose Metabólica com compensação respiratória adequada.";
        }
      }
    }

    const po2Ideal = 100 - (0.3 * age) - ((alt / 1000) * 10);

    return {
      disturbio,
      analise,
      po2Ideal: po2Ideal.toFixed(1),
      pf: fi > 0 ? Math.round(po2 / fi) : null,
      veDesejado: (ve > 0 && target > 0) ? (ve * co2 / target).toFixed(1) : null,
      gap: fi > 0 ? Math.round((fi * 713) - co2 - po2) : null 
    };
  }, [ph, paco2, hco3, pao2, fio2, veAtual, paco2Desejado, idade, altitude]);

  const mecResults = useMemo(() => {
    const plato = parseFloat(pPlato);
    const pico = parseFloat(pPico);
    const vt = parseFloat(vCorrente);
    const p = parseFloat(peep);
    const fl = parseFloat(fluxo) / 60; 
    const rr = parseFloat(frMec);
    const h = parseFloat(altura);
    const weight = getIdealWeight(h, genero);
    
    const res: any = { weight };
    
    if (!isNaN(plato) && !isNaN(vt) && (plato - p) !== 0) {
      res.compl = (vt / (plato - p)).toFixed(1);
      res.dp = plato - p;
    }
    
    if (!isNaN(pico) && !isNaN(plato) && fl > 0) { 
      res.resist = ((pico - plato) / fl).toFixed(1); 
    }

    if (res.compl && res.resist) {
      res.tau = ((parseFloat(res.compl) / 1000) * parseFloat(res.resist)).toFixed(2);
      res.tExpMin = (3 * parseFloat(res.tau)).toFixed(2);
    }

    if (!isNaN(plato) && !isNaN(vt) && !isNaN(rr) && !isNaN(p)) {
      res.power = (0.098 * (vt / 1000) * rr * (plato - (p / 2))).toFixed(1);
    }

    if (weight) {
      res.ml6 = Math.round(weight * 6);
      res.ml8 = Math.round(weight * 8);
      res.atualMlKg = vt > 0 ? (vt / weight).toFixed(1) : null;
    }
    return res;
  }, [pPlato, pPico, vCorrente, peep, fluxo, frMec, altura, genero]);

  const desResults = useMemo(() => {
    const fr = parseFloat(frEsp);
    const vt = parseFloat(vtEsp) / 1000; 
    const pi = parseFloat(pimax);
    const p0 = parseFloat(p01);
    const cVital = parseFloat(cv);

    return { 
      tobin: (fr > 0 && vt > 0) ? Math.round(fr / vt) : null,
      pimax: pi,
      p01: p0,
      cv: cVital
    };
  }, [frEsp, vtEsp, pimax, p01, cv]);

  return (
    <div className="flex flex-col h-full animate-fadeIn pb-20 font-sans">
      <div className="flex items-center gap-4 mb-8">
        <button onClick={onBack} className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:text-indigo-600 transition-all shadow-sm">
          <i className="fas fa-arrow-left"></i>
        </button>
        <div>
          <h2 className="text-3xl font-display font-bold text-slate-800 dark:text-white leading-none uppercase">Calculadora Clínica <span className="text-indigo-500">Adulto</span></h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest mt-2">Suporte à decisão • Fisioterapia Respiratória</p>
        </div>
      </div>

      <div className="flex bg-slate-200 dark:bg-slate-800 p-1.5 rounded-3xl mb-8 w-fit mx-auto shadow-inner">
        {[
          { id: 'gas', label: 'Gasometria', icon: '🧪' },
          { id: 'mec', label: 'Mecânica', icon: '💨' },
          { id: 'des', label: 'Desmame', icon: '🔄' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-8 py-3 rounded-2xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 ${activeTab === tab.id ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}`}
          >
            <span>{tab.icon}</span> {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-6xl mx-auto w-full">
        <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] p-8 border border-slate-200 dark:border-slate-700 shadow-sm space-y-6">
          <h3 className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-[0.2em] mb-4">Parâmetros de Entrada</h3>
          
          {activeTab === 'gas' && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-600 dark:text-slate-400 uppercase ml-1">pH</label>
                <input type="number" step="0.01" value={ph} onChange={e => setPh(e.target.value)} placeholder="7.40" className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl font-bold border-none outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-100" />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-600 dark:text-slate-400 uppercase ml-1">PaCO₂ (mmHg)</label>
                <input type="number" value={paco2} onChange={e => setPaco2(e.target.value)} placeholder="40" className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl font-bold border-none outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-100" />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-600 dark:text-slate-400 uppercase ml-1">HCO₃ (mEq/L)</label>
                <input type="number" value={hco3} onChange={e => setHco3(e.target.value)} placeholder="24" className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl font-bold border-none outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-100" />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-600 dark:text-slate-400 uppercase ml-1">PaO₂ (mmHg)</label>
                <input type="number" value={pao2} onChange={e => setPao2(e.target.value)} placeholder="90" className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl font-bold border-none outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-100" />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-600 dark:text-slate-400 uppercase ml-1">FiO₂ (%)</label>
                <input type="number" value={fio2} onChange={e => setFio2(e.target.value)} placeholder="40" className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl font-bold border-none outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-100" />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-600 dark:text-slate-400 uppercase ml-1">V. Minuto Atual (L/min)</label>
                <input type="number" value={veAtual} onChange={e => setVeAtual(e.target.value)} placeholder="6.0" className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl font-bold border-none outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-100" />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-600 dark:text-slate-400 uppercase ml-1">Idade (anos)</label>
                <input type="number" value={idade} onChange={e => setIdade(e.target.value)} placeholder="50" className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl font-bold border-none outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-100" />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-600 dark:text-slate-400 uppercase ml-1">Altitude (m)</label>
                <input type="number" value={altitude} onChange={e => setAltitude(e.target.value)} placeholder="0" className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl font-bold border-none outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-100" />
              </div>
              <div className="col-span-2 space-y-1">
                <label className="text-[9px] font-bold text-slate-600 dark:text-slate-400 uppercase ml-1">PaCO₂ Alvo (mmHg)</label>
                <input type="number" value={paco2Desejado} onChange={e => setPaco2Desejado(e.target.value)} className="w-full p-4 bg-indigo-50 dark:bg-indigo-900/40 rounded-2xl font-black text-indigo-600 dark:text-indigo-300 outline-none border-none" />
              </div>
            </div>
          )}

          {activeTab === 'mec' && (
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 flex gap-2 mb-2">
                 <button type="button" onClick={() => setGenero('M')} className={`flex-1 py-3 rounded-xl font-bold text-xs border-2 transition-all ${genero === 'M' ? 'bg-indigo-600 border-indigo-600 text-white shadow-md' : 'bg-slate-50 text-slate-400 border-transparent'}`}>Masculino</button>
                 <button type="button" onClick={() => setGenero('F')} className={`flex-1 py-3 rounded-xl font-bold text-xs border-2 transition-all ${genero === 'F' ? 'bg-indigo-600 border-indigo-600 text-white shadow-md' : 'bg-slate-50 text-slate-400 border-transparent'}`}>Feminino</button>
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-600 dark:text-slate-400 uppercase ml-1">P. Platô (cmH₂O)</label>
                <input type="number" value={pPlato} onChange={e => setPPlato(e.target.value)} className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl font-bold border-none outline-none text-slate-800 dark:text-slate-100" />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-600 dark:text-slate-400 uppercase ml-1">P. Pico (cmH₂O)</label>
                <input type="number" value={pPico} onChange={e => setPPico(e.target.value)} className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl font-bold border-none outline-none text-slate-800 dark:text-slate-100" />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-600 dark:text-slate-400 uppercase ml-1">V. Corrente (mL)</label>
                <input type="number" value={vCorrente} onChange={e => setVCorrente(e.target.value)} className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl font-bold border-none outline-none text-slate-800 dark:text-slate-100" />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-600 dark:text-slate-400 uppercase ml-1">PEEP (cmH₂O)</label>
                <input type="number" value={peep} onChange={e => setPeep(e.target.value)} className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl font-bold border-none outline-none text-slate-800 dark:text-slate-100" />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-600 dark:text-slate-400 uppercase ml-1">Fluxo (L/min)</label>
                <input type="number" value={fluxo} onChange={e => setFluxo(e.target.value)} className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl font-bold border-none outline-none text-slate-800 dark:text-slate-100" />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-600 dark:text-slate-400 uppercase ml-1">FR Mecânica (irpm)</label>
                <input type="number" value={frMec} onChange={e => setFrMec(e.target.value)} className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl font-bold border-none outline-none text-slate-800 dark:text-slate-100" />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-600 dark:text-slate-400 uppercase ml-1">T. Insp (s)</label>
                <input type="number" step="0.1" value={tInsp} onChange={e => setTInsp(e.target.value)} className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl font-bold border-none outline-none text-slate-800 dark:text-slate-100" />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-indigo-600 dark:text-indigo-400 uppercase ml-1">Estatura (cm)</label>
                <input type="number" value={altura} onChange={e => setAltura(e.target.value)} className="w-full p-4 bg-indigo-50 dark:bg-indigo-900/40 rounded-2xl font-black text-indigo-600 dark:text-indigo-300 outline-none" />
              </div>
            </div>
          )}

          {activeTab === 'des' && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-600 dark:text-slate-400 uppercase ml-1">FR Espontânea</label>
                <input type="number" value={frEsp} onChange={e => setFrEsp(e.target.value)} placeholder="Ex: 25" className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl font-bold border-none outline-none text-slate-800 dark:text-slate-100" />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-600 dark:text-slate-400 uppercase ml-1">VT Espontâneo (mL)</label>
                <input type="number" value={vtEsp} onChange={e => setVtEsp(e.target.value)} placeholder="Ex: 300" className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl font-bold border-none outline-none text-slate-800 dark:text-slate-100" />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-600 dark:text-slate-400 uppercase ml-1">PImáx (cmH₂O)</label>
                <input type="number" value={pimax} onChange={e => setPimax(e.target.value)} placeholder="Ex: -30" className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl font-bold border-none outline-none text-slate-800 dark:text-slate-100" />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-600 dark:text-slate-400 uppercase ml-1">P0.1 (cmH₂O)</label>
                <input type="number" value={p01} onChange={e => setP01(e.target.value)} placeholder="Ex: 2.0" className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl font-bold border-none outline-none text-slate-800 dark:text-slate-100" />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-600 dark:text-slate-400 uppercase ml-1">Cap. Vital (mL)</label>
                <input type="number" value={cv} onChange={e => setCv(e.target.value)} placeholder="Ex: 1500" className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl font-bold border-none outline-none text-slate-800 dark:text-slate-100" />
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-indigo-600 dark:bg-indigo-700 rounded-[2.5rem] p-10 text-white shadow-xl shadow-indigo-200 dark:shadow-none relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform"><i className="fas fa-microscope text-7xl"></i></div>
            <h3 className="text-xl font-display font-bold mb-8 text-white">Análise Clínica</h3>
            
            {activeTab === 'gas' && (gasResults ? (
               <div className="space-y-6 animate-fadeIn">
                  <div className="flex justify-between items-center border-b border-white/20 pb-4">
                    <span className="text-xs font-bold uppercase opacity-70 text-white">Distúrbio:</span>
                    <span className="text-xl font-black text-white">{gasResults.disturbio}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                     <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl">
                        <p className="text-[10px] font-bold uppercase opacity-70 mb-1 text-white">Relação P/F</p>
                        <p className={`text-2xl font-black ${gasResults.pf && gasResults.pf < 200 ? 'text-amber-300' : 'text-white'}`}>{gasResults.pf || '--'}</p>
                     </div>
                     <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl">
                        <p className="text-[10px] font-bold uppercase opacity-70 mb-1 text-white">PaO₂ Esperada</p>
                        <p className="text-2xl font-black text-white">{gasResults.po2Ideal || '--'}</p>
                     </div>
                  </div>
                  <div className="p-4 bg-white/10 backdrop-blur-md rounded-2xl">
                     <p className="text-[10px] font-bold uppercase opacity-70 mb-1 text-white">Análise Clínica</p>
                     <p className="text-sm font-medium text-white">{gasResults.analise || "Equilíbrio ácido-base dentro da normalidade ou compensado."}</p>
                  </div>
                  {gasResults.veDesejado && (
                    <div className="p-5 bg-white text-indigo-700 rounded-3xl border-l-8 border-indigo-400 shadow-lg">
                       <p className="text-[10px] font-black uppercase tracking-widest mb-1">Ajuste de Ventilação</p>
                       <p className="text-sm font-bold">Para PaCO₂ de {paco2Desejado}mmHg, ajuste o Volume Minuto para <span className="text-2xl font-black">{gasResults.veDesejado}</span> L/min.</p>
                    </div>
                  )}
               </div>
            ) : <p className="opacity-60 italic font-bold text-white">Informe pH e PaCO₂ para análise...</p>)}

            {activeTab === 'mec' && (mecResults.compl || mecResults.resist ? (
               <div className="space-y-6 animate-fadeIn">
                  <div className="grid grid-cols-2 gap-4">
                     <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl">
                        <p className="text-[10px] font-bold uppercase opacity-70 mb-1 text-white">Complacência Estática</p>
                        <p className="text-2xl font-black text-white">{mecResults.compl || '--'} <small className="text-[10px]">mL/cmH₂O</small></p>
                     </div>
                     <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl">
                        <p className="text-[10px] font-bold uppercase opacity-70 mb-1 text-white">Drive Pressure</p>
                        <p className={`text-2xl font-black ${mecResults.dp > 15 ? 'text-rose-300' : 'text-emerald-300'}`}>{mecResults.dp || '--'} <small className="text-[10px]">cmH₂O</small></p>
                     </div>
                     <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl">
                        <p className="text-[10px] font-bold uppercase opacity-70 mb-1 text-white">Mechanical Power</p>
                        <p className={`text-2xl font-black ${mecResults.power > 17 ? 'text-amber-300' : 'text-white'}`}>{mecResults.power || '--'} <small className="text-[10px]">J/min</small></p>
                     </div>
                     <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl">
                        <p className="text-[10px] font-bold uppercase opacity-70 mb-1 text-white">Constante de Tempo (τ)</p>
                        <p className="text-2xl font-black text-white">{mecResults.tau || '--'} <small className="text-[10px]">s</small></p>
                     </div>
                  </div>
                  <div className="p-4 bg-white/10 backdrop-blur-md rounded-2xl">
                     <p className="text-[10px] font-bold uppercase opacity-70 mb-1 text-white">Análise Clínica</p>
                     <p className="text-sm font-medium text-white">
                        {mecResults.dp > 15 ? "⚠️ Drive Pressure elevada (>15). Risco de VILI." : "✅ Drive Pressure protetora."} 
                        {mecResults.power > 17 ? " ⚠️ Mechanical Power elevado (>17 J/min)." : ""}
                        {mecResults.tExpMin ? ` Tempo expiratório mínimo sugerido: ${mecResults.tExpMin}s.` : ""}
                     </p>
                  </div>
                  {mecResults.weight && (
                    <div className="p-6 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-[2rem] shadow-lg border-l-8 border-cyan-400">
                        <p className="text-[10px] font-black text-indigo-700 dark:text-indigo-400 uppercase tracking-widest mb-2">Peso Predito (Devine): {mecResults.weight} kg</p>
                        <div className="grid grid-cols-3 gap-4 text-center mt-4">
                           <div><p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">6 mL/kg</p><p className="text-lg font-black text-indigo-600 dark:text-indigo-300">{mecResults.ml6}mL</p></div>
                           <div className="border-x border-slate-100 dark:border-slate-800"><p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">8 mL/kg</p><p className="text-lg font-black text-indigo-600 dark:text-indigo-300">{mecResults.ml8}mL</p></div>
                           <div><p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">Atual</p><p className={`text-lg font-black ${mecResults.atualMlKg > 8 ? 'text-rose-600' : 'text-emerald-600'}`}>{mecResults.atualMlKg || '--'} <small className="text-[8px]">ml/kg</small></p></div>
                        </div>
                    </div>
                  )}
               </div>
            ) : <p className="opacity-60 italic font-bold text-white">Informe os parâmetros para cálculos mecânicos...</p>)}

            {activeTab === 'des' && (desResults.tobin ? (
               <div className="space-y-6 animate-fadeIn">
                  <div className="text-center p-6 bg-white/10 rounded-[2.5rem] border-2 border-white/20">
                     <p className="text-[10px] font-black uppercase tracking-widest opacity-70 mb-2 text-white">Índice de Tobin (f/VT)</p>
                     <h4 className="text-6xl font-display font-bold text-white">{desResults.tobin}</h4>
                     <p className="mt-2 text-sm font-bold text-white">
                        {desResults.tobin < 105 ? '✅ Preditor de Sucesso' : '❌ Alto Risco de Falha'}
                     </p>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                     <div className="bg-white/10 p-3 rounded-xl text-center">
                        <p className="text-[8px] font-bold uppercase opacity-70 text-white">PImáx</p>
                        <p className={`text-lg font-black ${desResults.pimax <= -20 ? 'text-emerald-300' : 'text-rose-300'}`}>{desResults.pimax || '--'}</p>
                     </div>
                     <div className="bg-white/10 p-3 rounded-xl text-center">
                        <p className="text-[8px] font-bold uppercase opacity-70 text-white">P0.1</p>
                        <p className={`text-lg font-black ${desResults.p01 <= 4 ? 'text-emerald-300' : 'text-amber-300'}`}>{desResults.p01 || '--'}</p>
                     </div>
                     <div className="bg-white/10 p-3 rounded-xl text-center">
                        <p className="text-[8px] font-bold uppercase opacity-70 text-white">CV (mL)</p>
                        <p className={`text-lg font-black ${desResults.cv >= 1000 ? 'text-emerald-300' : 'text-rose-300'}`}>{desResults.cv || '--'}</p>
                     </div>
                  </div>
                  <div className="p-4 bg-white/10 backdrop-blur-md rounded-2xl">
                     <p className="text-[10px] font-bold uppercase opacity-70 mb-1 text-white">Análise Clínica</p>
                     <p className="text-sm font-medium text-white">
                        {desResults.tobin < 105 ? "Índice de Tobin favorável." : "Frequência respiratória alta para o volume gerado."}
                        {desResults.pimax > -20 ? " Fraqueza muscular inspiratória sugerida (PImáx > -20)." : ""}
                        {desResults.p01 > 4 ? " Drive respiratório elevado (P0.1 > 4)." : ""}
                     </p>
                  </div>

                  <div className="space-y-4 pt-4 border-t border-white/10">
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-indigo-300">Checklist Pré-TRE</h4>
                    <div className="space-y-2">
                      {[
                        "Causa da IR resolvida",
                        "Estabilidade Hemodinâmica",
                        "GCS ≥ 13",
                        "Secreções controladas"
                      ].map((item, i) => (
                        <div key={i} className="flex items-center gap-2 text-[10px] text-white/80">
                          <i className="fas fa-check-circle text-indigo-400"></i>
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>
               </div>
            ) : <p className="opacity-60 italic font-bold text-white">Calcule o f/VT informando FR e Volume...</p>)}
          </div>

          <div className="bg-slate-900 text-white p-8 rounded-[2.5rem] shadow-sm">
             <div className="flex items-center gap-4 mb-4">
                <i className="fas fa-info-circle text-indigo-400"></i>
                <h4 className="text-xs font-black uppercase tracking-widest text-indigo-300">Referência Bibliográfica</h4>
             </div>
             <p className="text-[11px] text-slate-400 leading-relaxed italic opacity-80">
               {activeTab === 'gas' ? '"Acid-base balance: Stewart vs. traditional approaches. PaO2 esperada: 100 - 0.3 x idade - 0.04 x altitude."' : 
                activeTab === 'mec' ? '"ARDS Network (2000): Protective ventilation. Drive Pressure: Alvo < 15. Mechanical Power: Alvo < 17 J/min."' : 
                '"Yang & Tobin (1991): RSBI < 105. PImáx <= -20. P0.1: 0.5-1.5 cmH2O."'}
             </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CalculatorsView;
