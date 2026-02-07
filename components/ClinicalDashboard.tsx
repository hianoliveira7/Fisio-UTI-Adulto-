
import React, { useState } from 'react';
import { AnalyticsData, ComparisonStats } from '../types';

interface Props {
  periodLabel: string;
  data: AnalyticsData | null;
}

const KPICard = ({ title, stats, icon, color }: { title: string, stats: ComparisonStats, icon: string, color: string }) => (
  <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm group hover:shadow-md transition-all">
    <div className="flex justify-between items-start mb-4">
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl shadow-inner ${color}`}>
        <i className={`fas ${icon}`}></i>
      </div>
      <div className={`px-2 py-1 rounded-lg text-[10px] font-black flex items-center gap-1 ${stats.percentChange >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
        <i className={`fas ${stats.percentChange >= 0 ? 'fa-arrow-up' : 'fa-arrow-down'}`}></i>
        {Math.abs(stats.percentChange)}%
      </div>
    </div>
    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{title}</h4>
    <div className="flex items-baseline gap-2">
      <span className="text-3xl font-display font-black text-slate-800 dark:text-white">{stats.current}</span>
      <span className="text-[10px] font-bold text-slate-400">vs {stats.previous}</span>
    </div>
  </div>
);

const TrendChart = ({ data }: { data: { label: string, value: number }[] }) => {
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div className="h-32 flex items-end justify-between gap-2 px-2 mt-4">
      {data.map((d, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-2 group">
          <div 
            className="w-full bg-indigo-500 rounded-t-lg transition-all duration-500 group-hover:bg-indigo-400 group-hover:scale-y-105 origin-bottom" 
            style={{ height: `${(d.value / max) * 100}%`, minHeight: '4px' }}
          ></div>
          <span className="text-[8px] font-black text-slate-400 uppercase">{d.label}</span>
        </div>
      ))}
    </div>
  );
};

const ClinicalDashboard: React.FC<Props> = ({ data, periodLabel }) => {
  const [activeDomain, setActiveDomain] = useState<'resp' | 'motor' | 'assist' | 'trends'>('resp');

  if (!data) {
    return (
      <div className="bg-white dark:bg-slate-900 p-20 rounded-[3rem] text-center border-2 border-dashed border-slate-200 dark:border-slate-800">
        <i className="fas fa-chart-line text-4xl text-slate-200 mb-4"></i>
        <h4 className="text-xl font-bold">Iniciando análise assistencial...</h4>
        <p className="text-slate-400 mt-2">Os indicadores estão sendo processados a partir das evoluções clínicas.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fadeIn pb-20 no-print">
      
      {/* Navegação de Domínios */}
      <div className="bg-white dark:bg-slate-900 p-2 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap gap-2">
        {[
          { id: 'resp', label: 'Respiratório', icon: 'fa-lungs' },
          { id: 'motor', label: 'Motor & Mobilidade', icon: 'fa-walking' },
          { id: 'assist', label: 'Dados Assistenciais', icon: 'fa-users' },
          { id: 'trends', label: 'Análise de Tendência', icon: 'fa-chart-area' }
        ].map(domain => (
          <button 
            key={domain.id} 
            onClick={() => setActiveDomain(domain.id as any)}
            className={`flex-1 min-w-[150px] py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-3 border-2 ${activeDomain === domain.id ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg' : 'bg-transparent border-transparent text-slate-400 hover:text-slate-600'}`}
          >
            <i className={`fas ${domain.icon} text-sm`}></i> {domain.label}
          </button>
        ))}
      </div>

      {/* Domínio Respiratório */}
      {activeDomain === 'resp' && (
        <div className="space-y-8 animate-slideUp">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <KPICard title="Intubações" stats={data.respiratory.intubations} icon="fa-plus-circle" color="bg-rose-50 text-rose-500" />
            <KPICard title="Extubações" stats={data.respiratory.extubations} icon="fa-check-circle" color="bg-emerald-50 text-emerald-500" />
            <KPICard title="Falhas de Extubação" stats={data.respiratory.failures} icon="fa-times-circle" color="bg-amber-50 text-amber-500" />
            <KPICard title="Reintubações" stats={data.respiratory.reintubations} icon="fa-redo" color="bg-slate-100 text-slate-600" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border shadow-sm col-span-2">
              <h4 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-8 flex items-center gap-2">
                <i className="fas fa-tachometer-alt text-indigo-500"></i> População Ventilada & Suporte
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
                <div className="text-center p-6 bg-slate-50 dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700">
                  <p className="text-[10px] font-black text-slate-400 uppercase mb-2">VMRD (VM Ratio Day)</p>
                  <p className="text-4xl font-display font-black text-indigo-600">{data.respiratory.usage.vmrd}%</p>
                  <p className="text-[8px] font-bold text-slate-400 mt-2">Utilização de Ventilador/Dia</p>
                </div>
                <div className="text-center p-6 bg-slate-50 dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700">
                  <p className="text-[10px] font-black text-slate-400 uppercase mb-2">Pacientes TQT</p>
                  <p className="text-4xl font-display font-black text-slate-800 dark:text-white">{data.respiratory.population.tqt}</p>
                  <p className="text-[8px] font-bold text-slate-400 mt-2">{data.respiratory.population.tqtWeaned} fora da VM (Desmame)</p>
                </div>
                <div className="text-center p-6 bg-slate-50 dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700">
                  <p className="text-[10px] font-black text-slate-400 uppercase mb-2">Procedimentos VNI</p>
                  <p className="text-4xl font-display font-black text-emerald-600">{data.respiratory.usage.vni}</p>
                  <p className="text-[8px] font-bold text-slate-400 mt-2">Aplicações no período</p>
                </div>
              </div>
            </div>

            <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white shadow-xl flex flex-col justify-between">
              <div>
                <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-6">Ajustes Ventilatórios</h4>
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-4 bg-white/5 rounded-2xl">
                    <span className="text-xs font-bold">Ajustes Individuais</span>
                    <span className="text-xl font-black">{data.respiratory.adjustments.single}</span>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-white/5 rounded-2xl">
                    <span className="text-xs font-bold">Ajustes Setoriais (Múltiplos)</span>
                    <span className="text-xl font-black text-indigo-400">{data.respiratory.adjustments.sector}</span>
                  </div>
                </div>
              </div>
              <div className="mt-8 pt-8 border-t border-white/10">
                <div className="flex items-center gap-3">
                  <i className="fas fa-info-circle text-indigo-400"></i>
                  <p className="text-[9px] font-medium text-slate-400 leading-relaxed italic">Ajustes setoriais indicam intervenções em protocolo de desmame coletivo do plantão.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Domínio Motor */}
      {activeDomain === 'motor' && (
        <div className="space-y-8 animate-slideUp">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white dark:bg-slate-900 p-10 rounded-[3rem] border shadow-sm">
              <h4 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-10 flex items-center gap-2">
                <i className="fas fa-chair text-amber-500"></i> Sedestação em Poltrona
              </h4>
              <div className="space-y-8">
                {[
                  { label: 'Ativa', val: data.motor.sedestation.active, color: 'bg-emerald-500' },
                  { label: 'Passiva', val: data.motor.sedestation.passive, color: 'bg-amber-400' },
                  { label: 'Beira-Leito', val: data.motor.sedestation.bedside, color: 'bg-indigo-400' }
                ].map(item => (
                  <div key={item.label} className="space-y-2">
                    <div className="flex justify-between items-baseline">
                      <span className="text-[10px] font-black uppercase text-slate-500">{item.label}</span>
                      <span className="text-lg font-black">{item.val}</span>
                    </div>
                    <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div 
                        className={`h-full ${item.color} rounded-full transition-all duration-1000`} 
                        style={{ width: `${(item.val / (data.assistive.totalPatients.current || 1)) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border shadow-sm flex flex-col justify-between">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6">Mobilidade</h4>
                <div className="space-y-6">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center"><i className="fas fa-shoe-prints"></i></div>
                    <div><p className="text-2xl font-black">{data.motor.mobility.ambulation}</p><p className="text-[9px] font-bold text-slate-400 uppercase">Deambulações</p></div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center"><i className="fas fa-tree"></i></div>
                    <div><p className="text-2xl font-black">{data.motor.mobility.walks}</p><p className="text-[9px] font-bold text-slate-400 uppercase">Passeios Terapêuticos</p></div>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border shadow-sm flex flex-col justify-between">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6">Exercícios</h4>
                <div className="space-y-6">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><i className="fas fa-dumbbell"></i></div>
                    <div><p className="text-2xl font-black">{data.motor.exercises.resisted}</p><p className="text-[9px] font-bold text-slate-400 uppercase">Resistidos</p></div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><i className="fas fa-bicycle"></i></div>
                    <div><p className="text-2xl font-black">{data.motor.exercises.mechanotherapy}</p><p className="text-[9px] font-bold text-slate-400 uppercase">Mecanoterapia</p></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Domínio Assistencial */}
      {activeDomain === 'assist' && (
        <div className="animate-slideUp">
          <div className="bg-white dark:bg-slate-900 p-10 rounded-[3rem] border shadow-sm">
            <div className="flex flex-col md:flex-row justify-between items-center gap-8">
              <div className="text-center md:text-left">
                <h4 className="text-4xl font-display font-black text-slate-800 dark:text-white">{data.assistive.totalPatientsMonth}</h4>
                <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest mt-1">Total de Pacientes / Mês</p>
                <div className="mt-4 flex items-center gap-2 justify-center md:justify-start">
                   <span className="text-xs font-bold text-slate-500">Média diária:</span>
                   <span className="px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-lg font-black text-indigo-600">
                     {(data.assistive.totalPatientsMonth / 30).toFixed(1)}
                   </span>
                </div>
              </div>
              <div className="h-20 w-px bg-slate-100 dark:bg-slate-800 hidden md:block"></div>
              <div className="flex-1 w-full max-w-lg">
                 <h5 className="text-[9px] font-black text-slate-400 uppercase mb-4 text-center">Distribuição de Evoluções por Período</h5>
                 <TrendChart data={data.trends} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Análise de Tendência */}
      {activeDomain === 'trends' && (
        <div className="bg-white dark:bg-slate-900 p-10 rounded-[3rem] border shadow-sm animate-slideUp">
           <div className="text-center mb-12">
              <h4 className="text-2xl font-display font-bold text-slate-800 dark:text-white">Trend Assistencial Temporal</h4>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Comparação de demanda assistencial nos últimos períodos</p>
           </div>
           <div className="max-w-4xl mx-auto">
             <TrendChart data={data.trends} />
             <div className="mt-10 p-6 bg-indigo-50 dark:bg-indigo-900/10 rounded-3xl border border-dashed border-indigo-200 dark:border-indigo-800 flex items-center justify-between">
                <p className="text-sm font-bold text-indigo-700 dark:text-indigo-400 italic">"A análise de tendência permite prever sobrecarga setorial e planejar melhor as intervenções assistenciais."</p>
                <button onClick={() => window.print()} className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold text-[10px] uppercase shadow-lg">Gerar PDF</button>
             </div>
           </div>
        </div>
      )}

    </div>
  );
};

export default ClinicalDashboard;
