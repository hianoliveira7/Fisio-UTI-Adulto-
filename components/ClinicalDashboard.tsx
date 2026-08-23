import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';
import RespSupportCalendarModal from './RespSupportCalendarModal';

interface Props {
  periodLabel: string;
  data: any | null;
}

const DataCard = ({ title, value, subValue, icon, color, list, onClick, description, purpose, goal, status }: any) => {
  const [showInfo, setShowInfo] = useState(false);

  // Determinar cor do status baseado no valor vs meta (se aplicável)
  const getStatusColor = () => {
    if (status === 'success') return 'bg-emerald-500';
    if (status === 'warning') return 'bg-amber-500';
    if (status === 'danger') return 'bg-rose-500';
    return 'bg-slate-300';
  };

  return (
    <div 
      onClick={onClick}
      className={`bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all relative group flex flex-col h-full ${onClick ? 'cursor-pointer hover:border-indigo-400' : ''}`}
    >
      <div className="flex justify-between items-start mb-4">
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl bg-slate-50 dark:bg-slate-800 ${color.replace('bg-', 'text-')}`}>
          <i className={`fas ${icon}`}></i>
        </div>
        <div className="flex items-center gap-2">
          {status && (
            <div className={`w-2.5 h-2.5 rounded-full ${getStatusColor()} animate-pulse`}></div>
          )}          <div 
            onMouseEnter={() => setShowInfo(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-[9px] font-black text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-all uppercase tracking-widest border border-slate-100 dark:border-slate-700 group/info cursor-help"
          >
            <i className="fas fa-info-circle text-[10px] group-hover/info:scale-110 transition-transform"></i>
            <span>Métrica</span>
          </div>
        </div>
      </div>

      <div className="flex-1">
        <h4 className="text-[11px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5">{title}</h4>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">{value}</span>
          {subValue && (
            <span className="text-[10px] font-bold text-slate-400 truncate">{subValue}</span>
          )}
        </div>
      </div>
      
      {goal && (
        <div className="mt-4 pt-4 border-t border-slate-50 dark:border-slate-800">
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Meta: {goal}</span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div className={`h-full ${getStatusColor()}`} style={{ width: '100%' }}></div>
          </div>
        </div>
      )}

      {showInfo && description && (
        <div 
          onMouseLeave={() => setShowInfo(false)}
          className="absolute inset-0 z-30 bg-slate-900/98 backdrop-blur-xl rounded-[2rem] p-5 text-white animate-fadeIn flex flex-col overflow-y-auto scrollbar-none border border-white/10"
        >
          <div className="flex justify-end mb-2">
            <button onClick={() => setShowInfo(false)} className="text-slate-400 hover:text-white transition-colors">
              <i className="fas fa-times text-xs"></i>
            </button>
          </div>
          <div className="space-y-4 my-auto">
            <div className="border-l-2 border-indigo-500 pl-3">
              <h5 className="text-[10px] font-black uppercase tracking-widest mb-1 text-indigo-400 flex items-center gap-2">
                <i className="fas fa-chart-line"></i> O que é?
              </h5>
              <p className="text-[11px] font-medium leading-relaxed text-slate-200">{description}</p>
            </div>
            
            <div className="border-l-2 border-emerald-500 pl-3">
              <h5 className="text-[10px] font-black uppercase tracking-widest mb-1 text-emerald-400 flex items-center gap-2">
                <i className="fas fa-bullseye"></i> Para que serve?
              </h5>
              <p className="text-[11px] font-medium leading-relaxed text-slate-200">
                {purpose || "Auxilia na gestão de recursos e monitoramento da qualidade assistencial."}
              </p>
            </div>
          </div>
        </div>
      )}

      {list && Object.keys(list).length > 0 && (
        <div className="space-y-1.5 mt-3 pt-3 border-t border-slate-50 dark:border-slate-800">
          {Object.entries(list).slice(0, 3).map(([key, val]: any) => (
            <div key={key} className="flex justify-between items-center">
              <span className="text-[9px] font-medium text-slate-500 truncate pr-2">{key}</span>
              <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300">{val}</span>
            </div>
          ))}
          {Object.keys(list).length > 3 && (
            <p className="text-[8px] text-center text-slate-400 font-bold uppercase mt-1">+{Object.keys(list).length - 3} outros</p>
          )}
        </div>
      )}
    </div>
  );
};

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
            // Para indicadores de estado (VM, O2, TQT), o total diário deve ser o número único de pacientes no dia
            const allDetails = [
              ...(shifts['Manhã_details'] || []),
              ...(shifts['Tarde_details'] || []),
              ...(shifts['Noite_details'] || []),
              ...(shifts['Extraordinário_details'] || [])
            ];
            const uniqueTotal = new Set(allDetails).size;
            const sumTotal = (shifts['Manhã'] || 0) + (shifts['Tarde'] || 0) + (shifts['Noite'] || 0) + (shifts['Extraordinário'] || 0);
            
            // Se temos detalhes, usamos o total único (um por dia por paciente)
            // Caso contrário (ex: eventos como intubação), usamos a soma
            const total = allDetails.length > 0 ? uniqueTotal : sumTotal;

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

  const getLOS = (admitDate: string, day: number) => {
    if (!admitDate) return null;
    const start = new Date(admitDate);
    const refDate = new Date(data.year, data.month, day, 23, 59, 59);
    const diffTime = refDate.getTime() - start.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    return diffDays < 0 ? 0 : diffDays;
  };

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
                     <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8">
                        <div>
                           <h4 className="font-black text-2xl text-slate-800 dark:text-white tracking-tight">Dia {selectedDay}</h4>
                           <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mt-1">Detalhamento da Movimentação</p>
                        </div>
                        
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                           <div className="flex flex-col p-3 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 min-w-[100px]">
                              <span className="text-[8px] font-black text-slate-400 uppercase mb-1">Censo Inicial</span>
                              <span className="text-xl font-black text-slate-600 dark:text-slate-400">
                                 {data.dailyStats[selectedDay - 1] !== undefined ? data.dailyStats[selectedDay - 1].patients : '-'}
                              </span>
                           </div>
                           <div className="flex flex-col p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl shadow-sm border border-emerald-100 dark:border-emerald-800 min-w-[100px]">
                              <span className="text-[8px] font-black text-emerald-600 uppercase mb-1">Admissões (+)</span>
                              <span className="text-xl font-black text-emerald-600">{data.dailyStats[selectedDay].admissionsCount}</span>
                           </div>
                           <div className="flex flex-col p-3 bg-rose-50 dark:bg-rose-900/20 rounded-2xl shadow-sm border border-rose-100 dark:border-rose-800 min-w-[100px]">
                              <span className="text-[8px] font-black text-rose-600 uppercase mb-1">Desfechos (-)</span>
                              <span className="text-xl font-black text-rose-600">
                                 {Object.values(data.dailyStats[selectedDay].outcomes || {}).reduce((a: any, b: any) => a + b, 0) as number}
                              </span>
                           </div>
                           <div className="flex flex-col p-3 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-200 dark:shadow-none min-w-[100px]">
                              <span className="text-[8px] font-black text-indigo-100 uppercase mb-1">Censo Final (=)</span>
                              <span className="text-xl font-black text-white">{data.dailyStats[selectedDay].patients}</span>
                           </div>
                        </div>
                     </div>

                     <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {/* Ativos */}
                        <div className="space-y-4">
                           <div className="flex items-center justify-between">
                              <h5 className="text-[10px] font-black text-indigo-600 uppercase tracking-widest flex items-center gap-2">
                                 <i className="fas fa-bed"></i> Em Unidade (Ativos)
                              </h5>
                              <span className="px-2 py-0.5 bg-indigo-100 text-indigo-600 rounded-lg text-[9px] font-black">{data.dailyStats[selectedDay].patients}</span>
                           </div>
                           <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-200">
                              {data.dailyStats[selectedDay].activeDetails?.length > 0 ? data.dailyStats[selectedDay].activeDetails.map((act: any, i: number) => {
                                 const los = getLOS(act.admitDate, selectedDay);
                                 return (
                                    <div key={i} className="flex items-center gap-3 p-3 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 group hover:border-indigo-300 transition-all">
                                       <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs font-bold group-hover:bg-indigo-600 group-hover:text-white transition-all">
                                          <i className="fas fa-user-check"></i>
                                       </div>
                                       <div className="flex-1 min-w-0">
                                          <p className="text-xs font-bold truncate">{act.patient}</p>
                                          <div className="flex items-center gap-2 mt-0.5">
                                             <span className="text-[9px] font-black uppercase text-slate-400">Posto {act.posto}</span>
                                             {los !== null && (
                                                <span className="text-[9px] font-black text-indigo-500 bg-indigo-50 dark:bg-indigo-900/30 px-1.5 rounded-md">
                                                   {los} {los === 1 ? 'dia' : 'dias'}
                                                </span>
                                             )}
                                          </div>
                                       </div>
                                    </div>
                                 );
                              }) : <p className="text-[10px] text-slate-400 italic py-2">Nenhum paciente em unidade.</p>}
                           </div>
                        </div>

                        {/* Admissões */}
                        <div className="space-y-4">
                           <div className="flex items-center justify-between">
                              <h5 className="text-[10px] font-black text-emerald-600 uppercase tracking-widest flex items-center gap-2">
                                 <i className="fas fa-sign-in-alt"></i> Admissões do Dia
                              </h5>
                              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-600 rounded-lg text-[9px] font-black">{data.dailyStats[selectedDay].admissionsCount}</span>
                           </div>
                           <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-200">
                              {data.dailyStats[selectedDay].admissionDetails?.length > 0 ? data.dailyStats[selectedDay].admissionDetails.map((adm: any, i: number) => (
                                 <div key={i} className="flex items-center gap-3 p-3 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
                                    <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs font-bold">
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
                           <div className="flex items-center justify-between">
                              <h5 className="text-[10px] font-black text-rose-600 uppercase tracking-widest flex items-center gap-2">
                                 <i className="fas fa-sign-out-alt"></i> Desfechos do Dia
                              </h5>
                              <span className="px-2 py-0.5 bg-rose-100 text-rose-600 rounded-lg text-[9px] font-black">
                                 {Object.values(data.dailyStats[selectedDay].outcomes || {}).reduce((a: any, b: any) => a + b, 0) as number}
                              </span>
                           </div>
                           <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-200">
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
    
    // Filter out "Falha no TRE" from breakdown
    const filteredBreakdown = Object.fromEntries(
        Object.entries(breakdown || {}).filter(([m]) => m !== 'Falha no TRE')
    );
    
    const total: number = (Object.values(filteredBreakdown || {}) as number[]).reduce((acc: number, curr: number) => acc + (Number(curr) || 0), 0);
    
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
                            {Object.entries(filteredBreakdown || {}).length > 0 ? Object.entries(filteredBreakdown || {}).map(([key, val]: any) => {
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

const PrintReport = ({ data, periodLabel }: any) => {
  if (!data) return null;
  
  const days = data.dailyStats ? Object.keys(data.dailyStats).map(Number).sort((a, b) => a - b) : [];

  const { monthlyMetrics } = data;
  const totalPatientDays = monthlyMetrics?.totalPatientDays || 0;
  const totalVmDays = monthlyMetrics?.totalVmDays || 0;
  const totalO2Days = monthlyMetrics?.totalO2Days || 0;
  const totalVniDays = monthlyMetrics?.totalVniDays || 0;
  const totalTqtOutsideVmDays = monthlyMetrics?.totalTqtOutsideVmDays || 0;

  let totalTrePerformed = 0;
  let totalTreFail = 0;
  let totalTreNotPerformed = 0;
  let totalExtubations = 0;
  let totalExtubationsMedical = 0;
  let totalExtubationsAccidental = 0;
  const totalReintubations = data.respSpec.reintubations || 0;

  if (data.dailyStats) {
    days.forEach(day => {
      const stats = data.dailyStats[day];
      totalTrePerformed += stats.trePerformedCount || 0;
      totalTreFail += stats.treFailCount || 0;
      totalTreNotPerformed += stats.treNotPerformedCount || 0;
      totalExtubations += stats.extubationsCount || 0;
      totalExtubationsMedical += stats.extubationsMedicalCount || 0;
      totalExtubationsAccidental += stats.extubationsAccidentalCount || 0;
    });
  }

  const avgOccupancy = monthlyMetrics?.avgOccupancy?.toFixed(1) || '0.0';
  const avgVm = monthlyMetrics?.avgVm?.toFixed(1) || '0.0';
  const avgO2 = monthlyMetrics?.avgO2?.toFixed(1) || '0.0';
  
  const taxaUtilizacaoVM = monthlyMetrics?.vmUtilizationRate?.toFixed(1) || '0.0';
  const taxaUtilizacaoO2 = monthlyMetrics?.o2UtilizationRate?.toFixed(1) || '0.0';
  const incidenciaTqtForaVm = monthlyMetrics?.tqtOutsideVmIncidence?.toFixed(1) || '0.0';
  const taxaSucessoExtubacaoProgramada = data.respSpec.extubationSuccessRate || '0.0';
  const taxaReintubacao = totalExtubations > 0 ? ((totalReintubations / totalExtubations) * 100).toFixed(1) : '0.0';
  const totalEvaluatedTre = totalTrePerformed + totalTreNotPerformed;
  const taxaTreNaoRealizado = totalEvaluatedTre > 0 ? ((totalTreNotPerformed / totalEvaluatedTre) * 100).toFixed(1) : '0.0';
  const taxaUtilizacaoVni = monthlyMetrics?.vniUtilizationRate?.toFixed(1) || '0.0';
  const incidenciaExtubacaoNaoPlanejada = totalVmDays > 0 ? ((totalExtubationsAccidental / totalVmDays) * 1000).toFixed(1) : '0.0'; // Por 1000 dias de VM

  return (
    <div className="space-y-10 p-8 text-slate-900 bg-white">
      {/* Cabeçalho */}
      <div className="flex justify-between items-start border-b-4 border-slate-900 pb-6">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tighter">Relatório de Indicadores Clínicos</h1>
          <p className="text-sm font-bold text-slate-500 mt-1 uppercase tracking-widest">Unidade de Terapia Intensiva Adulto</p>
          <p className="text-xs font-black text-indigo-600 mt-1 uppercase tracking-widest">Período: {periodLabel}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Gerado em</p>
          <p className="text-xs font-bold">{new Date().toLocaleString('pt-BR')}</p>
        </div>
      </div>

      {/* Grid de Indicadores de Qualidade e Desempenho */}
      <div className="space-y-4">
        <h2 className="text-xs font-black uppercase tracking-widest border-b-2 border-slate-200 pb-2 flex items-center gap-2">
          <i className="fas fa-star text-amber-500"></i> Indicadores de Qualidade e Desempenho
        </h2>
        <div className="grid grid-cols-4 gap-4">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
            <p className="text-[9px] font-black text-slate-400 uppercase">Taxa de Uso de VM no Mês</p>
            <p className="text-2xl font-black text-indigo-600">{taxaUtilizacaoVM}%</p>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
            <p className="text-[9px] font-black text-slate-400 uppercase">Taxa de Uso de O2 no Mês</p>
            <p className="text-2xl font-black text-emerald-600">{taxaUtilizacaoO2}%</p>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
            <p className="text-[9px] font-black text-slate-400 uppercase">Incidência de TQT Fora VM</p>
            <p className="text-2xl font-black text-orange-600">{incidenciaTqtForaVm}%</p>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
            <p className="text-[9px] font-black text-slate-400 uppercase">Sucesso na Extubação Programada</p>
            <p className="text-2xl font-black text-emerald-600">{taxaSucessoExtubacaoProgramada}%</p>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
            <p className="text-[9px] font-black text-slate-400 uppercase">Taxa de Reintubação (48h)</p>
            <p className="text-2xl font-black text-rose-600">{taxaReintubacao}%</p>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
            <p className="text-[9px] font-black text-slate-400 uppercase">Taxa de TRE não realizado</p>
            <p className="text-2xl font-black text-rose-600">{taxaTreNaoRealizado}%</p>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
            <p className="text-[9px] font-black text-slate-400 uppercase">Taxa de Uso de VNI no Mês</p>
            <p className="text-2xl font-black text-blue-600">{taxaUtilizacaoVni}%</p>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
            <p className="text-[9px] font-black text-slate-400 uppercase">Incidência de Extubação Acidental</p>
            <p className="text-2xl font-black text-amber-600">{incidenciaExtubacaoNaoPlanejada} <span className="text-[10px] text-slate-400">/1000 dias VM</span></p>
          </div>
        </div>
      </div>

      {/* Grid de Médias Mensais */}
      <div className="space-y-4">
        <h2 className="text-xs font-black uppercase tracking-widest border-b-2 border-slate-200 pb-2 flex items-center gap-2">
          <i className="fas fa-chart-line text-blue-600"></i> Médias Mensais (Diárias)
        </h2>
        <div className="grid grid-cols-4 gap-4">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
            <p className="text-[9px] font-black text-slate-400 uppercase">Média de Pacientes por Dia</p>
            <p className="text-2xl font-black text-slate-800">{avgOccupancy}</p>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
            <p className="text-[9px] font-black text-slate-400 uppercase">Média de Pacientes em VM</p>
            <p className="text-2xl font-black text-rose-600">{avgVm}</p>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
            <p className="text-[9px] font-black text-slate-400 uppercase">Média de Pacientes em O2</p>
            <p className="text-2xl font-black text-emerald-600">{avgO2}</p>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
            <p className="text-[9px] font-black text-slate-400 uppercase">Média Pacientes TQT fora da VM</p>
            <p className="text-2xl font-black text-amber-600">{monthlyMetrics?.avgTqtOutsideVm?.toFixed(1) || '0.0'}</p>
          </div>
        </div>
      </div>

      {/* Grid de Indicadores Principais */}
      <div className="grid grid-cols-2 gap-8">
        {/* Bloco 1: Censo e Ocupação */}
        <div className="space-y-4">
          <h2 className="text-xs font-black uppercase tracking-widest border-b-2 border-slate-200 pb-2 flex items-center gap-2">
            <i className="fas fa-users text-indigo-600"></i> Censo e Ocupação
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
              <p className="text-[9px] font-black text-slate-400 uppercase">Pacientes Internados Hoje</p>
              <p className="text-2xl font-black">{data.general.currentlyActive}</p>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
              <p className="text-[9px] font-black text-slate-400 uppercase">Uso de VM (Dias)</p>
              <p className="text-2xl font-black text-rose-600">{data.respSupport.totalIntubated}</p>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
              <p className="text-[9px] font-black text-slate-400 uppercase">Uso de TQT (Dias)</p>
              <p className="text-2xl font-black text-amber-600">{data.respSupport.totalTqt}</p>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
              <p className="text-[9px] font-black text-slate-400 uppercase">TQT fora da VM (Dias)</p>
              <p className="text-2xl font-black text-emerald-600">{data.respSpec.tqtOutsideVmCount}</p>
            </div>
          </div>
        </div>

        {/* Bloco 2: Suporte Respiratório (Estatísticas) */}
        <div className="space-y-4">
          <h2 className="text-xs font-black uppercase tracking-widest border-b-2 border-slate-200 pb-2 flex items-center gap-2">
            <i className="fas fa-lungs text-rose-600"></i> Suporte Respiratório (Período)
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
              <p className="text-[9px] font-black text-slate-400 uppercase">Total de Intubações</p>
              <p className="text-2xl font-black">{data.respSpec.intubations}</p>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
              <p className="text-[9px] font-black text-slate-400 uppercase">Total de Extubações</p>
              <p className="text-2xl font-black">{data.respSpec.extubations}</p>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
              <p className="text-[9px] font-black text-slate-400 uppercase">Taxa de Sucesso na Extubação</p>
              <p className="text-2xl font-black text-emerald-600">{data.respSpec.successRate}%</p>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
              <p className="text-[9px] font-black text-slate-400 uppercase">Total de Reintubações (48h)</p>
              <p className="text-2xl font-black text-rose-600">{data.respSpec.reintubations}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Grid de Mortalidade e Performance */}
      <div className="grid grid-cols-2 gap-8">
        {/* Bloco 3: Mortalidade e Permanência */}
        <div className="space-y-4">
          <h2 className="text-xs font-black uppercase tracking-widest border-b-2 border-slate-200 pb-2 flex items-center gap-2">
            <i className="fas fa-chart-pie text-slate-600"></i> Mortalidade e Permanência
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
              <p className="text-[9px] font-black text-slate-400 uppercase">Taxa de Mortalidade Geral (Mês)</p>
              <p className="text-2xl font-black">{data.general.mortalityRate}%</p>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
              <p className="text-[9px] font-black text-slate-400 uppercase">Taxa de Mortalidade em VM</p>
              <p className="text-2xl font-black">{data.general.mortalityVM}%</p>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
              <p className="text-[9px] font-black text-slate-400 uppercase">Média de Dias de Internação (Altas)</p>
              <p className="text-2xl font-black">{data.general.avgStayAlta}d</p>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
              <p className="text-[9px] font-black text-slate-400 uppercase">Média de Dias de Internação (Óbitos)</p>
              <p className="text-2xl font-black">{data.general.avgStayObito}d</p>
            </div>
          </div>
        </div>

        {/* Bloco 4: Performance Funcional */}
        <div className="space-y-4">
          <h2 className="text-xs font-black uppercase tracking-widest border-b-2 border-slate-200 pb-2 flex items-center gap-2">
            <i className="fas fa-running text-purple-600"></i> Performance Funcional
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
              <p className="text-[9px] font-black text-slate-400 uppercase">Ganho Médio de Mobilidade (Escala IMS)</p>
              <p className="text-2xl font-black text-indigo-600">
                {parseFloat(data.performance.avgImsChange) > 0 ? `+${data.performance.avgImsChange}` : data.performance.avgImsChange}
              </p>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
              <p className="text-[9px] font-black text-slate-400 uppercase">Ganho Médio de Força (Escala MRC)</p>
              <p className="text-2xl font-black text-purple-600">
                {parseFloat(data.performance.avgMrcChange) > 0 ? `+${data.performance.avgMrcChange}` : data.performance.avgMrcChange}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Resumo por Posto */}
      <div className="space-y-4">
        <h2 className="text-xs font-black uppercase tracking-widest border-b-2 border-slate-200 pb-2">Resumo Comparativo por Posto</h2>
        <table className="w-full border-collapse border border-slate-200">
          <thead>
            <tr className="bg-slate-900 text-white">
              <th className="p-3 text-[10px] font-black uppercase text-left border border-slate-700">Posto</th>
              <th className="p-3 text-[10px] font-black uppercase text-center border border-slate-700">Ativos</th>
              <th className="p-3 text-[10px] font-black uppercase text-center border border-slate-700">Admissões</th>
              <th className="p-3 text-[10px] font-black uppercase text-center border border-slate-700">Altas</th>
              <th className="p-3 text-[10px] font-black uppercase text-center border border-slate-700">Óbitos</th>
              <th className="p-3 text-[10px] font-black uppercase text-center border border-slate-700">Intub.</th>
              <th className="p-3 text-[10px] font-black uppercase text-center border border-slate-700">Extub.</th>
              <th className="p-3 text-[10px] font-black uppercase text-center border border-slate-700">Uso O2</th>
              <th className="p-3 text-[10px] font-black uppercase text-center border border-slate-700">TQT em VM</th>
              <th className="p-3 text-[10px] font-black uppercase text-center border border-slate-700">TQT fora VM</th>
              <th className="p-3 text-[10px] font-black uppercase text-center border border-slate-700">VNI (Dias)</th>
              <th className="p-3 text-[10px] font-black uppercase text-center border border-slate-700">VM (Pac)</th>
            </tr>
          </thead>
          <tbody className="divide-y border-b">
            {Object.entries(data.breakdownByPosto || {}).sort(([a], [b]) => a.localeCompare(b)).map(([posto, stats]: any) => (
              <tr key={posto} className="even:bg-slate-50">
                <td className="p-3 text-xs font-black border border-slate-200">Posto {posto}</td>
                <td className="p-3 text-xs font-bold text-center border border-slate-200">{stats.activePatients}</td>
                <td className="p-3 text-xs font-bold text-center border border-slate-200">{stats.admissions}</td>
                <td className="p-3 text-xs font-bold text-center text-emerald-600 border border-slate-200">{stats.discharges}</td>
                <td className="p-3 text-xs font-bold text-center text-rose-600 border border-slate-200">{stats.deaths}</td>
                <td className="p-3 text-xs font-bold text-center border border-slate-200">{stats.intubations}</td>
                <td className="p-3 text-xs font-bold text-center border border-slate-200">{stats.extubations}</td>
                <td className="p-3 text-xs font-bold text-center border border-slate-200">{stats.o2Days}</td>
                <td className="p-3 text-xs font-bold text-center border border-slate-200">{stats.tqtVmDays}</td>
                <td className="p-3 text-xs font-bold text-center border border-slate-200">{stats.tqtOutsideVmDays}</td>
                <td className="p-3 text-xs font-bold text-center border border-slate-200">{stats.vniDays}</td>
                <td className="p-3 text-xs font-bold text-center border border-slate-200">{stats.vmPatients}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Tabela de Indicadores Diários */}
      {days.length > 0 && (
        <div className="space-y-4 page-break-before">
          <h2 className="text-xs font-black uppercase tracking-widest border-b-2 border-slate-200 pb-2">Indicadores Diários</h2>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-slate-300">
              <thead>
                <tr className="bg-slate-900 text-white">
                  <th className="p-2 text-[8px] font-black uppercase border border-slate-700 sticky left-0 bg-slate-900 z-10">Dia</th>
                  <th className="p-2 text-[8px] font-black uppercase border border-slate-700">Censo</th>
                  <th className="p-2 text-[8px] font-black uppercase border border-slate-700">VM Total</th>
                  <th className="p-2 text-[8px] font-black uppercase border border-slate-700">TOT</th>
                  <th className="p-2 text-[8px] font-black uppercase border border-slate-700">TQT Total</th>
                  <th className="p-2 text-[8px] font-black uppercase border border-slate-700">TQT em VM</th>
                  <th className="p-2 text-[8px] font-black uppercase border border-slate-700">TQT fora VM</th>
                  <th className="p-2 text-[8px] font-black uppercase border border-slate-700">O2</th>
                  <th className="p-2 text-[8px] font-black uppercase border border-slate-700">VNI</th>
                  <th className="p-2 text-[8px] font-black uppercase border border-slate-700">Sucesso TRE</th>
                  <th className="p-2 text-[8px] font-black uppercase border border-slate-700">TRE não realizado</th>
                  <th className="p-2 text-[8px] font-black uppercase border border-slate-700">Extub.</th>
                  <th className="p-2 text-[8px] font-black uppercase border border-slate-700">Falha Extub.</th>
                  <th className="p-2 text-[8px] font-black uppercase border border-slate-700">Adm.</th>
                  <th className="p-2 text-[8px] font-black uppercase border border-slate-700">Altas</th>
                  <th className="p-2 text-[8px] font-black uppercase border border-slate-700">Óbitos</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {days.map(day => {
                  const stats = data.dailyStats[day];
                  return (
                    <tr key={day} className="even:bg-slate-50 hover:bg-indigo-50/30 transition-colors">
                      <td className="p-2 text-[10px] font-black text-center border border-slate-200 sticky left-0 bg-inherit z-10">{day}</td>
                      <td className="p-2 text-[10px] font-bold text-center border border-slate-200">{stats.patients || 0}</td>
                      <td className="p-2 text-[10px] font-bold text-center border border-slate-200">{stats.intubatedDetails?.length || 0}</td>
                      <td className="p-2 text-[10px] font-bold text-center border border-slate-200">{stats.totDetails?.length || 0}</td>
                      <td className="p-2 text-[10px] font-bold text-center border border-slate-200">{stats.tqtDetails?.length || 0}</td>
                      <td className="p-2 text-[10px] font-bold text-center border border-slate-200">{stats.tqtVmCount || 0}</td>
                      <td className="p-2 text-[10px] font-bold text-center border border-slate-200">{stats.tqtOutsideVmCount || 0}</td>
                      <td className="p-2 text-[10px] font-bold text-center border border-slate-200">{stats.o2Details?.length || 0}</td>
                      <td className="p-2 text-[10px] font-bold text-center border border-slate-200">{stats.vniDetails?.length || 0}</td>
                      <td className="p-2 text-[10px] font-bold text-center border border-slate-200">{stats.treSuccessCount || 0}</td>
                      <td className="p-2 text-[10px] font-bold text-center border border-slate-200 text-rose-600">{stats.treNotPerformedCount || 0}</td>
                      <td className="p-2 text-[10px] font-bold text-center border border-slate-200">{stats.extubationsCount || 0}</td>
                      <td className="p-2 text-[10px] font-bold text-center border border-slate-200 text-rose-600">{stats.extubationsFailureCount || 0}</td>
                      <td className="p-2 text-[10px] font-bold text-center border border-slate-200 text-indigo-600">{stats.admissionsCount || 0}</td>
                      <td className="p-2 text-[10px] font-bold text-center border border-slate-200 text-emerald-600">{stats.outcomes?.['Alta'] || 0}</td>
                      <td className="p-2 text-[10px] font-bold text-center border border-slate-200 text-rose-600">{stats.outcomes?.['Óbito'] || 0}</td>
                    </tr>
                  );
                })}

                {/* Linha de Totais */}
                <tr className="bg-slate-100 font-black">
                  <td className="p-2 text-[8px] uppercase border border-slate-300 sticky left-0 bg-slate-100 z-10">Total</td>
                  <td className="p-2 text-[10px] text-center border border-slate-300">
                    {days.reduce((acc, d) => acc + (data.dailyStats[d].patients || 0), 0)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300">
                    {days.reduce((acc, d) => acc + (data.dailyStats[d].intubatedDetails?.length || 0), 0)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300">
                    {days.reduce((acc, d) => acc + (data.dailyStats[d].totDetails?.length || 0), 0)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300">
                    {days.reduce((acc, d) => acc + (data.dailyStats[d].tqtDetails?.length || 0), 0)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300">
                    {days.reduce((acc, d) => acc + (data.dailyStats[d].tqtVmCount || 0), 0)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300">
                    {days.reduce((acc, d) => acc + (data.dailyStats[d].tqtOutsideVmCount || 0), 0)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300">
                    {days.reduce((acc, d) => acc + (data.dailyStats[d].o2Details?.length || 0), 0)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300">
                    {days.reduce((acc, d) => acc + (data.dailyStats[d].vniDetails?.length || 0), 0)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300">
                    {days.reduce((acc, d) => acc + (data.dailyStats[d].treSuccessCount || 0), 0)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300">
                    {days.reduce((acc, d) => acc + (data.dailyStats[d].treNotPerformedCount || 0), 0)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300">
                    {days.reduce((acc, d) => acc + (data.dailyStats[d].extubationsCount || 0), 0)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300">
                    {days.reduce((acc, d) => acc + (data.dailyStats[d].extubationsFailureCount || 0), 0)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300 text-indigo-600">
                    {days.reduce((acc, d) => acc + (data.dailyStats[d].admissionsCount || 0), 0)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300 text-emerald-600">
                    {days.reduce((acc, d) => acc + (data.dailyStats[d].outcomes?.['Alta'] || 0), 0)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300 text-rose-600">
                    {days.reduce((acc, d) => acc + (data.dailyStats[d].outcomes?.['Óbito'] || 0), 0)}
                  </td>
                </tr>

                {/* Linha de Médias */}
                <tr className="bg-slate-50 font-black italic">
                  <td className="p-2 text-[8px] uppercase border border-slate-300 sticky left-0 bg-slate-50 z-10">Média</td>
                  <td className="p-2 text-[10px] text-center border border-slate-300">
                    {(days.reduce((acc, d) => acc + (data.dailyStats[d].patients || 0), 0) / days.length).toFixed(1)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300">
                    {(days.reduce((acc, d) => acc + (data.dailyStats[d].intubatedDetails?.length || 0), 0) / days.length).toFixed(1)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300">
                    {(days.reduce((acc, d) => acc + (data.dailyStats[d].totDetails?.length || 0), 0) / days.length).toFixed(1)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300">
                    {(days.reduce((acc, d) => acc + (data.dailyStats[d].tqtDetails?.length || 0), 0) / days.length).toFixed(1)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300">
                    {(days.reduce((acc, d) => acc + (data.dailyStats[d].tqtVmCount || 0), 0) / days.length).toFixed(1)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300">
                    {(days.reduce((acc, d) => acc + (data.dailyStats[d].tqtOutsideVmCount || 0), 0) / days.length).toFixed(1)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300">
                    {(days.reduce((acc, d) => acc + (data.dailyStats[d].o2Details?.length || 0), 0) / days.length).toFixed(1)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300">
                    {(days.reduce((acc, d) => acc + (data.dailyStats[d].vniDetails?.length || 0), 0) / days.length).toFixed(1)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300">
                    {(days.reduce((acc, d) => acc + (data.dailyStats[d].treSuccessCount || 0), 0) / days.length).toFixed(1)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300">
                    {(days.reduce((acc, d) => acc + (data.dailyStats[d].treNotPerformedCount || 0), 0) / days.length).toFixed(1)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300">
                    {(days.reduce((acc, d) => acc + (data.dailyStats[d].extubationsCount || 0), 0) / days.length).toFixed(1)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300">
                    {(days.reduce((acc, d) => acc + (data.dailyStats[d].extubationsFailureCount || 0), 0) / days.length).toFixed(1)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300 text-indigo-600">
                    {(days.reduce((acc, d) => acc + (data.dailyStats[d].admissionsCount || 0), 0) / days.length).toFixed(1)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300 text-emerald-600">
                    {(days.reduce((acc, d) => acc + (data.dailyStats[d].outcomes?.['Alta'] || 0), 0) / days.length).toFixed(1)}
                  </td>
                  <td className="p-2 text-[10px] text-center border border-slate-300 text-rose-600">
                    {(days.reduce((acc, d) => acc + (data.dailyStats[d].outcomes?.['Óbito'] || 0), 0) / days.length).toFixed(1)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="pt-10 mt-10 border-t border-dashed border-slate-300 text-center">
        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 italic">Documento gerado automaticamente pelo Portal UTI Adulto</p>
        <p className="text-[8px] font-bold text-slate-300 mt-1">© 2026 Sistema de Gestão de Indicadores Clínicos</p>
      </div>
    </div>
  );
};

const ReportModal = ({ isOpen, onClose, data, periodLabel }: any) => {
  const [isPrinting, setIsPrinting] = useState(false);

  if (!isOpen) return null;

  const handlePrint = () => {
    setIsPrinting(true);
    try {
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.open();
        printWindow.document.write(`
          <html class="light">
            <head>
              <title>Relatório de Indicadores - ${periodLabel}</title>
              ${Array.from(document.querySelectorAll('style, link[rel="stylesheet"]')).map(el => el.outerHTML).join('\n')}
              <style>
                @media print {
                  @page { size: A4 portrait; margin: 10mm; }
                  body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                  .no-print { display: none !important; }
                }
                body { background: white; margin: 0; padding: 0; }
              </style>
            </head>
            <body class="bg-white text-slate-900">
              <div id="print-root"></div>
              <script>
                // Wait for React to render before printing
                setTimeout(() => {
                  window.print();
                }, 1000);
              </script>
            </body>
          </html>
        `);
        printWindow.document.close();
        
        const container = printWindow.document.getElementById('print-root');
        if (container) {
          const root = createRoot(container);
          root.render(<PrintReport data={data} periodLabel={periodLabel} />);
        }
      } else {
        alert("O bloqueador de pop-ups impediu a abertura da página de impressão.");
      }
    } catch (e) {
      console.error(e);
      alert("Erro ao gerar relatório.");
    } finally {
      setIsPrinting(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[200] bg-slate-900/95 flex flex-col animate-fadeIn">
      {/* Barra de Ferramentas */}
      <div className="flex justify-between items-center px-6 py-4 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 shadow-md no-print shrink-0">
         <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 flex items-center justify-center">
                 <i className="fas fa-print"></i>
             </div>
             <div>
                 <h3 className="font-bold text-lg text-slate-800 dark:text-white leading-none">Pré-visualização do Relatório</h3>
                 <p className="text-xs text-slate-500 mt-1">Verifique os dados antes de imprimir</p>
             </div>
         </div>
         <div className="flex gap-4">
            <button 
               onClick={onClose}
               className="px-6 py-3 rounded-xl border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 font-bold text-sm uppercase hover:bg-slate-100 dark:hover:bg-slate-700 transition-all"
            >
               Cancelar
            </button>
            <button 
               onClick={handlePrint} 
               disabled={isPrinting}
               className="px-8 py-3 rounded-xl bg-indigo-600 text-white font-bold text-sm uppercase shadow-lg hover:bg-indigo-700 hover:scale-105 transition-all flex items-center gap-2 disabled:opacity-50 disabled:hover:scale-100"
            >
               {isPrinting ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-print"></i>}
               {isPrinting ? 'Gerando...' : 'Imprimir Relatório'}
            </button>
         </div>
      </div>
      
      {/* Área de Visualização */}
      <div className="flex-1 overflow-auto p-8 flex flex-col items-center gap-8 bg-slate-200/50 dark:bg-black/50">
          <div className="bg-white shadow-2xl scale-[0.8] md:scale-[0.9] lg:scale-100 origin-top transition-transform duration-300 w-full max-w-[210mm] min-h-[297mm]">
              <PrintReport data={data} periodLabel={periodLabel} />
          </div>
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
    const [showVniModal, setShowVniModal] = useState(false);
    const [showStayDetailsModal, setShowStayDetailsModal] = useState<any>(null);
    const [showReportModal, setShowReportModal] = useState(false);
  
  const [filterOutcome, setFilterOutcome] = useState('todos');
  const [viewMode, setViewMode] = useState<'atuais' | 'mensais'>('atuais');
  const [currentPostoFilter, setCurrentPostoFilter] = useState('todos');

  if (!data) return (
    <div className="p-20 text-center bg-white dark:bg-slate-900 rounded-[3rem] border-2 border-dashed border-slate-200">
       <i className="fas fa-chart-line text-4xl text-slate-200 mb-4"></i>
       <p className="font-bold text-slate-400">Processando indicadores...</p>
    </div>
  );

  const totalReintubations = Object.values(data.respSpec.reintMotives || {}).reduce((acc: any, curr: any) => acc + curr, 0);
  
  // Usando os indicadores mensais calculados com precisão no backend
  const { monthlyMetrics } = data;
  const avgOccupancy = monthlyMetrics?.avgOccupancy?.toFixed(1) || '0';
  const avgVentilation = monthlyMetrics?.avgVm?.toFixed(1) || '0';
  const avgO2 = monthlyMetrics?.avgO2?.toFixed(1) || '0';
  const avgTqtOutsideVm = monthlyMetrics?.avgTqtOutsideVm?.toFixed(1) || '0';
  const o2UtilizationRate = monthlyMetrics?.o2UtilizationRate?.toFixed(1) || '0';
  const tqtOutsideVmIncidence = monthlyMetrics?.tqtOutsideVmIncidence?.toFixed(1) || '0';

  const filteredPatientDetails = (data.performance.patientDetails || []).filter((p: any) => {
    const matchesOutcome = filterOutcome === 'todos' || 
      (filterOutcome === 'Em Unidade' && p.isActive) || 
      (filterOutcome === 'Desfecho' && !p.isActive);
    return matchesOutcome;
  });

  // Filtros para Dados Atuais
  const getTodayStatCount = (details: any[]) => {
    if (currentPostoFilter === 'todos') return details?.length || 0;
    return details?.filter((d: any) => String(d.posto) === currentPostoFilter).length || 0;
  };

  const todayStats = data.todayStats || {};
  const todayVmCount = getTodayStatCount(todayStats.intubatedDetails);
  const todayO2Count = getTodayStatCount(todayStats.o2Details);
  const todayTqtVmCount = getTodayStatCount(todayStats.tqtVmDetails);
  const todayTqtArCount = getTodayStatCount(todayStats.tqtArAmbienteDetails);
  const todayCensoCount = currentPostoFilter === 'todos' 
    ? data.general.currentlyActive 
    : (data.breakdownByPosto?.[currentPostoFilter]?.activePatients || 0);

  return (
    <>
      <div className="space-y-12 animate-fadeIn pb-24">
        <CensusModal isOpen={showCensusModal} onClose={() => setShowCensusModal(false)} data={data} />
        <ReportModal isOpen={showReportModal} onClose={() => setShowReportModal(false)} data={data} periodLabel={periodLabel} />
        <StayDetailsModal isOpen={!!showStayDetailsModal} onClose={() => setShowStayDetailsModal(null)} patient={showStayDetailsModal} />
        
        {/* Seletor de Modo de Visualização */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 px-2">
          <div className="flex items-center gap-3 bg-white dark:bg-slate-800 p-1.5 rounded-3xl border-2 border-slate-100 dark:border-slate-700 shadow-xl">
            <button
              onClick={() => setViewMode('atuais')}
              className={`px-8 py-3 rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] transition-all flex items-center gap-3 ${
                viewMode === 'atuais' 
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' 
                  : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'
              }`}
            >
              <i className="fas fa-clock text-sm"></i>
              Dados Atuais
            </button>
            <button
              onClick={() => setViewMode('mensais')}
              className={`px-8 py-3 rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] transition-all flex items-center gap-3 ${
                viewMode === 'mensais' 
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' 
                  : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'
              }`}
            >
              <i className="fas fa-calendar-alt text-sm"></i>
              Dados do Mês
            </button>
          </div>

          {viewMode === 'atuais' && (
             <div className="flex items-center gap-2 bg-indigo-50 dark:bg-indigo-900/20 p-1.5 rounded-2xl shadow-inner overflow-x-auto max-w-full no-scrollbar">
                <button
                  onClick={() => setCurrentPostoFilter('todos')}
                  className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${
                    currentPostoFilter === 'todos' ? 'bg-white dark:bg-slate-800 text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-indigo-600'
                  }`}
                >
                  Global
                </button>
                {['1', '2', '3', '4', '5'].map(p => (
                  <button
                    key={p}
                    onClick={() => setCurrentPostoFilter(p)}
                    className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${
                      currentPostoFilter === p ? 'bg-white dark:bg-slate-800 text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-indigo-600'
                    }`}
                  >
                    Posto {p}
                  </button>
                ))}
             </div>
          )}
        </div>

        {viewMode === 'atuais' ? (
          <div className="space-y-12">
            {/* Seção Dados Atuais */}
            <section className="space-y-6">
              <div className="flex items-center gap-4 px-2">
                <div className="w-2 h-8 bg-indigo-600 rounded-full"></div>
                <div>
                  <h3 className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-[0.3em]">Censo e Suporte Respiratório (Hoje)</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Indicadores em tempo real das últimas 24h</p>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-5 gap-6">
                <DataCard 
                  title="Censo Atual" 
                  value={todayCensoCount} 
                  icon="fa-hospital-user" 
                  color="bg-indigo-600" 
                  description="Número de pacientes ocupando leitos no momento."
                  purpose="Monitorar ocupação."
                />
                <DataCard 
                  title="Pacientes em VM (Hoje)" 
                  value={todayVmCount} 
                  icon="fa-lungs" 
                  color="bg-rose-500" 
                  description="Paciente em ventilação mecânica hoje."
                  onClick={() => setShowIntubatedModal(true)}
                />
                <DataCard 
                  title="Pacientes em O2 (Hoje)" 
                  value={todayO2Count} 
                  icon="fa-wind" 
                  color="bg-emerald-500" 
                  description="Pacientes em uso de oxigenoterapia hoje."
                  onClick={() => setShowO2Modal(true)}
                />
                <DataCard 
                  title="TQT em VM (Hoje)" 
                  value={todayTqtVmCount} 
                  icon="fa-stethoscopes" 
                  color="bg-amber-500" 
                  description="Pacientes traqueostomizados em VM hoje."
                  onClick={() => setShowTqtModal(true)}
                />
                <DataCard 
                  title="TQT em Ar Ambiente (Hoje)" 
                  value={todayTqtArCount} 
                  icon="fa-leaf" 
                  color="bg-teal-500" 
                  description="Pacientes traqueostomizados em ar ambiente hoje."
                />
              </div>
            </section>

            {/* Seção Volume e Fluxo para Hoje - Adaptada */}
            <section className="space-y-6">
              <div className="flex items-center gap-4 px-2">
                <div className="w-2 h-8 bg-slate-500 rounded-full"></div>
                <div>
                  <h3 className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-[0.3em]">Volume e Fluxo (Mês)</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Indicadores acumulados no período selecionado</p>
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
                <DataCard 
                  title="Intubações" 
                  value={data.respSpec.intubations} 
                  icon="fa-plus-circle" 
                  color="bg-rose-500" 
                  subValue={`${data.respSpec.patientsIntubated} pac.`}
                  onClick={() => setShowIntubationModal(true)}
                />
                <DataCard 
                  title="Extubações" 
                  value={data.respSpec.extubations} 
                  icon="fa-check-circle" 
                  color="bg-emerald-500" 
                  subValue={`${data.respSpec.patientsExtubated} pac.`}
                  onClick={() => setShowExtubationModal(true)}
                />
                <DataCard 
                  title="Reintubações 48h" 
                  value={data.respSpec.reintubations} 
                  icon="fa-redo" 
                  color="bg-orange-500" 
                  subValue={`${data.respSpec.patientsReintubated} pac.`}
                  onClick={() => setShowReintubationModal(true)}
                />
                <DataCard 
                  title="Falhas no Desmame" 
                  value={data.respSpec.failures} 
                  icon="fa-times-circle" 
                  color="bg-amber-500" 
                  subValue={`${data.respSpec.patientsWithFailure} pac.`}
                  onClick={() => setShowFailureModal(true)}
                />
                <DataCard 
                  title="Permanência (VM)" 
                  value={`${data.respSpec.avgVmDays}d`} 
                  icon="fa-clock" 
                  color="bg-indigo-500" 
                  subValue="Média/Pac." 
                />
              </div>
            </section>
          </div>
        ) : (
          <div className="space-y-12">
            {/* Seção Dados Mensais */}
            <section className="space-y-6">
              <div className="flex items-center justify-between px-2">
                <div className="flex items-center gap-4">
                  <div className="w-2 h-8 bg-blue-500 rounded-full shadow-lg shadow-blue-500/20"></div>
                  <div>
                    <h3 className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-[0.3em]">Médias e Indicadores Mensais</h3>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Consolidado de médias diárias e taxas de utilização do mês</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setShowReportModal(true)}
                    className="px-6 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-lg shadow-slate-800/20 flex items-center gap-2 group"
                  >
                    <i className="fas fa-print group-hover:scale-110 transition-transform"></i>
                    Imprimir Relatório
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
                <DataCard 
                  title="Média de Pacientes/Dia" 
                  value={avgOccupancy} 
                  icon="fa-chart-line" 
                  color="bg-blue-600" 
                />
                <DataCard 
                  title="Média Pacientes em VM" 
                  value={avgVentilation} 
                  icon="fa-lungs" 
                  color="bg-rose-400" 
                />
                <DataCard 
                  title="Média Pacientes em O2" 
                  value={avgO2} 
                  icon="fa-wind" 
                  color="bg-emerald-400" 
                />
                <DataCard 
                  title="Taxa de Uso de O2" 
                  value={`${o2UtilizationRate}%`} 
                  icon="fa-percentage" 
                  color="bg-teal-600" 
                />
                <DataCard 
                  title="Média TQT fora da VM" 
                  value={avgTqtOutsideVm} 
                  icon="fa-user-minus" 
                  color="bg-amber-600" 
                />
                <DataCard 
                  title="Incidência TQT fora da VM" 
                  value={`${tqtOutsideVmIncidence}%`} 
                  icon="fa-bullseye" 
                  color="bg-orange-600" 
                />
              </div>
            </section>

            {/* Qualidade e Segurança (Apenas Mensal) */}
            <section className="space-y-6">
              <div className="flex items-center gap-4 px-2">
                <div className="w-2 h-8 bg-emerald-500 rounded-full shadow-lg shadow-emerald-500/20"></div>
                <div>
                  <h3 className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-[0.3em]">Qualidade e Segurança</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Métricas de performance e segurança assistencial</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <DataCard 
                  title="Taxa de Reintubação 48h" 
                  value={`${data.respSpec.reintubationRate48h}%`} 
                  icon="fa-percentage" 
                  color="bg-indigo-500" 
                  goal="< 10%"
                  status={parseFloat(data.respSpec.reintubationRate48h) <= 10 ? 'success' : 'danger'}
                />
                <DataCard 
                  title="Sucesso no Desmame" 
                  value={`${data.respSpec.extubationSuccessRate}%`} 
                  icon="fa-check-double" 
                  color="bg-emerald-500" 
                  goal="> 90%"
                  status={parseFloat(data.respSpec.extubationSuccessRate) >= 90 ? 'success' : 'warning'}
                />
                <DataCard 
                  title="Extubações Acidentais" 
                  value={data.respSpec.accidentalExtubations} 
                  icon="fa-exclamation-triangle" 
                  color="bg-rose-700" 
                  goal="Zero"
                  status={data.respSpec.accidentalExtubations === 0 ? 'success' : 'danger'}
                />
                <DataCard 
                  title="Densidade de Uso de VM" 
                  value={`${data.respSpec.vmDensity}%`} 
                  icon="fa-chart-pie" 
                  color="bg-slate-600" 
                />
              </div>
            </section>

            {/* Eficiência do Desmame (Apenas Mensal) */}
            <section className="space-y-6">
              <div className="flex items-center gap-4 px-2">
                <div className="w-2 h-8 bg-amber-500 rounded-full shadow-lg shadow-amber-500/20"></div>
                <div>
                  <h3 className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-[0.3em]">Eficiência do Desmame</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Análise de processos de liberação ventilatória</p>
                </div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div 
                  onClick={() => setShowTreFailModal(true)}
                  className="lg:col-span-2 bg-slate-900 p-10 rounded-[2.5rem] text-white shadow-xl flex flex-col justify-between group cursor-pointer hover:ring-4 hover:ring-indigo-500/30 transition-all relative overflow-hidden"
                >
                  <div className="relative z-10">
                    <div className="flex justify-between items-center mb-8">
                      <h4 className="text-[11px] font-black text-indigo-400 uppercase tracking-[0.2em]">Teste de Respiração Espontânea (TRE)</h4>
                    </div>
                    <div className="grid grid-cols-2 gap-12 mb-10">
                      <div className="space-y-2">
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Média de Dias até o 1º TRE</p>
                        <p className="text-5xl font-black tracking-tighter">{data.respSpec.avgTimeToTre} <span className="text-sm font-normal opacity-50 tracking-normal">dias</span></p>
                      </div>
                      <div className="space-y-2">
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Tempo Médio de Desmame</p>
                        <p className="text-5xl font-black tracking-tighter">{data.respSpec.avgWeaningTime} <span className="text-sm font-normal opacity-50 tracking-normal">dias</span></p>
                      </div>
                    </div>
                  </div>
                </div>
                <DataCard 
                  title="Crônicos (VM > 14d)" 
                  value={data.respSpec.moradores.length} 
                  icon="fa-user-clock" 
                  color="bg-slate-700" 
                  subValue="VM Prolongada"
                />
              </div>
            </section>

            {/* Desfechos e Permanência */}
            <section className="space-y-6">
              <div className="flex items-center gap-4 px-2">
                <div className="w-2 h-8 bg-rose-500 rounded-full shadow-lg shadow-rose-500/20"></div>
                <div>
                  <h3 className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-[0.3em]">Desfechos e Permanência</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Métricas de mortalidade e tempo de internação</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <DataCard 
                  title="Óbitos em VM" 
                  value={data.general.deathsVm} 
                  icon="fa-skull-crossbones" 
                  color="bg-rose-600" 
                />
                <DataCard 
                  title="Óbitos sem VM" 
                  value={data.general.deathsNonVm} 
                  icon="fa-user-minus" 
                  color="bg-slate-500" 
                />
                <DataCard 
                  title="Permanência (Altas)" 
                  value={`${data.general.avgStayAlta}d`} 
                  icon="fa-home" 
                  color="bg-blue-500" 
                />
                <DataCard 
                  title="Permanência (Óbitos)" 
                  value={`${data.general.avgStayObito}d`} 
                  icon="fa-clock" 
                  color="bg-slate-400" 
                />
              </div>
            </section>

            {/* Performance Funcional */}
            <section className="space-y-6">
              <div className="flex items-center gap-4 px-2">
                <div className="w-2 h-8 bg-purple-500 rounded-full shadow-lg shadow-purple-500/20"></div>
                <div>
                  <h3 className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-[0.3em]">Performance Funcional</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Indicadores de reabilitação e força muscular</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <DataCard 
                  title="Ganho Médio IMS" 
                  value={parseFloat(data.performance.avgImsChange || '0') > 0 ? `+${data.performance.avgImsChange}` : data.performance.avgImsChange || '0'} 
                  icon="fa-running" 
                  color="bg-indigo-600" 
                />
                <DataCard 
                  title="Ganho Médio MRC" 
                  value={parseFloat(data.performance.avgMrcChange || '0') > 0 ? `+${data.performance.avgMrcChange}` : data.performance.avgMrcChange || '0'} 
                  icon="fa-dumbbell" 
                  color="bg-purple-600" 
                />
              </div>
            </section>
          </div>
        )}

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
        total={data.respSpec.reintubations}
        shiftData={data.dailyShiftBreakdown?.reintubation}
      />
      <IntubationModal 
        isOpen={showIntubationModal} 
        onClose={() => setShowIntubationModal(false)} 
        breakdown={data.respSpec.intubationMotives}
        total={data.respSpec.intubations}
        shiftData={data.dailyShiftBreakdown?.intubation}
      />
      <RespSupportCalendarModal
        isOpen={showIntubatedModal || showO2Modal || showTqtModal || showVniModal}
        onClose={() => {
          setShowIntubatedModal(false);
          setShowO2Modal(false);
          setShowTqtModal(false);
          setShowVniModal(false);
        }}
        data={data}
      />
      <TreFailModal 
        isOpen={showTreFailModal} 
        onClose={() => setShowTreFailModal(false)} 
        breakdown={data.respSpec.treFailMotives}
        shiftData={data.respSpec.dailyShiftBreakdown?.treFail}
      />
      
      {/* Seção 1: Volume e Fluxo */}
      {/* Esta seção foi movida para dentro do render condicional do viewMode */}

      {/* Seção 2: Qualidade e Segurança */}
      {/* Esta seção foi movida para dentro do render condicional do viewMode */}

      {/* Seção 3: Eficiência do Desmame */}
      {/* Esta seção foi movida para dentro do render condicional do viewMode */}

      {/* Seção 4: Desfechos e Permanência */}
      {/* Esta seção foi movida para dentro do render condicional do viewMode */}

      {/* Seção 5: Performance Funcional */}
      {/* Esta seção foi movida para dentro do render condicional do viewMode */}

      {/* Seção 6: Resumo por Posto (Apenas Visão Global) */}
      {data.isGlobal && data.breakdownByPosto && (
        <section className="space-y-6">
          <div className="flex items-center gap-4 px-2">
            <div className="w-2 h-8 bg-indigo-500 rounded-full shadow-lg shadow-indigo-500/20"></div>
            <div>
              <h3 className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-[0.3em]">Resumo por Posto</h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Visão comparativa entre as unidades</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {Object.entries(data.breakdownByPosto).sort(([a], [b]) => a.localeCompare(b)).map(([posto, stats]: [string, any]) => (
              <div key={posto} className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center text-indigo-600 font-black text-lg">
                      {posto}
                    </div>
                    <div>
                      <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Posto {posto}</h4>
                      <p className="text-[10px] font-bold text-slate-800 dark:text-slate-200">{stats.activePatients} Pacientes Ativos</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Desfechos</span>
                    <span className="text-lg font-black text-slate-900 dark:text-white">{stats.outcomes}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Altas</p>
                    <p className="text-xl font-black text-emerald-600">{stats.discharges}</p>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Óbitos</p>
                    <p className="text-xl font-black text-rose-600">{stats.deaths}</p>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Intubações</p>
                    <p className="text-xl font-black text-amber-600">{stats.intubations}</p>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Extubações</p>
                    <p className="text-xl font-black text-indigo-600">{stats.extubations}</p>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Uso O2 (Dias)</p>
                    <p className="text-xl font-black text-emerald-600">{stats.o2Days}</p>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Uso VNI (Dias)</p>
                    <p className="text-xl font-black text-blue-600">{stats.vniDays}</p>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">TQT em VM (Dias)</p>
                    <p className="text-xl font-black text-rose-600">{stats.tqtVmDays}</p>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">TQT fora VM (Dias)</p>
                    <p className="text-xl font-black text-amber-600">{stats.tqtOutsideVmDays}</p>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/50 col-span-2">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Pacientes em VM (Mês)</p>
                    <p className="text-xl font-black text-rose-600">{stats.vmPatients}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Seção 7: Detalhamento Operacional */}
      <section className="space-y-6">
        <div className="flex items-center gap-4 px-2">
          <div className="w-2 h-8 bg-slate-400 rounded-full shadow-lg shadow-slate-400/20"></div>
          <div>
            <h3 className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-[0.3em]">Detalhamento Operacional</h3>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Visão individualizada por paciente e leito</p>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="p-8 border-b border-slate-100 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-6 bg-slate-50/50 dark:bg-slate-800/20">
            <div>
              <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Indicadores por Paciente</h4>
              <p className="text-[10px] text-slate-500 font-medium mt-1">Total de {filteredPatientDetails.length} registros encontrados</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 bg-white dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-2">Status:</span>
                <select 
                  value={filterOutcome}
                  onChange={(e) => setFilterOutcome(e.target.value)}
                  className="text-[10px] font-black bg-transparent border-none rounded-xl px-3 py-1.5 focus:ring-0 text-indigo-600"
                >
                  <option value="todos">Todos</option>
                  <option value="Em Unidade">Em Unidade</option>
                  <option value="Desfecho">Com Desfecho</option>
                </select>
              </div>
            </div>
          </div>
          <div className="overflow-x-auto max-h-[600px]">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-100/95 dark:bg-slate-800/95 backdrop-blur-sm">
                <tr>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest">Paciente</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest text-center">Posto/Leito</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest text-center">Status</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest text-center">Dias VM</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest text-center">Permanência</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest text-center">IMS</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest text-center">MRC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredPatientDetails.length > 0 ? filteredPatientDetails.map((p: any) => (
                  <tr key={p.id} className="hover:bg-indigo-50/30 dark:hover:bg-indigo-900/10 transition-colors group">
                    <td className="px-8 py-5">
                      <p className="text-xs font-black text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 transition-colors">{p.name}</p>
                    </td>
                    <td className="px-8 py-5 text-center">
                      <span className="text-[10px] font-black uppercase text-slate-400 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 rounded-lg">P-{p.posto} L-{p.leito}</span>
                    </td>
                    <td className="px-8 py-5 text-center">
                      <span className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest ${p.respiratoryStatus === 'VM' ? 'bg-rose-100 text-rose-600 dark:bg-rose-900/30' : 'bg-blue-100 text-blue-600 dark:bg-blue-900/30'}`}>
                        {p.respiratoryStatus}
                      </span>
                    </td>
                    <td className="px-8 py-5 text-center text-xs font-black text-slate-700 dark:text-slate-200">{p.vmDays}</td>
                    <td className="px-8 py-5 text-center text-xs font-black text-slate-700 dark:text-slate-200">{p.stayDays}</td>
                    <td className="px-8 py-5 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <span className="text-xs font-black">{p.imsVar}</span>
                        <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md ${p.imsVar >= 0 ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
                          {p.imsVar >= 0 ? '+' : ''}{p.imsVar}
                        </span>
                      </div>
                    </td>
                    <td className="px-8 py-5 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <span className="text-xs font-black">{p.mrcVar}</span>
                        <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md ${p.mrcVar >= 0 ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
                          {p.mrcVar >= 0 ? '+' : ''}{p.mrcVar}
                        </span>
                      </div>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={7} className="px-8 py-20 text-center">
                      <div className="flex flex-col items-center gap-3 text-slate-300">
                        <i className="fas fa-folder-open text-4xl"></i>
                        <p className="text-xs font-bold uppercase tracking-widest">Nenhum dado disponível para os filtros selecionados.</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  </>
);
};

export default ClinicalDashboard;