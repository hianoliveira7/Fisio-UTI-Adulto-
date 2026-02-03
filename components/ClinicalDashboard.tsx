
import React, { useState, useMemo } from 'react';

interface Props {
  periodLabel: string;
  data: any; 
}

const ClinicalDashboard: React.FC<Props> = ({ data, periodLabel }) => {
  const [activeTab, setActiveTab] = useState<'geral' | 'vent' | 'desfechos' | 'funcional' | 'pacientes' | 'alertas'>('geral');
  const [filterPosto, setFilterPosto] = useState<'all' | '1' | '2' | '3' | '4' | '5'>('all');

  // Cálculo de métricas filtradas
  const metrics = useMemo(() => {
    if (!data || !data.patientList) return null;

    const filteredPatients = filterPosto === 'all' 
      ? data.patientList 
      : data.patientList.filter((p: any) => p.posto === filterPosto);

    const totalPatients = filteredPatients.length;
    if (totalPatients === 0) return { empty: true, totalPatients: 0 };

    // Stats Gerais
    const patientsInVM = filteredPatients.filter((p: any) => p.daysInVM > 0);
    const avgVMTime = patientsInVM.length > 0 
      ? (patientsInVM.reduce((acc: number, p: any) => acc + p.daysInVM, 0) / patientsInVM.length).toFixed(1) 
      : '0';

    const patientsWithTre = filteredPatients.filter((p: any) => p.timeToFirstTre !== null);
    const avgTimeToFirstTre = patientsWithTre.length > 0 
      ? (patientsWithTre.reduce((acc: number, p: any) => acc + p.timeToFirstTre, 0) / patientsWithTre.length).toFixed(1) 
      : 'N/A';

    const accidentalExtubations = filteredPatients.reduce((acc: number, p: any) => acc + (p.accidentalExtubationsCount || 0), 0);
    
    const treNotDoneReasons: Record<string, number> = {};
    filteredPatients.forEach((p: any) => {
      p.treNotDoneReasons?.forEach((r: string) => {
        treNotDoneReasons[r] = (treNotDoneReasons[r] || 0) + 1;
      });
    });

    const totalTRENotDone = Object.values(treNotDoneReasons).reduce((a, b) => a + b, 0);

    // Fim de VM
    const fimVmBreakdown: Record<string, number> = {
      'Sucesso no Desmame': 0,
      'Extubação Paliativa': 0,
      'Óbito': 0,
      'Traqueostomia': 0
    };
    filteredPatients.forEach((p: any) => {
      p.fimVmReasons?.forEach((r: string) => {
        if (fimVmBreakdown[r] !== undefined) fimVmBreakdown[r]++;
      });
    });

    // Desfechos por Posto (Sempre mostra todos se filterPosto for all, senão só o selecionado)
    const wardOutcomes: Record<string, any> = {};
    const postosToProcess = filterPosto === 'all' ? ['1', '2', '3', '4', '5'] : [filterPosto];
    
    postosToProcess.forEach(posto => {
      wardOutcomes[posto] = { Alta: 0, Óbito: 0, Evasão: 0 };
      const pPosto = filteredPatients.filter((p: any) => p.posto === posto);
      pPosto.forEach((p: any) => {
        p.outcomes?.forEach((o: string) => {
          if (wardOutcomes[posto][o] !== undefined) wardOutcomes[posto][o]++;
        });
      });
    });

    // Funcionalidade
    let improved = 0;
    let stable = 0;
    let worsened = 0;
    filteredPatients.forEach((p: any) => {
      const mrcDiff = p.lastMRC - p.admissionMRC;
      const imsDiff = p.lastIMS - p.admissionIMS;
      if (mrcDiff > 0 || imsDiff > 0) improved++;
      else if (mrcDiff < 0 || imsDiff < 0) worsened++;
      else stable++;
    });

    return {
      empty: false,
      totalPatients,
      avgVMTime,
      avgTimeToFirstTre,
      accidentalExtubations,
      totalTRENotDone,
      fimVmBreakdown,
      treNotDoneReasons,
      wardOutcomes,
      functionalTrends: { improved, stable, worsened, total: totalPatients },
      patientList: filteredPatients,
      alerts: {
        prolongedVM: filteredPatients.filter((p: any) => p.alerts.prolongedVM).length,
        motorRegression: filteredPatients.filter((p: any) => p.alerts.motorRegression).length,
        criticalPatients: filteredPatients.filter((p: any) => p.alerts.criticalVM || p.failedExtubation).length
      }
    };
  }, [data, filterPosto]);

  if (!data || !metrics) return null;

  const getPercent = (val: number, total: number) => total > 0 ? Math.round((val / total) * 100) : 0;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-8 animate-fadeIn pb-20 relative">
      
      {/* HEADER DE INDICADORES E FILTROS */}
      <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 border border-slate-200 dark:border-slate-800 shadow-sm no-print">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-8">
            <div>
                <h3 className="text-2xl font-display font-bold text-slate-800 dark:text-white">Análise Assistencial</h3>
                <p className="text-xs font-black text-indigo-500 uppercase tracking-widest mt-1">Escopo: {data.timeframe} • {periodLabel}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
                <div className="flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl overflow-x-auto no-scrollbar">
                    {[
                      { id: 'geral', label: 'Início', icon: 'fa-home' },
                      { id: 'vent', label: 'Ventilatório', icon: 'fa-lungs' },
                      { id: 'desfechos', label: 'Desfechos', icon: 'fa-door-open' },
                      { id: 'funcional', label: 'Funcional', icon: 'fa-running' },
                      { id: 'pacientes', label: 'Progresso', icon: 'fa-list-ul' },
                      { id: 'alertas', label: 'Alertas', icon: 'fa-exclamation-triangle' }
                    ].map(t => (
                        <button key={t.id} onClick={() => setActiveTab(t.id as any)} className={`px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === t.id ? 'bg-white dark:bg-slate-700 text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}>
                           <i className={`fas ${t.icon}`}></i> {t.label}
                        </button>
                    ))}
                </div>
                <div className="h-8 w-px bg-slate-200 dark:bg-slate-800 hidden md:block"></div>
                <select value={filterPosto} onChange={e => setFilterPosto(e.target.value as any)} className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 rounded-xl text-[10px] font-black uppercase outline-none focus:ring-2 focus:ring-indigo-500">
                    <option value="all">Todos os Postos</option>
                    <option value="1">Posto 1</option>
                    <option value="2">Posto 2</option>
                    <option value="3">Posto 3</option>
                    <option value="4">Posto 4</option>
                    <option value="5">Posto 5</option>
                </select>
                <button onClick={handlePrint} className="w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center hover:bg-slate-800 transition-all shadow-lg" title="Imprimir Relatório"><i className="fas fa-print"></i></button>
            </div>
        </div>
      </div>

      {metrics.empty ? (
        <div className="bg-white dark:bg-slate-900 p-20 rounded-[3rem] text-center border-2 border-dashed">
            <i className="fas fa-database text-4xl text-slate-200 mb-4"></i>
            <h4 className="text-xl font-bold">Sem dados para este filtro</h4>
            <p className="text-slate-400 mt-2">Não encontramos pacientes registrados no posto {filterPosto} neste período.</p>
        </div>
      ) : (
        <>
          {/* VISTA PARA IMPRESSÃO (Oculta na tela) */}
          <div className="hidden print:block print:p-0 print:m-0 font-sans text-black">
            <header className="mb-8 border-b-2 border-black pb-4 flex justify-between items-end">
                <div>
                    <h1 className="text-2xl font-bold uppercase tracking-tighter">Relatório de Indicadores Clínicos - UTI Adulto</h1>
                    <p className="text-sm font-bold text-slate-700 uppercase">Período: {periodLabel} | Posto: {filterPosto === 'all' ? 'Todos' : `Posto ${filterPosto}`}</p>
                </div>
                <div className="text-right text-xs">
                    <p>Documento gerado em: {new Date().toLocaleString('pt-BR')}</p>
                    <p>Total de Pacientes Analisados: {metrics.totalPatients}</p>
                </div>
            </header>

            <section className="mb-10 grid grid-cols-4 gap-4">
                <div className="border border-black p-4 text-center">
                    <p className="text-[10px] font-black uppercase mb-1">Média de Dias em VM</p>
                    <p className="text-2xl font-bold">{metrics.avgVMTime}</p>
                </div>
                <div className="border border-black p-4 text-center">
                    <p className="text-[10px] font-black uppercase mb-1">Dias para 1º TRE</p>
                    <p className="text-2xl font-bold">{metrics.avgTimeToFirstTre}</p>
                </div>
                <div className="border border-black p-4 text-center">
                    <p className="text-[10px] font-black uppercase mb-1">Extub. Acidentais</p>
                    <p className="text-2xl font-bold">{metrics.accidentalExtubations}</p>
                </div>
                <div className="border border-black p-4 text-center">
                    <p className="text-[10px] font-black uppercase mb-1">TREs não realizados</p>
                    <p className="text-2xl font-bold">{metrics.totalTRENotDone}</p>
                </div>
            </section>

            <section className="mb-10">
                <h2 className="text-lg font-bold border-b border-black mb-4 uppercase">Desfechos Ventilatórios</h2>
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-100 border border-black">
                            <th className="p-2 text-xs font-bold border border-black">Motivo do Fim da VM</th>
                            <th className="p-2 text-xs font-bold border border-black text-center">Quantidade</th>
                            <th className="p-2 text-xs font-bold border border-black text-center">Percentual</th>
                        </tr>
                    </thead>
                    <tbody>
                        {Object.entries(metrics.fimVmBreakdown).map(([cat, val]: [string, any]) => (
                            <tr key={cat} className="border border-black">
                                <td className="p-2 text-xs border border-black">{cat}</td>
                                <td className="p-2 text-xs border border-black text-center font-bold">{val}</td>
                                <td className="p-2 text-xs border border-black text-center">{getPercent(val, metrics.totalPatients)}%</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </section>

            <section className="mb-10">
                <h2 className="text-lg font-bold border-b border-black mb-4 uppercase">Evolução Funcional (Status Global)</h2>
                <div className="flex gap-10 justify-around">
                    <div className="text-center">
                        <p className="text-sm font-bold">MELHORA</p>
                        <p className="text-2xl font-bold">{metrics.functionalTrends.improved}</p>
                        <p className="text-xs">({getPercent(metrics.functionalTrends.improved, metrics.functionalTrends.total)}%)</p>
                    </div>
                    <div className="text-center">
                        <p className="text-sm font-bold">ESTÁVEL</p>
                        <p className="text-2xl font-bold">{metrics.functionalTrends.stable}</p>
                        <p className="text-xs">({getPercent(metrics.functionalTrends.stable, metrics.functionalTrends.total)}%)</p>
                    </div>
                    <div className="text-center">
                        <p className="text-sm font-bold">REGRESSÃO</p>
                        <p className="text-2xl font-bold">{metrics.functionalTrends.worsened}</p>
                        <p className="text-xs">({getPercent(metrics.functionalTrends.worsened, metrics.functionalTrends.total)}%)</p>
                    </div>
                </div>
            </section>
            
            <footer className="mt-10 pt-4 border-t border-black text-[10px] text-center italic">
                Este relatório é para uso institucional e clínico. Os dados são originados de evoluções e admissões auditadas.
            </footer>
          </div>

          {/* PAINEL GERAL (KPIs) - VISÍVEL NA TELA */}
          {activeTab === 'geral' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-slideUp no-print">
               <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border shadow-sm">
                    <p className="text-[10px] font-black text-slate-400 uppercase mb-2">Tempo Médio VM</p>
                    <p className="text-4xl font-display font-bold text-cyan-600">{metrics.avgVMTime} <small className="text-base font-bold text-slate-400">dias</small></p>
               </div>
               <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border shadow-sm">
                    <p className="text-[10px] font-black text-slate-400 uppercase mb-2">1º TRE (Elegibilidade)</p>
                    <p className="text-4xl font-display font-bold text-indigo-600">{metrics.avgTimeToFirstTre} <small className="text-base font-bold text-slate-400">dias</small></p>
               </div>
               <div className="bg-rose-50 dark:bg-rose-900/10 p-8 rounded-3xl border border-rose-100 shadow-sm">
                    <p className="text-[10px] font-black text-rose-500 uppercase mb-2">Extubação Acidental</p>
                    <p className="text-4xl font-display font-bold text-rose-600">{metrics.accidentalExtubations}</p>
               </div>
               <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border shadow-sm">
                    <p className="text-[10px] font-black text-slate-400 uppercase mb-2">TREs Não Realizados</p>
                    <p className="text-4xl font-display font-bold text-slate-800 dark:text-white">{metrics.totalTRENotDone}</p>
               </div>
            </div>
          )}

          {/* PAINEL VENTILATÓRIO */}
          {activeTab === 'vent' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-slideUp no-print">
                <div className="bg-white dark:bg-slate-900 p-10 rounded-[3rem] border shadow-sm">
                    <h4 className="text-sm font-black text-slate-400 uppercase mb-8">Fim de VM por Categoria</h4>
                    <div className="space-y-6">
                        {Object.entries(metrics.fimVmBreakdown).map(([cat, val]: [string, any]) => (
                            <div key={cat} className="space-y-2">
                                <div className="flex justify-between text-xs font-bold uppercase">
                                    <span>{cat}</span>
                                    <span>{val}</span>
                                </div>
                                <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                    <div className={`h-full ${cat === 'Sucesso no Desmame' ? 'bg-emerald-500' : cat === 'Óbito' ? 'bg-slate-400' : 'bg-indigo-400'}`} style={{ width: `${getPercent(val, metrics.totalPatients)}%` }}></div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="bg-white dark:bg-slate-900 p-10 rounded-[3rem] border shadow-sm">
                    <h4 className="text-sm font-black text-slate-400 uppercase mb-8">Motivos para não realização de TRE</h4>
                    <div className="grid grid-cols-1 gap-3 overflow-y-auto max-h-[300px] pr-2 custom-scrollbar">
                        {Object.entries(metrics.treNotDoneReasons).length > 0 ? Object.entries(metrics.treNotDoneReasons).map(([motivo, count]: [string, any]) => (
                            <div key={motivo} className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl flex justify-between items-center">
                                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">{motivo}</span>
                                <span className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center font-black text-xs">{count}</span>
                            </div>
                        )) : <p className="text-center py-10 text-slate-400 italic">Nenhum registro de omissão de TRE.</p>}
                    </div>
                </div>
            </div>
          )}

          {/* PAINEL DE DESFECHOS POR POSTO */}
          {activeTab === 'desfechos' && (
            <div className="bg-white dark:bg-slate-900 p-10 rounded-[3rem] border shadow-sm animate-slideUp no-print">
                <h4 className="text-sm font-black text-slate-400 uppercase mb-10">Monitoramento de Desfechos por Posto</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-8">
                    {Object.keys(metrics.wardOutcomes).map(posto => (
                        <div key={posto} className="space-y-4">
                            <div className="flex items-center gap-3 border-b pb-2">
                                <div className="w-3 h-3 rounded-full bg-indigo-500"></div>
                                <h5 className="font-bold text-sm">POSTO {posto}</h5>
                            </div>
                            <div className="space-y-2">
                                {['Alta', 'Óbito', 'Evasão'].map(tipo => {
                                    const val = metrics.wardOutcomes[posto]?.[tipo] || 0;
                                    return (
                                        <div key={tipo} className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                                            <p className="text-[9px] font-bold text-slate-400 uppercase">{tipo}</p>
                                            <p className={`text-lg font-display font-bold ${tipo === 'Alta' ? 'text-emerald-500' : tipo === 'Óbito' ? 'text-rose-500' : 'text-amber-500'}`}>{val}</p>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
          )}

          {/* PAINEL FUNCIONAL */}
          {activeTab === 'funcional' && (
            <div className="bg-white dark:bg-slate-900 p-10 rounded-[3rem] border shadow-sm animate-slideUp no-print">
                <div className="text-center mb-12">
                    <h4 className="text-2xl font-display font-bold text-slate-800 dark:text-white">Relatório de Evolução Funcional</h4>
                    <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Status de melhora global (MRC e IMS)</p>
                </div>
                
                <div className="max-w-3xl mx-auto space-y-10">
                    <div className="flex items-end justify-around h-64 gap-8">
                        {[
                            { label: 'Melhora', val: metrics.functionalTrends.improved, color: 'bg-emerald-500 shadow-emerald-200' },
                            { label: 'Estável', val: metrics.functionalTrends.stable, color: 'bg-slate-400 shadow-slate-200' },
                            { label: 'Regressão', val: metrics.functionalTrends.worsened, color: 'bg-rose-500 shadow-rose-200' }
                        ].map(trend => (
                            <div key={trend.label} className="flex-1 flex flex-col items-center gap-4 group">
                                <div className="text-2xl font-black text-slate-700 dark:text-white">{trend.val} <small className="text-xs">pcts</small></div>
                                <div className={`w-full ${trend.color} rounded-t-3xl transition-all duration-700 group-hover:brightness-110`} style={{ height: `${getPercent(trend.val, metrics.functionalTrends.total)}%`, minHeight: '10px' }}></div>
                                <span className="text-xs font-black uppercase text-slate-400">{trend.label}</span>
                            </div>
                        ))}
                    </div>
                    
                    <div className="p-6 bg-slate-50 dark:bg-slate-800 rounded-3xl border border-dashed flex items-center justify-between">
                        <p className="text-sm font-bold text-slate-600 dark:text-slate-300">Taxa de Recuperação Funcional:</p>
                        <span className="text-2xl font-black text-emerald-500">{getPercent(metrics.functionalTrends.improved, metrics.functionalTrends.total)}%</span>
                    </div>
                </div>
            </div>
          )}

          {/* TABELA DE PACIENTES */}
          {activeTab === 'pacientes' && (
            <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border shadow-sm overflow-hidden animate-slideUp no-print">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="bg-slate-50 dark:bg-slate-950/50 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                <th className="px-6 py-5">Paciente</th>
                                <th className="px-6 py-5">Admissão (MRC/IMS)</th>
                                <th className="px-6 py-5">Atual (MRC/IMS)</th>
                                <th className="px-6 py-5 text-center">Status Motor</th>
                                <th className="px-6 py-5 text-center">Tempo VM</th>
                                <th className="px-6 py-5 text-right">Ações</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {metrics.patientList.map((p: any) => {
                                const mrcGain = p.lastMRC - p.admissionMRC;
                                return (
                                    <tr key={p.id} className="group hover:bg-slate-50/50 transition-colors">
                                        <td className="px-6 py-5">
                                            <div>
                                                <p className="font-bold text-slate-800 dark:text-white leading-tight">{p.name}</p>
                                                <p className="text-[10px] text-slate-400 font-bold uppercase">Posto {p.posto} • L-{p.leito}</p>
                                            </div>
                                        </td>
                                        <td className="px-6 py-5 text-xs font-bold text-slate-500">{p.admissionMRC} pts / {p.admissionIMS} pts</td>
                                        <td className="px-6 py-5 text-xs font-bold text-slate-800 dark:text-white">{p.lastMRC} pts / {p.lastIMS} pts</td>
                                        <td className="px-6 py-5 text-center">
                                            {p.alerts.motorRegression ? (
                                                <span className="px-3 py-1 rounded-full bg-rose-50 text-rose-600 text-[9px] font-black uppercase flex items-center justify-center gap-1 w-fit mx-auto border border-rose-100">
                                                    <i className="fas fa-arrow-down"></i> Regressão
                                                </span>
                                            ) : mrcGain > 0 ? (
                                                <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-600 text-[9px] font-black uppercase flex items-center justify-center gap-1 w-fit mx-auto border border-emerald-100">
                                                    <i className="fas fa-arrow-up"></i> +{mrcGain} pts
                                                </span>
                                            ) : (
                                                <span className="px-3 py-1 rounded-full bg-slate-50 text-slate-400 text-[9px] font-black uppercase w-fit mx-auto border border-slate-100">Estável</span>
                                            )}
                                        </td>
                                        <td className="px-6 py-5 text-center">
                                            <span className={`text-sm font-bold ${p.alerts.criticalVM ? 'text-rose-500' : p.alerts.prolongedVM ? 'text-amber-500' : 'text-slate-700 dark:text-slate-300'}`}>
                                                {p.daysInVM} dias
                                            </span>
                                        </td>
                                        <td className="px-6 py-5 text-right"><button className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center hover:bg-indigo-600 hover:text-white"><i className="fas fa-external-link-alt text-[10px]"></i></button></td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
          )}

          {/* ALERTAS */}
          {activeTab === 'alertas' && (
            <div className="space-y-6 animate-slideUp no-print">
                {metrics.patientList.some((p: any) => p.alerts.criticalVM || p.alerts.motorRegression || p.failedExtubation) ? (
                    metrics.patientList.filter((p: any) => p.alerts.prolongedVM || p.alerts.motorRegression || p.failedExtubation).map((p: any) => (
                        <div key={p.id} className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border-l-8 border-rose-500 shadow-sm flex flex-col md:flex-row justify-between items-center gap-6">
                            <div className="flex items-center gap-6">
                                <div className="w-16 h-16 rounded-2xl bg-rose-50 dark:bg-rose-900/20 text-rose-600 flex items-center justify-center text-3xl">
                                    <i className="fas fa-user-injured"></i>
                                </div>
                                <div>
                                    <h4 className="text-xl font-bold text-slate-800 dark:text-white">{p.name}</h4>
                                    <p className="text-xs font-bold text-slate-400 uppercase mt-1">Leito {p.leito} • Posto {p.posto}</p>
                                </div>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {p.alerts.criticalVM && <span className="px-4 py-2 rounded-xl bg-rose-600 text-white text-[10px] font-black uppercase">VM Crítica (+14d)</span>}
                                {p.alerts.motorRegression && <span className="px-4 py-2 rounded-xl bg-amber-100 text-amber-700 text-[10px] font-black uppercase">Perda Funcional</span>}
                                {p.failedExtubation && <span className="px-4 py-2 rounded-xl bg-slate-900 text-white text-[10px] font-black uppercase">Falha Prévia</span>}
                            </div>

                            <button className="px-6 py-3 bg-slate-100 dark:bg-slate-800 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-600 hover:text-white transition-all">Revisar Conduta</button>
                        </div>
                    ))
                ) : (
                    <div className="bg-white dark:bg-slate-900 p-20 rounded-[3rem] text-center border-2 border-dashed">
                        <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center text-3xl mx-auto mb-6"><i className="fas fa-check-circle"></i></div>
                        <h4 className="text-xl font-bold">Nenhum Alerta Crítico</h4>
                        <p className="text-slate-400 mt-2">Todos os pacientes estão dentro dos protocolos de segurança.</p>
                    </div>
                )}
            </div>
          )}
        </>
      )}

    </div>
  );
};

export default ClinicalDashboard;
