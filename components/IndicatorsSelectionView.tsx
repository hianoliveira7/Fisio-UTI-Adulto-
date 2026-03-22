
import React, { useState, useEffect } from 'react';
import { fetchRealAnalytics } from '../services/api';
import ClinicalDashboard from './ClinicalDashboard';

interface Props {
  onBack: () => void;
}

const IndicatorsSelectionView: React.FC<Props> = ({ onBack }) => {
  const [mode, setMode] = useState<'selection' | 'global' | 'posto'>('selection');
  const [loading, setLoading] = useState(false);
  const [realAnalytics, setRealAnalytics] = useState<any>(null);
  const [dashMonth, setDashMonth] = useState(new Date().getMonth());
  const [dashYear, setDashYear] = useState(new Date().getFullYear());
  const [dashPosto, setDashPosto] = useState('1');

  const monthName = (m: number) => {
    const months = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
    return months[m];
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await fetchRealAnalytics(dashMonth + 1, dashYear, mode === 'global' ? 'global' : dashPosto);
      setRealAnalytics(data);
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (mode !== 'selection') {
      loadData();
    }
  }, [mode, dashMonth, dashYear, dashPosto]);

  if (mode === 'selection') {
    return (
      <div className="space-y-12 animate-fadeIn">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-display font-bold text-slate-800 dark:text-white">Indicadores Clínicos</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Selecione o tipo de visão que deseja analisar</p>
          </div>
          <button onClick={onBack} className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:text-brand-600 transition-all shadow-sm">
            <i className="fas fa-arrow-left"></i>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div 
            onClick={() => setMode('global')}
            className="group relative overflow-hidden rounded-[3rem] p-10 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl hover:shadow-2xl transition-all cursor-pointer hover:-translate-y-2"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-brand-500/5 rounded-full -mr-16 -mt-16 transition-transform group-hover:scale-150"></div>
            <div className="w-20 h-20 rounded-3xl bg-brand-600 text-white flex items-center justify-center text-3xl mb-8 shadow-lg shadow-brand-500/30">
              <i className="fas fa-globe-americas"></i>
            </div>
            <h3 className="text-2xl font-display font-bold text-slate-900 dark:text-white mb-4">Indicadores Globais</h3>
            <p className="text-slate-500 dark:text-slate-400 leading-relaxed mb-8">
              Visão consolidada de toda a unidade. Analise métricas de ocupação, mortalidade e performance funcional de forma agregada.
            </p>
            <div className="flex items-center text-brand-600 font-bold text-xs uppercase tracking-widest gap-2">
              Acessar Visão Global <i className="fas fa-arrow-right transition-transform group-hover:translate-x-2"></i>
            </div>
          </div>

          <div 
            onClick={() => setMode('posto')}
            className="group relative overflow-hidden rounded-[3rem] p-10 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl hover:shadow-2xl transition-all cursor-pointer hover:-translate-y-2"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full -mr-16 -mt-16 transition-transform group-hover:scale-150"></div>
            <div className="w-20 h-20 rounded-3xl bg-emerald-600 text-white flex items-center justify-center text-3xl mb-8 shadow-lg shadow-emerald-500/30">
              <i className="fas fa-hospital"></i>
            </div>
            <h3 className="text-2xl font-display font-bold text-slate-900 dark:text-white mb-4">Indicadores Locais</h3>
            <p className="text-slate-500 dark:text-slate-400 leading-relaxed mb-8">
              Detalhamento por posto assistencial. Compare o desempenho entre diferentes áreas da UTI e identifique gargalos específicos.
            </p>
            <div className="flex items-center text-emerald-600 font-bold text-xs uppercase tracking-widest gap-2">
              Acessar Visão por Posto <i className="fas fa-arrow-right transition-transform group-hover:translate-x-2"></i>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fadeIn">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <button onClick={() => setMode('selection')} className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400 hover:text-brand-600 transition-all">
            <i className="fas fa-chevron-left"></i>
          </button>
          <div>
            <h2 className="text-2xl font-display font-bold text-slate-800 dark:text-white">
              {mode === 'global' ? 'Indicadores Globais' : `Indicadores - Posto ${dashPosto}`}
            </h2>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[10px] font-black text-brand-600 uppercase tracking-widest">{monthName(dashMonth)} {dashYear}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {mode === 'posto' && (
            <div className="flex bg-white dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
              {['1', '2', '3', '4', '5'].map(p => (
                <button 
                  key={p} 
                  onClick={() => setDashPosto(p)}
                  className={`px-4 py-2 rounded-lg text-[10px] font-black transition-all ${dashPosto === p ? 'bg-brand-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
                >
                  P{p}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2 bg-white dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <button onClick={() => setDashMonth(prev => prev === 0 ? 11 : prev - 1)} className="w-8 h-8 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-400 transition-colors"><i className="fas fa-chevron-left"></i></button>
            <span className="text-[10px] font-black uppercase tracking-widest px-2 min-w-[80px] text-center">{monthName(dashMonth)}</span>
            <button onClick={() => setDashMonth(prev => prev === 11 ? 0 : prev + 1)} className="w-8 h-8 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-400 transition-colors"><i className="fas fa-chevron-right"></i></button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-24">
          <div className="w-16 h-16 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin mb-4"></div>
          <p className="text-sm font-bold text-slate-400 uppercase tracking-widest animate-pulse">Carregando Indicadores...</p>
        </div>
      ) : (
        <ClinicalDashboard data={realAnalytics} periodLabel={`${monthName(dashMonth)} ${dashYear}`} />
      )}
    </div>
  );
};

export default IndicatorsSelectionView;
