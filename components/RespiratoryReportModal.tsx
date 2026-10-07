import React, { useState } from 'react';
import { createPortal } from 'react-dom';

interface RespiratoryReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: any;
}

export const RespiratoryReportModal: React.FC<RespiratoryReportModalProps> = ({ isOpen, onClose, data }) => {
  if (!isOpen || !data) return null;

  const today = new Date();
  const currentMonth = data.month !== undefined ? data.month : today.getMonth();
  const currentYear = data.year || today.getFullYear();
  const isCurrentMonth = today.getMonth() === currentMonth && today.getFullYear() === currentYear;
  const currentDay = isCurrentMonth ? today.getDate() : 1;

  const [selectedDay, setSelectedDay] = useState<number>(currentDay);
  const [activeTab, setActiveTab] = useState<'posto' | 'geral'>('posto');

  const dayStats = data.dailyStats?.[selectedDay] || {
    tqtVmDetails: [],
    tqtArAmbienteDetails: [],
    totDetails: [],
    intubatedDetails: [],
    o2Details: []
  };

  const handlePrint = () => {
    window.print();
  };

  // Group by Posto
  const totList = dayStats.totDetails?.length > 0 ? dayStats.totDetails : (dayStats.intubatedDetails || []);
  const tqtVmList = dayStats.tqtVmDetails || [];
  const tqtArList = dayStats.tqtArAmbienteDetails || [];
  const o2List = dayStats.o2Details || [];

  const postosMap: Record<string, { tot: any[]; tqtVm: any[]; tqtAr: any[]; o2: any[] }> = {};

  const addToPosto = (postoName: string, category: 'tot' | 'tqtVm' | 'tqtAr' | 'o2', item: any) => {
    const pKey = postoName ? String(postoName).trim() : 'Geral';
    if (!postosMap[pKey]) {
      postosMap[pKey] = { tot: [], tqtVm: [], tqtAr: [], o2: [] };
    }
    postosMap[pKey][category].push(item);
  };

  totList.forEach((p: any) => addToPosto(p.posto || 'N/I', 'tot', p));
  tqtVmList.forEach((p: any) => addToPosto(p.posto || 'N/I', 'tqtVm', p));
  tqtArList.forEach((p: any) => addToPosto(p.posto || 'N/I', 'tqtAr', p));
  o2List.forEach((p: any) => addToPosto(p.posto || 'N/I', 'o2', p));

  const sortedPostos = Object.keys(postosMap).sort();

  return createPortal(
    <div className="fixed inset-0 z-[200] flex flex-col bg-slate-50 dark:bg-slate-950 animate-fadeIn overflow-hidden">
      <header className="flex-none bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 p-6 flex justify-between items-center shadow-sm z-10 print:hidden">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center text-xl shadow-inner">
            <i className="fas fa-file-medical-alt"></i>
          </div>
          <div>
            <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-wider">Relatório de Suporte Respiratório por Posto e Geral</h3>
            <p className="text-[10px] font-black uppercase text-indigo-500 tracking-widest">{data.periodLabel} • Dia {selectedDay}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={handlePrint}
            className="px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs uppercase tracking-widest shadow-lg shadow-indigo-600/30 flex items-center gap-3 transition-all"
          >
            <i className="fas fa-print"></i> Imprimir / PDF
          </button>
          <button onClick={onClose} className="w-10 h-10 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center transition-all">
            <i className="fas fa-times text-slate-500"></i>
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-8 max-w-7xl mx-auto w-full space-y-8">
        {/* Seletor de Dia & Abas */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm print:hidden flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-xs font-black uppercase text-slate-400 tracking-widest">Selecionar Dia:</span>
            <select 
              value={selectedDay} 
              onChange={e => setSelectedDay(parseInt(e.target.value))}
              className="px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-sm text-slate-800 dark:text-white outline-none"
            >
              {Object.keys(data.dailyStats || {}).filter(d => Number(d) > 0).map(d => (
                <option key={d} value={d}>Dia {d}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl">
            <button
              onClick={() => setActiveTab('posto')}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                activeTab === 'posto' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <i className="fas fa-hospital-user mr-2"></i> Separado por Posto
            </button>
            <button
              onClick={() => setActiveTab('geral')}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                activeTab === 'geral' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <i className="fas fa-th-large mr-2"></i> Visão Geral Consolidada
            </button>
          </div>
        </div>

        {/* PRINT ONLY HEADER */}
        <div className="hidden print:block mb-6 space-y-2">
          <h2 className="text-2xl font-black uppercase text-slate-900">Relatório de Suporte Respiratório — Dia {selectedDay}</h2>
          <p className="text-xs font-bold text-slate-600">{data.periodLabel}</p>
        </div>

        {/* ABAS / VISÕES */}
        {(activeTab === 'posto' || window.matchMedia('print').matches) && (
          <div className="space-y-8">
            <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
              <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-wider">
                <i className="fas fa-hospital-user text-indigo-600 mr-2"></i> Distribuição por Posto e Suporte (Dia {selectedDay})
              </h3>
              <p className="text-xs font-bold text-slate-500">Contagem e identificação de pacientes por posto de internação.</p>
            </div>

            {sortedPostos.length > 0 ? (
              sortedPostos.map((postoName) => {
                const group = postosMap[postoName];
                const totalInPosto = group.tot.length + group.tqtVm.length + group.tqtAr.length + group.o2.length;
                return (
                  <div key={postoName} className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-6">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-black text-base">
                          {postoName}
                        </div>
                        <div>
                          <h4 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-wide">Posto {postoName}</h4>
                          <p className="text-xs font-bold text-slate-500">{totalInPosto} pacientes com suporte respiratório registrado</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 text-xs font-black">
                          IOT / TOT: {group.tot.length}
                        </span>
                        <span className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 text-xs font-black">
                          TQT/VM: {group.tqtVm.length}
                        </span>
                        <span className="px-3 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 text-xs font-black">
                          TQT/Ar Amb.: {group.tqtAr.length}
                        </span>
                        <span className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs font-black">
                          Oxigênio: {group.o2.length}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      {/* IOT / TOT */}
                      <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-4 border border-slate-100 dark:border-slate-700/50">
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-[10px] font-black uppercase tracking-widest text-rose-600">IOT / TOT (Invasiva)</span>
                          <span className="w-6 h-6 rounded-full bg-rose-100 text-rose-700 font-black text-[10px] flex items-center justify-center">{group.tot.length}</span>
                        </div>
                        <div className="space-y-2 max-h-[250px] overflow-y-auto">
                          {group.tot.length > 0 ? (
                            group.tot.map((p, idx) => (
                              <div key={idx} className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200/60 dark:border-slate-700 flex justify-between items-center text-xs">
                                <span className="font-black uppercase text-slate-800 dark:text-slate-100">{p.patient}</span>
                                <span className="font-bold text-rose-600 text-[10px]">Leito {p.leito || 'N/I'}</span>
                              </div>
                            ))
                          ) : (
                            <p className="text-[10px] text-slate-400 italic text-center py-4">Nenhum</p>
                          )}
                        </div>
                      </div>

                      {/* TQT / VM */}
                      <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-4 border border-slate-100 dark:border-slate-700/50">
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-[10px] font-black uppercase tracking-widest text-amber-600">TQT / VM</span>
                          <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-700 font-black text-[10px] flex items-center justify-center">{group.tqtVm.length}</span>
                        </div>
                        <div className="space-y-2 max-h-[250px] overflow-y-auto">
                          {group.tqtVm.length > 0 ? (
                            group.tqtVm.map((p, idx) => (
                              <div key={idx} className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200/60 dark:border-slate-700 flex justify-between items-center text-xs">
                                <span className="font-black uppercase text-slate-800 dark:text-slate-100">{p.patient}</span>
                                <span className="font-bold text-amber-600 text-[10px]">Leito {p.leito || 'N/I'}</span>
                              </div>
                            ))
                          ) : (
                            <p className="text-[10px] text-slate-400 italic text-center py-4">Nenhum</p>
                          )}
                        </div>
                      </div>

                      {/* TQT / AR AMBIENTE */}
                      <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-4 border border-slate-100 dark:border-slate-700/50">
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-[10px] font-black uppercase tracking-widest text-teal-600">TQT / Ar Amb.</span>
                          <span className="w-6 h-6 rounded-full bg-teal-100 text-teal-700 font-black text-[10px] flex items-center justify-center">{group.tqtAr.length}</span>
                        </div>
                        <div className="space-y-2 max-h-[250px] overflow-y-auto">
                          {group.tqtAr.length > 0 ? (
                            group.tqtAr.map((p, idx) => (
                              <div key={idx} className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200/60 dark:border-slate-700 flex justify-between items-center text-xs">
                                <span className="font-black uppercase text-slate-800 dark:text-slate-100">{p.patient}</span>
                                <span className="font-bold text-teal-600 text-[10px]">Leito {p.leito || 'N/I'}</span>
                              </div>
                            ))
                          ) : (
                            <p className="text-[10px] text-slate-400 italic text-center py-4">Nenhum</p>
                          )}
                        </div>
                      </div>

                      {/* OXIGÊNIO */}
                      <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-4 border border-slate-100 dark:border-slate-700/50">
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-[10px] font-black uppercase tracking-widest text-blue-600">Oxigênio</span>
                          <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 font-black text-[10px] flex items-center justify-center">{group.o2.length}</span>
                        </div>
                        <div className="space-y-2 max-h-[250px] overflow-y-auto">
                          {group.o2.length > 0 ? (
                            group.o2.map((p, idx) => (
                              <div key={idx} className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200/60 dark:border-slate-700 flex justify-between items-center text-xs">
                                <span className="font-black uppercase text-slate-800 dark:text-slate-100">{p.patient}</span>
                                <span className="font-bold text-blue-600 text-[10px]">Leito {p.leito || 'N/I'}</span>
                              </div>
                            ))
                          ) : (
                            <p className="text-[10px] text-slate-400 italic text-center py-4">Nenhum</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-16 text-slate-400 text-sm">Nenhum registro encontrado para este dia.</div>
            )}
          </div>
        )}

        {(activeTab === 'geral' || window.matchMedia('print').matches) && (
          <div className="space-y-8 print:mt-12">
            <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
              <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-wider">
                <i className="fas fa-th-large text-indigo-600 mr-2"></i> Visão Geral Consolidada (Geral do Hospital)
              </h3>
              <p className="text-xs font-bold text-slate-500">Relatório consolidado por tipo de suporte respiratório em todo o hospital.</p>
            </div>

            {/* Grid das 4 Categorias */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              
              {/* 1. TQT / VM */}
              <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border-2 border-amber-500/30 p-6 shadow-sm flex flex-col">
                <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center font-bold">
                      <i className="fas fa-lungs"></i>
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-amber-600 uppercase tracking-widest">TQT / VM</h4>
                      <p className="text-[10px] text-slate-400 font-bold">Traqueostomia em Ventilação Mecânica</p>
                    </div>
                  </div>
                  <span className="px-3 py-1 bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 rounded-full text-xs font-black">
                    {dayStats.tqtVmDetails?.length || 0}
                  </span>
                </div>

                <div className="space-y-3 flex-1 overflow-y-auto max-h-[450px]">
                  {dayStats.tqtVmDetails?.length > 0 ? (
                    dayStats.tqtVmDetails.map((p: any, idx: number) => (
                      <div key={idx} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/50 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase">{p.patient}</p>
                          <p className="text-[10px] font-bold text-amber-600 dark:text-amber-400 mt-0.5">Posto {p.posto} • Leito {p.leito || 'N/I'}</p>
                        </div>
                        <span className="w-7 h-7 rounded-full bg-amber-100 text-amber-700 font-black text-[10px] flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-12 text-slate-400 text-xs italic">Nenhum paciente nesta condição no dia.</div>
                  )}
                </div>
              </div>

              {/* 2. TQT / AR AMBIENTE */}
              <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border-2 border-teal-500/30 p-6 shadow-sm flex flex-col">
                <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-600 flex items-center justify-center font-bold">
                      <i className="fas fa-leaf"></i>
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-teal-600 uppercase tracking-widest">TQT / Ar Amb.</h4>
                      <p className="text-[10px] text-slate-400 font-bold">Traqueostomia em Ar Ambiente</p>
                    </div>
                  </div>
                  <span className="px-3 py-1 bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 rounded-full text-xs font-black">
                    {dayStats.tqtArAmbienteDetails?.length || 0}
                  </span>
                </div>

                <div className="space-y-3 flex-1 overflow-y-auto max-h-[450px]">
                  {dayStats.tqtArAmbienteDetails?.length > 0 ? (
                    dayStats.tqtArAmbienteDetails.map((p: any, idx: number) => (
                      <div key={idx} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/50 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase">{p.patient}</p>
                          <p className="text-[10px] font-bold text-teal-600 dark:text-teal-400 mt-0.5">Posto {p.posto} • Leito {p.leito || 'N/I'}</p>
                        </div>
                        <span className="w-7 h-7 rounded-full bg-teal-100 text-teal-700 font-black text-[10px] flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-12 text-slate-400 text-xs italic">Nenhum paciente nesta condição no dia.</div>
                  )}
                </div>
              </div>

              {/* 3. TOT (Tubo Orotraqueal / Ventilação Mecânica) */}
              <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border-2 border-rose-500/30 p-6 shadow-sm flex flex-col">
                <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center font-bold">
                      <i className="fas fa-procedures"></i>
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-rose-600 uppercase tracking-widest">TOT (Invasiva)</h4>
                      <p className="text-[10px] text-slate-400 font-bold">Intubados em VM</p>
                    </div>
                  </div>
                  <span className="px-3 py-1 bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 rounded-full text-xs font-black">
                    {dayStats.totDetails?.length || dayStats.intubatedDetails?.length || 0}
                  </span>
                </div>

                <div className="space-y-3 flex-1 overflow-y-auto max-h-[450px]">
                  {(dayStats.totDetails?.length > 0 || dayStats.intubatedDetails?.length > 0) ? (
                    (dayStats.totDetails?.length > 0 ? dayStats.totDetails : dayStats.intubatedDetails).map((p: any, idx: number) => (
                      <div key={idx} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/50 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase">{p.patient}</p>
                          <p className="text-[10px] font-bold text-rose-600 dark:text-rose-400 mt-0.5">Posto {p.posto} • Leito {p.leito || 'N/I'}</p>
                        </div>
                        <span className="w-7 h-7 rounded-full bg-rose-100 text-rose-700 font-black text-[10px] flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-12 text-slate-400 text-xs italic">Nenhum paciente nesta condição no dia.</div>
                  )}
                </div>
              </div>

              {/* 4. OXIGÊNIO SUPLEMENTAR */}
              <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border-2 border-blue-500/30 p-6 shadow-sm flex flex-col">
                <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                      <i className="fas fa-wind"></i>
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-blue-600 uppercase tracking-widest">Oxigênio</h4>
                      <p className="text-[10px] text-slate-400 font-bold">Oxigenoterapia Suplementar</p>
                    </div>
                  </div>
                  <span className="px-3 py-1 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-xs font-black">
                    {dayStats.o2Details?.length || 0}
                  </span>
                </div>

                <div className="space-y-3 flex-1 overflow-y-auto max-h-[450px]">
                  {dayStats.o2Details?.length > 0 ? (
                    dayStats.o2Details.map((p: any, idx: number) => (
                      <div key={idx} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/50 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase">{p.patient}</p>
                          <p className="text-[10px] font-bold text-blue-600 dark:text-blue-400 mt-0.5">Posto {p.posto} • Leito {p.leito || 'N/I'}</p>
                        </div>
                        <span className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 font-black text-[10px] flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-12 text-slate-400 text-xs italic">Nenhum paciente nesta condição no dia.</div>
                  )}
                </div>
              </div>

            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
