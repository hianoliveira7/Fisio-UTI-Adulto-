import React, { useState } from 'react';
import { createPortal } from 'react-dom';

interface Props {
  periodLabel: string;
  data: any | null;
}

const DataCard = ({ title, value, subValue, icon, color, list, onClick }: any) => (
  <div 
    onClick={onClick}
    className={`bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all ${onClick ? 'cursor-pointer hover:border-indigo-400' : ''}`}
  >
    <div className="flex justify-between items-start mb-4">
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl ${color}`}>
        <i className={`fas ${icon}`}></i>
      </div>
      {subValue && (
        <span className="text-[10px] font-black bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-lg text-slate-500">{subValue}</span>
      )}
    </div>
    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{title}</h4>
    <div className="text-3xl font-display font-black text-slate-800 dark:text-white mb-4">{value}</div>
    
    {list && Object.keys(list).length > 0 && (
      <div className="space-y-2 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
        {Object.entries(list).map(([key, val]: any) => (
          <div key={key} className="flex justify-between items-center">
            <span className="text-[9px] font-bold text-slate-500 uppercase truncate pr-4">{key}</span>
            <span className="text-xs font-black text-indigo-600">{val}</span>
          </div>
        ))}
      </div>
    )}
  </div>
);

const ShiftBreakdownTable = ({ data }: any) => {
  if (!data || Object.keys(data).length === 0) return <p className="text-center py-4 text-slate-400 italic text-xs">Sem dados para o período.</p>;
  
  const today = new Date();
  const currentDay = today.getDate();
  const hour = today.getHours();
  let currentShift = 'Noite';
  if (hour >= 7 && hour < 13) currentShift = 'Manhã';
  else if (hour >= 13 && hour < 19) currentShift = 'Tarde';

  const renderCell = (day: number, shift: string, count: number, patients: string[]) => {
    const isToday = day === currentDay;
    const isCurrentShift = isToday && shift === currentShift;
    
    return (
      <td key={shift} className={`py-3 text-center transition-all ${isCurrentShift ? 'bg-indigo-50 dark:bg-indigo-900/30 ring-1 ring-inset ring-indigo-200 dark:ring-indigo-800' : ''}`}>
        <div className="flex flex-col items-center">
          <span className={`text-sm font-black ${count > 0 ? 'text-slate-800 dark:text-white' : 'text-slate-300 dark:text-slate-700'}`}>
            {count}
          </span>
          {patients && patients.length > 0 && (
            <div className="mt-1 flex flex-col gap-0.5">
              {patients.map((p: string, i: number) => (
                <span key={i} className="text-[7px] font-bold text-slate-500 dark:text-slate-400 leading-tight truncate max-w-[60px]" title={p}>
                  {p.split(' ')[0]}
                </span>
              ))}
            </div>
          )}
        </div>
      </td>
    );
  };

  return (
    <div className="overflow-x-auto mt-4">
      <div className="mb-4 flex items-center gap-4 p-3 bg-indigo-50 dark:bg-indigo-900/20 rounded-xl border border-indigo-100 dark:border-indigo-800">
        <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs">
          <i className="fas fa-clock"></i>
        </div>
        <div>
          <p className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">Status Atual</p>
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Dia {currentDay} • Turno {currentShift}</p>
        </div>
      </div>

      <table className="w-full text-[10px] border-collapse">
        <thead>
          <tr className="border-b dark:border-slate-800">
            <th className="py-2 text-left font-black text-slate-400 uppercase">Dia</th>
            <th className="py-2 text-center font-black text-slate-400 uppercase">Manhã</th>
            <th className="py-2 text-center font-black text-slate-400 uppercase">Tarde</th>
            <th className="py-2 text-center font-black text-slate-400 uppercase">Noite</th>
            <th className="py-2 text-center font-black text-slate-400 uppercase">Total</th>
          </tr>
        </thead>
        <tbody className="divide-y dark:divide-slate-800">
          {Object.entries(data).sort((a, b) => parseInt(a[0]) - parseInt(b[0])).map(([dayStr, shifts]: any) => {
            const day = parseInt(dayStr);
            const total = (shifts['Manhã'] || 0) + (shifts['Tarde'] || 0) + (shifts['Noite'] || 0) + (shifts['Extraordinário'] || 0);
            if (total === 0) return null;
            const isToday = day === currentDay;

            return (
              <tr key={day} className={`hover:bg-slate-50 dark:hover:bg-slate-800/50 ${isToday ? 'bg-slate-50/50 dark:bg-slate-800/30' : ''}`}>
                <td className="py-3 px-2">
                  <div className="flex flex-col">
                    <span className={`text-xs font-black ${isToday ? 'text-indigo-600' : 'text-slate-600 dark:text-slate-300'}`}>{day}</span>
                    {isToday && <span className="text-[7px] font-black text-indigo-500 uppercase">Hoje</span>}
                  </div>
                </td>
                {renderCell(day, 'Manhã', shifts['Manhã'] || 0, shifts['Manhã_details'] || [])}
                {renderCell(day, 'Tarde', shifts['Tarde'] || 0, shifts['Tarde_details'] || [])}
                {renderCell(day, 'Noite', shifts['Noite'] || 0, shifts['Noite_details'] || [])}
                <td className="py-3 text-center">
                  <span className="text-sm font-black text-indigo-600">{total}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

const ExtubationModal = ({ isOpen, onClose, breakdown, total, shiftData }: any) => {
    if (!isOpen) return null;
    return createPortal(
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-[2.5rem] shadow-2xl p-8 border border-white/10 overflow-y-auto max-h-[90vh]">
                <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-sm">
                            <i className="fas fa-check-circle"></i>
                        </div>
                        <h3 className="text-xl font-bold">Resumo de Extubações</h3>
                    </div>
                    <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center transition-all"><i className="fas fa-times"></i></button>
                </div>
                <div className="space-y-6">
                    <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total de Fim de VM</p>
                        <p className="text-4xl font-display font-black text-slate-800 dark:text-white">{total}</p>
                    </div>
                    
                    <div>
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Breakdown por Tipo</h4>
                        <div className="space-y-2">
                            {Object.entries(breakdown || {}).map(([key, val]: any) => (
                                <div key={key} className="flex justify-between items-center p-3 bg-white dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800">
                                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300">{key}</span>
                                    <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400 rounded-lg font-black text-xs">{val}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div>
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Detalhamento Diário e Turno</h4>
                        <ShiftBreakdownTable data={shiftData} />
                    </div>
                </div>
                <button onClick={onClose} className="w-full mt-8 py-4 bg-slate-900 text-white rounded-2xl font-bold text-xs uppercase tracking-widest hover:bg-slate-800 transition-all">Fechar</button>
            </div>
        </div>,
        document.body
    );
};

const FailureModal = ({ isOpen, onClose, breakdown, total, shiftData }: any) => {
    if (!isOpen) return null;
    return createPortal(
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-[2.5rem] shadow-2xl p-8 border border-white/10 overflow-y-auto max-h-[90vh]">
                <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shadow-sm">
                            <i className="fas fa-times-circle"></i>
                        </div>
                        <h3 className="text-xl font-bold">Falhas de Extubação</h3>
                    </div>
                    <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center transition-all"><i className="fas fa-times"></i></button>
                </div>
                <div className="space-y-6">
                    <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total de Falhas no Período</p>
                        <p className="text-4xl font-display font-black text-slate-800 dark:text-white">{total}</p>
                    </div>

                    <div>
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Motivos de Falha</h4>
                        <div className="space-y-2">
                            {Object.entries(breakdown || {}).length > 0 ? Object.entries(breakdown || {}).map(([key, val]: any) => (
                                <div key={key} className="flex justify-between items-center p-3 bg-white dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800">
                                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300">{key}</span>
                                    <span className="px-2 py-0.5 bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400 rounded-lg font-black text-xs">{val}</span>
                                </div>
                            )) : (
                            <p className="text-center py-4 text-slate-400 italic text-xs">Nenhum motivo registrado.</p>
                            )}
                        </div>
                    </div>

                    <div>
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Detalhamento Diário e Turno</h4>
                        <ShiftBreakdownTable data={shiftData} />
                    </div>
                </div>
                <button onClick={onClose} className="w-full mt-8 py-4 bg-slate-900 text-white rounded-2xl font-bold text-xs uppercase tracking-widest hover:bg-slate-800 transition-all">Fechar</button>
            </div>
        </div>,
        document.body
    );
};

const ReintubationModal = ({ isOpen, onClose, breakdown, total, shiftData }: any) => {
    if (!isOpen) return null;
    return createPortal(
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-[2.5rem] shadow-2xl p-8 border border-white/10 overflow-y-auto max-h-[90vh]">
                <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shadow-sm">
                            <i className="fas fa-redo"></i>
                        </div>
                        <h3 className="text-xl font-bold">Resumo de Reintubações</h3>
                    </div>
                    <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center transition-all"><i className="fas fa-times"></i></button>
                </div>
                <div className="space-y-6">
                    <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total de Reintubações</p>
                        <p className="text-4xl font-display font-black text-slate-800 dark:text-white">{total}</p>
                    </div>

                    <div>
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Motivos</h4>
                        <div className="space-y-2">
                            {Object.entries(breakdown || {}).length > 0 ? Object.entries(breakdown || {}).map(([key, val]: any) => (
                                <div key={key} className="flex justify-between items-center p-3 bg-white dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800">
                                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300">{key}</span>
                                    <span className="px-2 py-0.5 bg-rose-50 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400 rounded-lg font-black text-xs">{val}</span>
                                </div>
                            )) : (
                            <p className="text-center py-4 text-slate-400 italic text-xs">Nenhum motivo registrado.</p>
                            )}
                        </div>
                    </div>

                    <div>
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Detalhamento Diário e Turno</h4>
                        <ShiftBreakdownTable data={shiftData} />
                    </div>
                </div>
                <button onClick={onClose} className="w-full mt-8 py-4 bg-slate-900 text-white rounded-2xl font-bold text-xs uppercase tracking-widest hover:bg-slate-800 transition-all">Fechar</button>
            </div>
        </div>,
        document.body
    );
};

const IntubationModal = ({ isOpen, onClose, breakdown, total, shiftData }: any) => {
    if (!isOpen) return null;
    return createPortal(
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-[2.5rem] shadow-2xl p-8 border border-white/10 overflow-y-auto max-h-[90vh]">
                <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shadow-sm">
                            <i className="fas fa-plus-circle"></i>
                        </div>
                        <h3 className="text-xl font-bold">Resumo de Intubações</h3>
                    </div>
                    <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center transition-all"><i className="fas fa-times"></i></button>
                </div>
                <div className="space-y-6">
                    <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total de Intubações (Novas)</p>
                        <p className="text-4xl font-display font-black text-slate-800 dark:text-white">{total}</p>
                    </div>

                    <div>
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Motivos</h4>
                        <div className="space-y-2">
                            {Object.entries(breakdown || {}).length > 0 ? Object.entries(breakdown || {}).map(([key, val]: any) => (
                                <div key={key} className="flex justify-between items-center p-3 bg-white dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800">
                                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300">{key}</span>
                                    <span className="px-2 py-0.5 bg-rose-50 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400 rounded-lg font-black text-xs">{val}</span>
                                </div>
                            )) : (
                            <p className="text-center py-4 text-slate-400 italic text-xs">Nenhum motivo registrado.</p>
                            )}
                        </div>
                    </div>

                    <div>
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Detalhamento Diário e Turno</h4>
                        <ShiftBreakdownTable data={shiftData} />
                    </div>
                </div>
                <button onClick={onClose} className="w-full mt-8 py-4 bg-slate-900 text-white rounded-2xl font-bold text-xs uppercase tracking-widest hover:bg-slate-800 transition-all">Fechar</button>
            </div>
        </div>,
        document.body
    );
};

const GenericBreakdownModal = ({ isOpen, onClose, title, icon, color, total, shiftData, subTitle }: any) => {
    if (!isOpen) return null;
    return createPortal(
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-[2.5rem] shadow-2xl p-8 border border-white/10 overflow-y-auto max-h-[90vh]">
                <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-sm ${color}`}>
                            <i className={`fas ${icon}`}></i>
                        </div>
                        <h3 className="text-xl font-bold">{title}</h3>
                    </div>
                    <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center transition-all"><i className="fas fa-times"></i></button>
                </div>
                <div className="space-y-6">
                    <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{subTitle || 'Total no Período'}</p>
                        <p className="text-4xl font-display font-black text-slate-800 dark:text-white">{total}</p>
                    </div>

                    <div>
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Detalhamento Diário e Turno</h4>
                        <ShiftBreakdownTable data={shiftData} />
                    </div>
                </div>
                <button onClick={onClose} className="w-full mt-8 py-4 bg-slate-900 text-white rounded-2xl font-bold text-xs uppercase tracking-widest hover:bg-slate-800 transition-all">Fechar</button>
            </div>
        </div>,
        document.body
    );
};


const CensusModal = ({ isOpen, onClose, data }: any) => {
  const [modalTab, setModalTab] = useState<'geral' | 'calendario'>('calendario');
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  if (!isOpen || !data) return null;

  const daysInMonth = Object.keys(data.dailyStats || {}).length;
  const firstDay = new Date(data.year, data.month, 1).getDay();

  return createPortal(
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-slate-900 w-full max-w-4xl rounded-[3rem] shadow-2xl border border-white/20 overflow-hidden flex flex-col max-h-[90vh]">
        <header className="px-8 py-6 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center">
           <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg"><i className="fas fa-users"></i></div>
              <div>
                 <h3 className="text-xl font-bold">Detalhamento de Censo e Perfil</h3>
                 <p className="text-[10px] font-black uppercase text-indigo-500 tracking-widest">{data.periodLabel}</p>
              </div>
           </div>
           <button onClick={onClose} className="w-10 h-10 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center transition-all"><i className="fas fa-times"></i></button>
        </header>

        <div className="flex bg-white dark:bg-slate-900 p-4 border-b dark:border-slate-800 gap-2">
            <button onClick={() => setModalTab('calendario')} className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase transition-all ${modalTab === 'calendario' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-100'}`}>Calendário Mensal</button>
            <button onClick={() => setModalTab('geral')} className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase transition-all ${modalTab === 'geral' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-100'}`}>Visão Geral</button>
        </div>

        <div className="flex-1 overflow-y-auto p-8">
           {modalTab === 'calendario' && (
             <div className="space-y-8">
                <div className="grid grid-cols-7 gap-3">
                   {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(d => (
                     <div key={d} className="text-center text-[10px] font-black text-slate-400 uppercase py-2">{d}</div>
                   ))}
                   {Array.from({ length: firstDay }).map((_, i) => <div key={i} />)}
                   {Object.entries(data.dailyStats || {}).map(([day, stats]: any) => (
                     <button 
                        key={day} 
                        onClick={() => setSelectedDay(parseInt(day))}
                        className={`aspect-square rounded-2xl border-2 p-2 flex flex-col items-center justify-center transition-all hover:scale-105 ${selectedDay === parseInt(day) ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-900/30' : 'border-slate-100 dark:border-slate-800'}`}
                     >
                        <span className="text-xs font-black text-slate-400 mb-1">{day}</span>
                        <span className="text-lg font-bold text-slate-800 dark:text-white leading-none">{stats.patients}</span>
                        <p className="text-[8px] font-bold text-slate-400 uppercase mt-0.5">PCTS</p>
                        <div className="flex gap-1 mt-1">
                           {Object.keys(stats.outcomes || {}).length > 0 && <div className="w-1.5 h-1.5 rounded-full bg-rose-500 shadow-sm animate-pulse" title="Desfechos"></div>}
                           {stats.admissionsCount > 0 && <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-sm" title="Admissões"></div>}
                        </div>
                     </button>
                   ))}
                </div>

                {selectedDay && (
                  <div className="bg-slate-50 dark:bg-slate-800/50 rounded-3xl p-6 border border-indigo-100 dark:border-indigo-900 animate-slideUp">
                     <h4 className="font-bold text-lg mb-6 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                        <span>Movimentação no dia {selectedDay}</span>
                        <div className="flex flex-wrap gap-2">
                           <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-700 rounded-xl shadow-sm border border-slate-100 dark:border-slate-600">
                              <span className="text-[10px] font-black text-slate-400 uppercase">Ativos:</span>
                              <span className="text-xs font-black text-slate-800 dark:text-white">{data.dailyStats[selectedDay].patients}</span>
                           </div>
                           <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-900/30 rounded-xl shadow-sm border border-emerald-100 dark:border-emerald-800">
                              <span className="text-[10px] font-black text-emerald-600 uppercase">Admissões:</span>
                              <span className="text-xs font-black text-emerald-600">{data.dailyStats[selectedDay].admissionsCount}</span>
                           </div>
                           <div className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 dark:bg-rose-900/30 rounded-xl shadow-sm border border-rose-100 dark:border-rose-800">
                              <span className="text-[10px] font-black text-rose-600 uppercase">Desfechos:</span>
                              <span className="text-xs font-black text-rose-600">{Object.values(data.dailyStats[selectedDay].outcomes || {}).reduce((a: any, b: any) => a + b, 0) as number}</span>
                           </div>
                        </div>
                     </h4>

                     <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {/* Ativos */}
                        <div className="space-y-4">
                           <h5 className="text-[10px] font-black text-indigo-600 uppercase tracking-widest flex items-center gap-2">
                              <i className="fas fa-bed"></i> Em Unidade (Ativos)
                           </h5>
                           <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-200">
                              {data.dailyStats[selectedDay].activeDetails?.length > 0 ? data.dailyStats[selectedDay].activeDetails.map((act: any, i: number) => (
                                 <div key={i} className="flex items-center gap-3 p-3 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
                                    <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center text-xs font-bold">
                                       <i className="fas fa-user-check"></i>
                                    </div>
                                    <div>
                                       <p className="text-xs font-bold">{act.patient}</p>
                                       <p className="text-[9px] font-black uppercase text-slate-400">Posto {act.posto}</p>
                                    </div>
                                 </div>
                              )) : <p className="text-[10px] text-slate-400 italic py-2">Nenhum paciente em unidade.</p>}
                           </div>
                        </div>

                        {/* Admissões */}
                        <div className="space-y-4">
                           <h5 className="text-[10px] font-black text-emerald-600 uppercase tracking-widest flex items-center gap-2">
                              <i className="fas fa-sign-in-alt"></i> Admissões do Dia
                           </h5>
                           <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-200">
                              {data.dailyStats[selectedDay].admissionDetails?.length > 0 ? data.dailyStats[selectedDay].admissionDetails.map((adm: any, i: number) => (
                                 <div key={i} className="flex items-center gap-3 p-3 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
                                    <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center text-xs font-bold">
                                       <i className="fas fa-user-plus"></i>
                                    </div>
                                    <div>
                                       <p className="text-xs font-bold">{adm.patient}</p>
                                       <p className="text-[9px] font-black uppercase text-slate-400">Posto {adm.posto}</p>
                                    </div>
                                 </div>
                              )) : <p className="text-[10px] text-slate-400 italic py-2">Nenhuma admissão registrada.</p>}
                           </div>
                        </div>

                        {/* Desfechos */}
                        <div className="space-y-4">
                           <h5 className="text-[10px] font-black text-rose-600 uppercase tracking-widest flex items-center gap-2">
                              <i className="fas fa-sign-out-alt"></i> Desfechos do Dia
                           </h5>
                           <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-200">
                              {data.dailyStats[selectedDay].outcomeDetails?.length > 0 ? data.dailyStats[selectedDay].outcomeDetails.map((o: any, i: number) => (
                                 <div key={i} className="flex items-center gap-3 p-3 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
                                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold ${o.type === 'Óbito' ? 'bg-slate-700' : o.type === 'Alta' ? 'bg-emerald-500' : 'bg-amber-500'}`}>
                                       {o.type.charAt(0)}
                                    </div>
                                    <div>
                                       <p className="text-xs font-bold">{o.patient}</p>
                                       <p className="text-[9px] font-black uppercase text-slate-400">Posto {o.posto} • {o.type}</p>
                                    </div>
                                 </div>
                              )) : <p className="text-[10px] text-slate-400 italic py-2">Nenhum desfecho registrado.</p>}
                           </div>
                        </div>
                     </div>
                  </div>
                )}
             </div>
           )}

           {modalTab === 'geral' && (
              <div className="space-y-8 animate-fadeIn">
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="p-8 bg-indigo-50 dark:bg-indigo-900/30 rounded-[2.5rem] border border-indigo-100 dark:border-indigo-800">
                       <p className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest mb-2">Admitidos no Período</p>
                       <p className="text-5xl font-display font-black">{data.general.totalAdmitted}</p>
                    </div>
                    <div className="p-8 bg-emerald-50 dark:bg-emerald-900/30 rounded-[2.5rem] border border-emerald-100 dark:border-emerald-800">
                       <p className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest mb-2">Atualmente Internados</p>
                       <p className="text-5xl font-display font-black">{data.general.currentlyActive}</p>
                    </div>
                    <div className="p-8 bg-slate-900 text-white rounded-[2.5rem] shadow-xl">
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Desfechos Registrados</p>
                       <p className="text-5xl font-display font-black text-white">{(Object.values(data.general.outcomesTotal || {}) as number[]).reduce((a, b) => a + b, 0)}</p>
                    </div>
                 </div>

                 <div className="bg-white dark:bg-slate-800 p-8 rounded-[3rem] border shadow-sm">
                    <h4 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-8">Estatísticas por Categoria de Desfecho</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                       {Object.entries(data.general.outcomesTotal || {}).map(([type, count]: any) => (
                         <div key={type} className="p-6 bg-slate-50 dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 text-center">
                            <p className="text-[9px] font-black text-slate-500 uppercase mb-1">{type}</p>
                            <p className="text-3xl font-black text-indigo-600">{count}</p>
                         </div>
                       ))}
                    </div>
                 </div>
              </div>
           )}
        </div>
      </div>
    </div>,
    document.body
  );
};

const TreFailModal = ({ isOpen, onClose, breakdown, shiftData }: any) => {
    if (!isOpen) return null;
    const total = Object.values(breakdown || {}).reduce((acc: number, curr: any) => acc + curr, 0);
    
    return createPortal(
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-[2.5rem] shadow-2xl p-8 border border-white/10 overflow-y-auto max-h-[90vh]">
                <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center shadow-sm">
                            <i className="fas fa-exclamation-triangle"></i>
                        </div>
                        <h3 className="text-xl font-bold">Motivos de TRE não realizado</h3>
                    </div>
                    <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center transition-all"><i className="fas fa-times"></i></button>
                </div>
                <div className="space-y-6">
                    <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total de Ocorrências</p>
                        <p className="text-4xl font-display font-black text-slate-800 dark:text-white">{total}</p>
                    </div>
                    <div>
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Distribuição por Motivo</h4>
                        <div className="space-y-3">
                            {Object.entries(breakdown || {}).length > 0 ? Object.entries(breakdown || {}).map(([key, val]: any) => {
                                const percentage = total > 0 ? Math.round((val / total) * 100) : 0;
                                return (
                                    <div key={key} className="space-y-2 p-4 bg-white dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800">
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">{key}</span>
                                            <span className="text-xs font-black text-indigo-600">{val} ({percentage}%)</span>
                                        </div>
                                        <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                            <div className="h-full bg-indigo-500 rounded-full transition-all duration-1000" style={{ width: `${percentage}%` }}></div>
                                        </div>
                                    </div>
                                );
                            }) : (
                            <p className="text-center py-6 text-slate-400 italic text-sm">Nenhum motivo registrado.</p>
                            )}
                        </div>
                    </div>

                    <div>
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Detalhamento Diário e Turno</h4>
                        <ShiftBreakdownTable data={shiftData} />
                    </div>
                </div>
                <button onClick={onClose} className="w-full mt-8 py-4 bg-slate-900 text-white rounded-2xl font-bold text-xs uppercase tracking-widest hover:bg-slate-800 transition-all">Fechar</button>
            </div>
        </div>,
        document.body
    );
};

const StayDetailsModal = ({ isOpen, onClose, patient }: any) => {
    if (!isOpen || !patient) return null;
    return createPortal(
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-[2.5rem] shadow-2xl p-8 border border-white/10">
                <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center shadow-sm">
                            <i className="fas fa-calendar-alt"></i>
                        </div>
                        <h3 className="text-xl font-bold">Datas de Permanência</h3>
                    </div>
                    <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center transition-all"><i className="fas fa-times"></i></button>
                </div>
                <div className="space-y-4">
                    <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Paciente</p>
                        <p className="text-sm font-bold text-slate-800 dark:text-white">{patient.name}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl border border-emerald-100 dark:border-emerald-800">
                            <p className="text-[9px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest mb-1">Admissão</p>
                            <p className="text-xs font-bold">{new Date(patient.admissionDate).toLocaleDateString('pt-BR')} {new Date(patient.admissionDate).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</p>
                        </div>
                        <div className="p-4 bg-rose-50 dark:bg-rose-900/20 rounded-2xl border border-rose-100 dark:border-rose-800">
                            <p className="text-[9px] font-black text-rose-600 dark:text-rose-400 uppercase tracking-widest mb-1">Desfecho</p>
                            <p className="text-xs font-bold">
                                {patient.isActive ? 'Em Unidade' : (patient.outcomeDate ? `${new Date(patient.outcomeDate).toLocaleDateString('pt-BR')} ${new Date(patient.outcomeDate).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : 'Não registrado')}
                            </p>
                        </div>
                    </div>
                    <div className="p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-2xl border border-indigo-100 dark:border-indigo-800 text-center">
                        <p className="text-[9px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest mb-1">Total de Dias</p>
                        <p className="text-2xl font-black">{patient.stayDays} d</p>
                    </div>
                </div>
                <button onClick={onClose} className="w-full mt-8 py-4 bg-slate-900 text-white rounded-2xl font-bold text-xs uppercase tracking-widest hover:bg-slate-800 transition-all">Fechar</button>
            </div>
        </div>,
        document.body
    );
};

const ClinicalDashboard: React.FC<Props> = ({ data, periodLabel }) => {
    const [showCensusModal, setShowCensusModal] = useState(false);
    const [showExtubationModal, setShowExtubationModal] = useState(false);
    const [showIntubationModal, setShowIntubationModal] = useState(false);
    const [showReintubationModal, setShowReintubationModal] = useState(false);
    const [showFailureModal, setShowFailureModal] = useState(false);
    const [showTreFailModal, setShowTreFailModal] = useState(false);
    const [showIntubatedModal, setShowIntubatedModal] = useState(false);
    const [showO2Modal, setShowO2Modal] = useState(false);
    const [showTqtModal, setShowTqtModal] = useState(false);
    const [showStayDetailsModal, setShowStayDetailsModal] = useState<any>(null);
  
  const [filterPosto, setFilterPosto] = useState('todos');
  const [filterOutcome, setFilterOutcome] = useState('todos');

  if (!data) return (
    <div className="p-20 text-center bg-white dark:bg-slate-900 rounded-[3rem] border-2 border-dashed border-slate-200">
       <i className="fas fa-chart-line text-4xl text-slate-200 mb-4"></i>
       <p className="font-bold text-slate-400">Processando indicadores...</p>
    </div>
  );

  const totalReintubations = Object.values(data.respSpec.reintMotives || {}).reduce((acc: any, curr: any) => acc + curr, 0);
  
  const filteredPatientDetails = (data.performance.patientDetails || []).filter((p: any) => {
    const matchesPosto = filterPosto === 'todos' || String(p.posto) === filterPosto;
    const matchesOutcome = filterOutcome === 'todos' || 
      (filterOutcome === 'Em Unidade' && p.isActive) || 
      (filterOutcome === 'Desfecho' && !p.isActive);
    return matchesPosto && matchesOutcome;
  });

  return (
    <div className="space-y-12 animate-fadeIn pb-24">
      <CensusModal isOpen={showCensusModal} onClose={() => setShowCensusModal(false)} data={data} />
      <StayDetailsModal isOpen={!!showStayDetailsModal} onClose={() => setShowStayDetailsModal(null)} patient={showStayDetailsModal} />
      <ExtubationModal 
        isOpen={showExtubationModal} 
        onClose={() => setShowExtubationModal(false)} 
        breakdown={data.respSpec.extubationsBreakdown}
        total={data.respSpec.extubations}
        shiftData={data.dailyShiftBreakdown?.extubation}
      />
      <FailureModal 
        isOpen={showFailureModal} 
        onClose={() => setShowFailureModal(false)} 
        breakdown={data.respSpec.failuresBreakdown}
        total={data.respSpec.failures}
        shiftData={data.dailyShiftBreakdown?.failure}
      />
      <ReintubationModal 
        isOpen={showReintubationModal} 
        onClose={() => setShowReintubationModal(false)} 
        breakdown={data.respSpec.reintMotives}
        total={totalReintubations}
        shiftData={data.dailyShiftBreakdown?.reintubation}
      />
      <IntubationModal 
        isOpen={showIntubationModal} 
        onClose={() => setShowIntubationModal(false)} 
        breakdown={data.respSpec.intubationMotives}
        total={data.respSpec.intubations}
        shiftData={data.dailyShiftBreakdown?.intubation}
      />
      <GenericBreakdownModal
        isOpen={showIntubatedModal}
        onClose={() => setShowIntubatedModal(false)}
        title="Total Intubados"
        icon="fa-user-nurse"
        color="bg-cyan-100 text-cyan-600"
        total={data.respSupport.totalIntubated}
        shiftData={data.dailyShiftBreakdown?.intubated}
        subTitle="Pacientes em VM"
      />
      <GenericBreakdownModal
        isOpen={showO2Modal}
        onClose={() => setShowO2Modal(false)}
        title="O2 Suplementar"
        icon="fa-tint"
        color="bg-blue-100 text-blue-500"
        total={Object.keys(data.respSupport.o2Interfaces || {}).length}
        shiftData={data.dailyShiftBreakdown?.o2}
        subTitle="Pacientes em O2"
      />
      <GenericBreakdownModal
        isOpen={showTqtModal}
        onClose={() => setShowTqtModal(false)}
        title="Total TQT"
        icon="fa-hospital-user"
        color="bg-slate-200 text-slate-700"
        total={data.respSupport.totalTqt}
        shiftData={data.dailyShiftBreakdown?.tqt}
        subTitle="Pacientes com TQT"
      />
      <TreFailModal 
        isOpen={showTreFailModal} 
        onClose={() => setShowTreFailModal(false)} 
        breakdown={data.respSpec.treFailMotives}
        shiftData={data.respSpec.dailyShiftBreakdown?.treFail}
      />
      
      {/* 1. Respiratórios Específicos */}
      <section className="space-y-6">
        <h3 className="text-xs font-black text-indigo-500 uppercase tracking-[0.3em] flex items-center gap-3">
          <i className="fas fa-lungs-virus"></i> Análise Respiratória Crítica
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
          <DataCard 
            title="Intubações" 
            value={data.respSpec.intubations} 
            icon="fa-plus-circle" 
            color="bg-rose-50 text-rose-500" 
            subValue="Clique p/ detalhar"
            onClick={() => setShowIntubationModal(true)}
          />
          <DataCard 
            title="Extubações" 
            value={data.respSpec.extubations} 
            icon="fa-check-circle" 
            color="bg-emerald-50 text-emerald-500" 
            subValue="Clique p/ detalhar"
            onClick={() => setShowExtubationModal(true)}
          />
          <DataCard 
            title="Reintubaations" 
            value={totalReintubations} 
            icon="fa-redo" 
            color="bg-orange-50 text-orange-500" 
            subValue="Clique p/ detalhar"
            onClick={() => setShowReintubationModal(true)}
          />
          <DataCard 
            title="Falhas Extubação" 
            value={data.respSpec.failures} 
            icon="fa-times-circle" 
            color="bg-amber-50 text-amber-500" 
            subValue="Clique p/ detalhar"
            onClick={() => setShowFailureModal(true)}
          />
          <DataCard title="Tempo Médio VM" value={`${data.respSpec.avgVmDays} d`} icon="fa-clock" color="bg-indigo-50 text-indigo-600" subValue="Por Paciente" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-1 gap-6">
           <div 
             onClick={() => setShowTreFailModal(true)}
             className="bg-slate-900 p-8 rounded-[2.5rem] text-white shadow-xl cursor-pointer hover:ring-2 hover:ring-indigo-500 transition-all group"
           >
              <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-6 flex justify-between">
                 <span>TRE - Análise de Falhas</span>
                 <div className="flex items-center gap-2">
                    <span className="text-[8px] opacity-0 group-hover:opacity-100 transition-opacity">Clique para detalhar</span>
                    <i className="fas fa-stethoscope"></i>
                 </div>
              </h4>
              <div className="mb-6 flex items-center gap-4 p-4 bg-white/5 rounded-2xl">
                 <p className="text-[10px] font-bold opacity-60">TEMPO MÉDIO VM ATÉ 1º TRE</p>
                 <p className="text-2xl font-black">{data.respSpec.avgTimeToTre} dias</p>
              </div>
              <div className="space-y-4">
                <p className="text-[9px] font-black text-slate-500 uppercase mb-2">Motivos de TRE não realizado (Gráfico):</p>
                {Object.entries(data.respSpec.treFailMotives || {}).length > 0 ? Object.entries(data.respSpec.treFailMotives || {}).map(([m, v]: any) => {
                  const total = Object.values(data.respSpec.treFailMotives || {}).reduce((a: any, b: any) => a + b, 0) as number;
                  const pct = total > 0 ? Math.round((v / total) * 100) : 0;
                  return (
                    <div key={m} className="space-y-1">
                      <div className="flex justify-between text-[10px] font-bold uppercase">
                        <span className="opacity-70 truncate pr-4">{m}</span>
                        <span className="text-indigo-400">{v}</span>
                      </div>
                      <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                        <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${pct}%` }}></div>
                      </div>
                    </div>
                  );
                }) : (
                  <p className="text-xs text-slate-500 italic">Nenhum registro de falha de TRE.</p>
                )}
              </div>
           </div>
        </div>
      </section>

      {/* Evolução Funcional */}
      <section className="space-y-6">
        <h3 className="text-xs font-black text-purple-600 uppercase tracking-[0.3em] flex items-center gap-3">
          <i className="fas fa-chart-line"></i> Evolução Funcional e Força
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-center items-center text-center">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 flex items-center justify-center text-3xl mb-4 shadow-sm">
              <i className="fas fa-running"></i>
            </div>
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Média de Evolução Funcional (IMS)</h4>
            <div className={`text-5xl font-display font-black mb-2 ${parseFloat(data.performance.avgImsChange || '0') >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
              {parseFloat(data.performance.avgImsChange || '0') > 0 ? '+' : ''}{data.performance.avgImsChange || '0'}
            </div>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-tighter">Pontos na escala IMS por paciente</p>
          </div>
          <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-center items-center text-center">
            <div className="w-16 h-16 rounded-2xl bg-purple-50 dark:bg-purple-900/30 text-purple-600 flex items-center justify-center text-3xl mb-4 shadow-sm">
              <i className="fas fa-dumbbell"></i>
            </div>
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Média de Evolução de Força (MRC)</h4>
            <div className={`text-5xl font-display font-black mb-2 ${parseFloat(data.performance.avgMrcChange || '0') >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
              {parseFloat(data.performance.avgMrcChange || '0') > 0 ? '+' : ''}{data.performance.avgMrcChange || '0'}
            </div>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-tighter">Pontos na escala MRC por paciente</p>
          </div>
        </div>
      </section>

      {/* Indicadores Individuais por Paciente */}
      <section className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <h3 className="text-xs font-black text-indigo-500 uppercase tracking-[0.3em] flex items-center gap-3">
            <i className="fas fa-id-card-alt"></i> Indicadores Individuais por Paciente
          </h3>
          
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-white dark:bg-slate-900 px-4 py-2 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <i className="fas fa-hospital-user text-[10px] text-slate-400"></i>
              <select 
                value={filterPosto} 
                onChange={e => setFilterPosto(e.target.value)}
                className="bg-transparent text-[10px] font-black uppercase outline-none border-none text-slate-600 dark:text-slate-300"
              >
                <option value="todos">Todos Postos</option>
                <option value="1">Posto 1</option>
                <option value="2">Posto 2</option>
                <option value="3">Posto 3</option>
                <option value="4">Posto 4</option>
                <option value="5">Posto 5</option>
              </select>
            </div>
            
            <div className="flex items-center gap-2 bg-white dark:bg-slate-900 px-4 py-2 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <i className="fas fa-filter text-[10px] text-slate-400"></i>
              <select 
                value={filterOutcome} 
                onChange={e => setFilterOutcome(e.target.value)}
                className="bg-transparent text-[10px] font-black uppercase outline-none border-none text-slate-600 dark:text-slate-300"
              >
                <option value="todos">Todos Status</option>
                <option value="Em Unidade">Em Unidade</option>
                <option value="Desfecho">Com Desfecho</option>
              </select>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="max-h-[500px] overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10">
                <tr className="bg-slate-50 dark:bg-slate-950 text-[9px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest border-b dark:border-slate-800">
                  <th className="px-6 py-5">Paciente</th>
                  <th className="px-6 py-5 text-center">Posto/Leito</th>
                  <th className="px-6 py-5 text-center">Resp</th>
                  <th className="px-6 py-5 text-center">VM (Dias)</th>
                  <th className="px-6 py-5 text-center">Permanência</th>
                  <th className="px-6 py-5 text-center">Tempo p/ TRE</th>
                  <th className="px-6 py-5 text-center">Var. IMS</th>
                  <th className="px-6 py-5 text-center">Var. MRC</th>
                  <th className="px-6 py-5 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredPatientDetails.length > 0 ? filteredPatientDetails.map((p: any) => {
                  const hasLongVm = p.vmDays > 7;
                  const hasLongStay = p.stayDays > 15;
                  const hasLateTre = p.timeToTre > 3; 
                  // Piora funcional: MRC 60 é melhor, < é pior. IMS 10 é melhor, < é pior.
                  // Uma variação negativa indica redução de score = piora.
                  const hasWorsening = p.imsVar < 0 || p.mrcVar < 0;

                  return (
                    <tr key={p.id} className={`hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors ${hasWorsening ? 'bg-rose-50/20 dark:bg-rose-900/10' : ''}`}>
                      <td className="px-6 py-5">
                        <p className="font-bold text-sm text-slate-800 dark:text-slate-200">{p.name}</p>
                      </td>
                      <td className="px-6 py-5 text-center">
                        <span className="text-[10px] font-black uppercase text-slate-400">P-{p.posto} L-{p.leito}</span>
                      </td>
                      <td className="px-6 py-5 text-center">
                        <span className={`px-2 py-0.5 rounded-lg text-[9px] font-black uppercase ${p.respiratoryStatus === 'VM' ? 'bg-rose-100 text-rose-600' : 'bg-blue-100 text-blue-600'}`}>
                          {p.respiratoryStatus}
                        </span>
                      </td>
                      <td className={`px-6 py-5 text-center font-bold text-sm ${hasLongVm ? 'text-rose-500 animate-pulse' : 'text-slate-700 dark:text-slate-300'}`}>
                        {p.vmDays} d {hasLongVm && <i className="fas fa-exclamation-triangle text-[10px] ml-1"></i>}
                      </td>
                      <td 
                        onClick={() => setShowStayDetailsModal(p)}
                        className={`px-6 py-5 text-center font-bold text-sm cursor-pointer hover:underline decoration-dotted underline-offset-4 ${hasLongStay ? 'text-orange-500' : 'text-indigo-600 dark:text-indigo-400'}`}
                      >
                        {p.stayDays} d {hasLongStay && <i className="fas fa-hourglass-half text-[10px] ml-1"></i>}
                      </td>
                      <td className={`px-6 py-5 text-center font-bold text-sm ${hasLateTre ? 'text-amber-500' : 'text-slate-700 dark:text-slate-300'}`}>
                        {p.timeToTre > 0 ? `${p.timeToTre} d` : '--'} {hasLateTre && <i className="fas fa-clock text-[10px] ml-1"></i>}
                      </td>
                      <td className={`px-6 py-5 text-center font-black text-sm ${p.imsVar < 0 ? 'text-rose-600' : p.imsVar > 0 ? 'text-emerald-500' : 'text-slate-400'}`}>
                        {p.imsVar > 0 ? '+' : ''}{p.imsVar}
                        {p.imsVar < 0 && <i className="fas fa-arrow-down text-[10px] ml-1 opacity-50"></i>}
                      </td>
                      <td className={`px-6 py-5 text-center font-black text-sm ${p.mrcVar < 0 ? 'text-rose-600' : p.mrcVar > 0 ? 'text-emerald-500' : 'text-slate-400'}`}>
                        {p.mrcVar > 0 ? '+' : ''}{p.mrcVar}
                        {p.mrcVar < 0 && <i className="fas fa-arrow-down text-[10px] ml-1 opacity-50"></i>}
                      </td>
                      <td className="px-6 py-5 text-center">
                        <span className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-tighter ${p.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                          {p.isActive ? 'Em Unidade' : 'Desfecho'}
                        </span>
                      </td>
                    </tr>
                  );
                }) : (
                  <tr>
                    <td colSpan={8} className="px-6 py-20 text-center text-slate-400 italic font-bold">Nenhum dado individual disponível para o período selecionado.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 2. Moradores */}
      {data.respSpec.moradores.length > 0 && (
        <section className="bg-amber-50 dark:bg-amber-900/10 p-8 rounded-[3rem] border border-amber-200">
           <h4 className="text-amber-700 dark:text-amber-400 font-black text-xs uppercase tracking-widest mb-6 flex items-center gap-2">
              <i className="fas fa-home"></i> Pacientes Moradores (VM Prolongada)
           </h4>
           <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {data.respSpec.moradores.map((m: any) => (
                <div key={m.name} className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-amber-100 flex justify-between items-center">
                  <span className="text-xs font-black text-slate-700 dark:text-slate-200 truncate pr-2">{m.name}</span>
                  <span className="shrink-0 px-2 py-1 bg-amber-100 text-amber-700 rounded-lg text-[10px] font-black">{m.days} dias</span>
                </div>
              ))}
           </div>
        </section>
      )}

      {/* 3. Dados Gerais e Suporte */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
         <div className="lg:col-span-1 space-y-6">
            <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest px-2">Censo e Perfil</h3>
            <DataCard 
                title="Censo no Período" 
                value={data.general.uniquePatients} 
                icon="fa-users" 
                color="bg-indigo-50 text-indigo-600" 
                onClick={() => setShowCensusModal(true)}
                subValue="Clique p/ detalhar"
            />
            <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border shadow-sm space-y-6">
               <div className="flex gap-4">
                  <div className="flex-1 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl text-center">
                     <p className="text-[9px] font-black text-blue-600 mb-1">MASCULINO</p>
                     <p className="text-xl font-black">{data.general.genderDist.M}%</p>
                  </div>
                  <div className="flex-1 p-4 bg-pink-50 dark:bg-pink-900/20 rounded-2xl text-center">
                     <p className="text-[9px] font-black text-pink-600 mb-1">FEMININO</p>
                     <p className="text-xl font-black">{data.general.genderDist.F}%</p>
                  </div>
               </div>
               <div className="space-y-4 pt-4 border-t">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-500">Média Idade Geral</span>
                    <span className="text-lg font-black">{data.general.avgAge}a</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-indigo-500">Média Idade em VM</span>
                    <span className="text-lg font-black text-indigo-600">{data.general.avgAgeVm}a</span>
                  </div>
               </div>
            </div>
         </div>

         <div className="lg:col-span-2 space-y-6">
            <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest px-2">Suporte Ventilatório e O2</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
               <DataCard 
                title="Total Intubados" 
                value={data.respSupport.totalIntubated} 
                icon="fa-user-nurse" 
                color="bg-cyan-50 text-cyan-600" 
                subValue="Clique p/ detalhar"
                onClick={() => setShowIntubatedModal(true)}
               />
               <DataCard 
                title="Total TQT" 
                value={data.respSupport.totalTqt} 
                subValue="Clique p/ detalhar" 
                icon="fa-hospital-user" 
                color="bg-slate-100 text-slate-700" 
                onClick={() => setShowTqtModal(true)}
               />
               <DataCard title="Uso de VNI" value={data.respSupport.vniTotalPatients} subValue={`Total Aplicado: ${data.respSupport.vniUsageCount}`} icon="fa-mask" color="bg-purple-50 text-purple-600" />
               <DataCard 
                title="O2 Suplementar" 
                value={Object.keys(data.respSupport.o2Interfaces || {}).length} 
                list={data.respSupport.o2Interfaces} 
                icon="fa-tint" 
                color="bg-blue-50 text-blue-500" 
                subValue="Clique p/ detalhar"
                onClick={() => setShowO2Modal(true)}
               />
            </div>
         </div>
      </section>

      {/* 4. Performance de Metas e Condutas */}
      <section className="space-y-8">
         <h3 className="text-xs font-black text-emerald-600 uppercase tracking-[0.3em] flex items-center gap-3">
          <i className="fas fa-running"></i> Metas Assistenciais vs Execução
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
           <div className="bg-white dark:bg-slate-900 p-10 rounded-[3rem] border shadow-sm">
              <h4 className="text-[10px] font-black text-amber-600 uppercase mb-8">Metas Definidas na Admissão</h4>
              <div className="space-y-4">
                 {Object.entries(data.performance.metasCounts || {}).map(([m, v]: any) => (
                   <div key={m} className="space-y-1">
                      <div className="flex justify-between text-[10px] font-bold uppercase">
                         <span className="text-slate-500 truncate pr-4">{m}</span>
                         <span className="text-amber-600">{v}</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                         <div className="h-full bg-amber-400 rounded-full" style={{ width: `${Math.min((v/data.general.uniquePatients)*100, 100)}%` }}></div>
                      </div>
                   </div>
                 ))}
              </div>
           </div>
           <div className="bg-white dark:bg-slate-900 p-10 rounded-[3rem] border shadow-sm">
              <h4 className="text-[10px] font-black text-emerald-600 uppercase mb-8">Condutas Realizadas (Evoluções)</h4>
              <div className="space-y-4">
                 {Object.entries(data.performance.condutasCounts || {}).map(([c, v]: any) => (
                   <div key={c} className="space-y-1">
                      <div className="flex justify-between text-[10px] font-bold uppercase">
                         <span className="text-slate-500 truncate pr-4">{c}</span>
                         <span className="text-emerald-600">{v}</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                         <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.min((v/(data.general.uniquePatients*30))*100, 100)}%` }}></div>
                      </div>
                   </div>
                 ))}
              </div>
           </div>
        </div>
      </section>
    </div>
  );
};

export default ClinicalDashboard;