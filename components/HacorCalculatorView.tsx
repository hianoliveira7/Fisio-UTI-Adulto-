
import React, { useState, useMemo } from 'react';

const HacorCalculatorView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [hr, setHr] = useState<string>('');
  const [ph, setPh] = useState<string>('');
  const [gcs, setGcs] = useState<string>('');
  const [pf, setPf] = useState<string>('');
  const [rr, setRr] = useState<string>('');

  const scoreBreakdown = useMemo(() => {
    const results = { hr: 0, ph: 0, gcs: 0, pf: 0, rr: 0, total: 0 };
    
    const valHr = parseFloat(hr);
    const valPh = parseFloat(ph);
    const valGcs = parseFloat(gcs);
    const valPf = parseFloat(pf);
    const valRr = parseFloat(rr);

    // 1. Heart Rate (FC) - Padrão Adulto
    if (!isNaN(valHr)) {
      if (valHr >= 120) results.hr = 4;
    }

    // 2. pH Arterial
    if (!isNaN(valPh)) {
      if (valPh < 7.25) results.ph = 4;
      else if (valPh < 7.30) results.ph = 3;
      else if (valPh < 7.35) results.ph = 2;
    }

    // 3. Consciousness (GCS)
    if (!isNaN(valGcs)) {
      if (valGcs <= 12) results.gcs = 10;
      else if (valGcs <= 14) results.gcs = 5;
    }

    // 4. Oxygenation (P/F)
    if (!isNaN(valPf)) {
      if (valPf < 100) results.pf = 10;
      else if (valPf < 175) results.pf = 6;
      else if (valPf < 200) results.pf = 4;
      else if (valPf < 250) results.pf = 2;
    }

    // 5. Respiratory Rate (FR) - Padrão Adulto
    if (!isNaN(valRr)) {
      if (valRr >= 45) results.rr = 4;
      else if (valRr >= 40) results.rr = 3;
      else if (valRr >= 35) results.rr = 2;
      else if (valRr >= 30) results.rr = 1;
    }

    results.total = results.hr + results.ph + results.gcs + results.pf + results.rr;
    return results;
  }, [hr, ph, gcs, pf, rr]);

  const getRiskStatus = (score: number) => {
    if (score === 0) return { label: 'Aguardando Dados', color: 'text-slate-400', bg: 'bg-slate-50', icon: 'fa-calculator' };
    if (score <= 5) return { label: 'Baixo Risco', color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200', icon: 'fa-check-circle' };
    return { label: 'Alto Risco de Falha', color: 'text-rose-600', bg: 'bg-rose-50', border: 'border-rose-200', icon: 'fa-exclamation-triangle' };
  };

  const status = getRiskStatus(scoreBreakdown.total);

  return (
    <div className="flex flex-col h-full animate-fadeIn pb-20">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8 px-2">
        <button onClick={onBack} className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:text-indigo-600 transition-all shadow-sm">
          <i className="fas fa-arrow-left"></i>
        </button>
        <div>
          <h2 className="text-3xl font-display font-bold text-slate-800 dark:text-white leading-none uppercase">Score HACOR <span className="text-indigo-500">Adulto</span></h2>
          <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-2">Preditor de Falha de VNI em Adultos (Duan et al.)</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-6xl mx-auto w-full">
        
        {/* Painel de Inputs */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] p-8 border border-slate-100 dark:border-slate-700 shadow-sm">
            
            <label className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.2em] mb-6 block">Parâmetros Clínicos</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {[
                { id: 'hr', label: 'Freq. Cardíaca (bpm)', val: hr, set: setHr, icon: 'fa-heartbeat', color: 'text-rose-500', breakdown: scoreBreakdown.hr },
                { id: 'ph', label: 'pH Arterial', val: ph, set: setPh, icon: 'fa-vial', color: 'text-amber-500', breakdown: scoreBreakdown.ph },
                { id: 'gcs', label: 'Glasgow (GCS)', val: gcs, set: setGcs, icon: 'fa-brain', color: 'text-purple-500', breakdown: scoreBreakdown.gcs },
                { id: 'pf', label: 'Relação P/F', val: pf, set: setPf, icon: 'fa-wind', color: 'text-cyan-500', breakdown: scoreBreakdown.pf },
                { id: 'rr', label: 'Freq. Resp. (irpm)', val: rr, set: setRr, icon: 'fa-lungs', color: 'text-emerald-500', breakdown: scoreBreakdown.rr },
              ].map(field => (
                <div key={field.id} className="relative group">
                  <div className={`absolute left-4 top-1/2 -translate-y-1/2 ${field.color} opacity-40 group-focus-within:opacity-100 transition-opacity`}>
                    <i className={`fas ${field.icon}`}></i>
                  </div>
                  <input
                    type="number"
                    value={field.val}
                    onChange={e => field.set(e.target.value)}
                    placeholder={field.label}
                    className="w-full pl-12 pr-14 py-4 bg-slate-50 dark:bg-slate-900 rounded-2xl font-bold border-none outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                  />
                  {field.breakdown > 0 && (
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 bg-rose-500 text-white text-[10px] font-black px-2 py-1 rounded-lg animate-bounce">
                      +{field.breakdown}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white flex items-center gap-6 shadow-xl">
             <div className="w-16 h-16 rounded-2xl bg-indigo-500/20 flex items-center justify-center text-indigo-400 text-2xl">
                <i className="fas fa-history"></i>
             </div>
             <div>
                <h4 className="text-sm font-bold uppercase tracking-widest text-indigo-300">Tempo de Avaliação</h4>
                <p className="text-xs text-slate-400 leading-relaxed mt-1">Em adultos, o Score HACOR deve ser calculado preferencialmente <strong>1 hora após</strong> o início da VNI. Scores acima de 5 indicam risco de falha e necessidade de vigilância para IOT.</p>
             </div>
          </div>
        </div>

        {/* Painel de Resultados */}
        <div className="space-y-6">
          <div className={`${status.bg} ${status.border} border-4 rounded-[3rem] p-10 text-center shadow-xl transition-all duration-500 relative overflow-hidden`}>
            {scoreBreakdown.total > 0 && (
              <div className="absolute top-4 right-6 opacity-20 text-4xl rotate-12">
                <i className={`fas ${status.icon} ${status.color}`}></i>
              </div>
            )}
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 mb-4">Score Total</p>
            <h4 className={`text-8xl font-display font-bold ${status.color}`}>{scoreBreakdown.total}</h4>
            <div className={`mt-8 px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest inline-block border-2 ${status.color} ${status.border}`}>
              {status.label}
            </div>
            
            {scoreBreakdown.total > 5 && (
              <p className="mt-8 text-sm font-bold text-rose-700 dark:text-rose-400 leading-relaxed animate-pulse">
                Risco significativo de falha da VNI. Monitore sinais de exaustão e prepare material de via aérea invasiva.
              </p>
            )}
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] p-8 border border-slate-100 dark:border-slate-700 shadow-sm">
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6">Critérios de Pontuação (Adulto)</h4>
            <div className="space-y-4">
              <div className="flex justify-between items-center text-xs">
                 <span className="font-bold text-slate-600 dark:text-slate-300">P/F &lt; 100</span>
                 <span className="bg-rose-100 text-rose-600 px-2 py-0.5 rounded-lg font-black">10 pts</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                 <span className="font-bold text-slate-600 dark:text-slate-300">GCS &le; 12</span>
                 <span className="bg-rose-100 text-rose-600 px-2 py-0.5 rounded-lg font-black">10 pts</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                 <span className="font-bold text-slate-600 dark:text-slate-300">pH &lt; 7.25</span>
                 <span className="bg-amber-100 text-amber-600 px-2 py-0.5 rounded-lg font-black">4 pts</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                 <span className="font-bold text-slate-600 dark:text-slate-300">FC $\ge 120$ bpm</span>
                 <span className="bg-amber-100 text-amber-600 px-2 py-0.5 rounded-lg font-black">4 pts</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                 <span className="font-bold text-slate-600 dark:text-slate-300">FR $\ge 45$ irpm</span>
                 <span className="bg-amber-100 text-amber-600 px-2 py-0.5 rounded-lg font-black">4 pts</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default HacorCalculatorView;
