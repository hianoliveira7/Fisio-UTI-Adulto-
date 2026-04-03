
import React, { useMemo, useState, useEffect } from 'react';
import { DutyShift, UserProfile } from '../types';
import { fetchGlobalRoster, fetchProfiles } from '../services/api';

interface Props {
  userName: string;
  onBack: () => void;
  userRole?: 'admin' | 'user';
}

const UserRosterView: React.FC<Props> = ({ userName, onBack, userRole }) => {
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [roster, setRoster] = useState<DutyShift[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'calendario' | 'lista'>('calendario');
  const [allProfiles, setAllProfiles] = useState<UserProfile[]>([]);
  const [filterOnlyMine, setFilterOnlyMine] = useState(true);

  const monthYear = useMemo(() => `${(currentMonth + 1).toString().padStart(2, '0')}/${currentYear}`, [currentMonth, currentYear]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [rosterData, profilesData] = await Promise.all([
          fetchGlobalRoster(monthYear),
          fetchProfiles()
        ]);
        setRoster(rosterData);
        setAllProfiles(profilesData);
        setSelectedDay(null);
      } catch (err) {
        console.error("Erro escala:", err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [monthYear]);

  const daysInMonth = useMemo(() => new Date(currentYear, currentMonth + 1, 0).getDate(), [currentMonth, currentYear]);
  const firstDayOfMonth = useMemo(() => new Date(currentYear, currentMonth, 1).getDay(), [currentMonth, currentYear]);
  const monthName = useMemo(() => new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(new Date(currentYear, currentMonth)), [currentYear, currentMonth]);

  const myShifts = useMemo(() => {
    return roster.filter(shift => 
      shift.staff.some(name => name.toLowerCase().trim().includes(userName.toLowerCase().trim()))
    ).sort((a, b) => {
        const dayA = parseInt(a.date.split('/')[0]);
        const dayB = parseInt(b.date.split('/')[0]);
        return dayA - dayB;
    });
  }, [roster, userName]);

  const stats = useMemo(() => {
    return {
      manha: myShifts.filter(s => s.period === 'Manhã').length,
      tarde: myShifts.filter(s => s.period === 'Tarde').length,
      noite: myShifts.filter(s => s.period === 'Noite').length,
      total: myShifts.length
    };
  }, [myShifts]);

  const todayStr = useMemo(() => {
    const d = new Date();
    return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}`;
  }, []);

  const getDayDetails = (dateStr: string) => {
    return roster.filter(s => s.date === dateStr);
  };

  if (loading) return <div className="h-full flex items-center justify-center text-indigo-500"><i className="fas fa-circle-notch fa-spin text-4xl"></i></div>;

  return (
    <div className="flex flex-col h-full animate-fadeIn pb-10">
      <div className="flex flex-col md:flex-row items-center justify-between mb-8 gap-6 px-2">
        <div className="flex items-center gap-4 w-full md:w-auto">
          <button onClick={onBack} className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:text-indigo-600 transition-all shadow-sm"><i className="fas fa-arrow-left"></i></button>
          <div>
            <h2 className="text-3xl font-display font-bold">Minha Escala</h2>
            <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-2">{userName}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3 bg-white dark:bg-slate-800 px-4 py-2 rounded-xl border shadow-sm">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Somente meus plantões</span>
                <button 
                  onClick={() => setFilterOnlyMine(!filterOnlyMine)}
                  className={`w-10 h-5 rounded-full transition-all relative ${filterOnlyMine ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-700'}`}
                >
                  <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-all ${filterOnlyMine ? 'left-6' : 'left-1'}`}></div>
                </button>
            </div>
            <div className="flex bg-white dark:bg-slate-800 p-1 rounded-xl shadow-sm border">
                <button onClick={() => setViewMode('calendario')} className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${viewMode === 'calendario' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400'}`}>Grade</button>
                <button onClick={() => setViewMode('lista')} className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${viewMode === 'lista' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400'}`}>Lista</button>
            </div>
            <div className="flex items-center gap-4 bg-white dark:bg-slate-800 p-2 rounded-2xl border shadow-sm">
                <button onClick={() => setCurrentMonth(prev => prev === 0 ? 11 : prev - 1)} className="w-10 h-10 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"><i className="fas fa-chevron-left text-slate-400"></i></button>
                <span className="text-[10px] font-black uppercase tracking-widest min-w-[120px] text-center">{monthName} {currentYear}</span>
                <button onClick={() => setCurrentMonth(prev => prev === 11 ? 0 : prev + 1)} className="w-10 h-10 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"><i className="fas fa-chevron-right text-slate-400"></i></button>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border shadow-sm flex items-center gap-5">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-900/30 text-amber-600 flex items-center justify-center text-2xl"><i className="fas fa-sun"></i></div>
              <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">MANHÃ</p><p className="text-3xl font-bold">{stats.manha}</p></div>
          </div>
          <div className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border shadow-sm flex items-center gap-5">
              <div className="w-14 h-14 rounded-2xl bg-sky-50 dark:bg-sky-900/30 text-sky-600 flex items-center justify-center text-2xl"><i className="fas fa-cloud-sun"></i></div>
              <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">TARDE</p><p className="text-3xl font-bold">{stats.tarde}</p></div>
          </div>
          <div className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border shadow-sm flex items-center gap-5">
              <div className="w-14 h-14 rounded-2xl bg-purple-50 dark:bg-purple-900/30 text-purple-600 flex items-center justify-center text-2xl"><i className="fas fa-moon"></i></div>
              <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">NOITE</p><p className="text-3xl font-bold">{stats.noite}</p></div>
          </div>
          <div className="bg-indigo-600 p-6 rounded-[2rem] shadow-xl flex items-center gap-5 text-white">
              <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center text-2xl"><i className="fas fa-calendar-check"></i></div>
              <div><p className="text-[10px] font-black opacity-80 uppercase tracking-widest">Total no Mês</p><p className="text-3xl font-bold">{stats.total}</p></div>
          </div>
      </div>

      {viewMode === 'calendario' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 bg-white/40 dark:bg-slate-800/40 backdrop-blur-md rounded-[3rem] p-8 border border-slate-200 dark:border-slate-700 shadow-xl">
            <div className="grid grid-cols-7 gap-3">
                {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(d => (
                <div key={d} className="text-center text-[10px] font-black text-slate-400 uppercase py-2">{d}</div>
                ))}
                {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                <div key={`empty-${i}`} className="aspect-square opacity-0"></div>
                ))}
                {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1;
                const dateStr = `${day.toString().padStart(2, '0')}/${(currentMonth + 1).toString().padStart(2, '0')}`;
                const dayAllShifts = getDayDetails(dateStr);
                const myShiftsOnDay = dayAllShifts.filter(s => s.staff.some(n => n.toLowerCase().includes(userName.toLowerCase())));
                const isMyDay = myShiftsOnDay.length > 0;
                const isToday = dateStr === todayStr && currentMonth === new Date().getMonth();
                const isSelected = selectedDay === dateStr;
                
                // Se o filtro estiver ativo, só mostra os turnos do usuário
                const shiftsToShow = filterOnlyMine ? myShiftsOnDay : dayAllShifts;
                
                return (
                    <button 
                    key={day} 
                    onClick={() => setSelectedDay(dateStr)}
                    className={`
                        aspect-square rounded-2xl border flex flex-col items-center justify-center transition-all relative overflow-hidden
                        ${isMyDay ? 'bg-indigo-600 border-indigo-500 shadow-lg text-white scale-[1.05] z-10' : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700 hover:border-indigo-300'}
                        ${isSelected ? 'ring-4 ring-indigo-300 dark:ring-indigo-900' : ''}
                        ${isToday ? 'ring-2 ring-emerald-500' : ''}
                    `}
                    >
                    <span className={`text-xs font-black ${isMyDay ? 'text-white' : 'text-slate-500'}`}>{day}</span>
                    <div className="flex gap-0.5 mt-1">
                        {shiftsToShow.map((s, idx) => {
                          const isMe = s.staff.some(n => n.toLowerCase().includes(userName.toLowerCase()));
                          const getDotColor = () => {
                              if(isMe) return 'bg-white';
                              if(s.period === 'Manhã') return 'bg-amber-300';
                              if(s.period === 'Tarde') return 'bg-sky-300';
                              return 'bg-purple-300';
                          };
                          return (
                            <div key={idx} className={`w-2 h-2 rounded-full ${getDotColor()}`}></div>
                          );
                        })}
                    </div>
                    {isToday && !isMyDay && <div className="absolute top-1 right-1 w-2 h-2 bg-emerald-500 rounded-full border border-white"></div>}
                    </button>
                );
                })}
            </div>
            </div>

            <div className="lg:col-span-1 space-y-6">
                <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] p-8 border shadow-lg h-full flex flex-col">
                    <div className="mb-6">
                        <h3 className="text-slate-400 font-black text-[10px] uppercase tracking-widest mb-1">Dia Selecionado</h3>
                        <p className="text-2xl font-display font-bold">
                            {selectedDay ? `${selectedDay.split('/')[0]} de ${monthName}` : 'Selecione um dia'}
                        </p>
                    </div>
                    <div className="flex-1 space-y-3 overflow-y-auto pr-2 custom-scrollbar">
                        {selectedDay ? (
                            (() => {
                                const dayShifts = getDayDetails(selectedDay);
                                const filteredDayShifts = filterOnlyMine 
                                    ? dayShifts.filter(s => s.staff.some(n => n.toLowerCase().includes(userName.toLowerCase())))
                                    : dayShifts;

                                if (filteredDayShifts.length === 0) {
                                    return (
                                        <div className="flex flex-col items-center justify-center py-10 opacity-30 text-center">
                                            <i className="fas fa-calendar-minus text-4xl mb-4"></i>
                                            <p className="font-bold text-sm">Nenhum plantão {filterOnlyMine ? 'seu' : ''}<br/>neste dia.</p>
                                        </div>
                                    );
                                }

                                return filteredDayShifts.sort((a,b) => {
                                    const order = { 'Manhã': 1, 'Tarde': 2, 'Noite': 3 };
                                    return order[a.period] - order[b.period];
                                }).map((s, idx) => {
                                    const getTheme = () => {
                                        if(s.period === 'Manhã') return 'bg-amber-50 dark:bg-amber-900/10 border-amber-100';
                                        if(s.period === 'Tarde') return 'bg-sky-50 dark:bg-sky-900/10 border-sky-100';
                                        return 'bg-purple-50 dark:bg-purple-900/10 border-purple-100';
                                    };
                                    const getIcon = () => {
                                        if(s.period === 'Manhã') return 'fa-sun bg-amber-500';
                                        if(s.period === 'Tarde') return 'fa-cloud-sun bg-sky-500';
                                        return 'fa-moon bg-purple-600';
                                    };
                                    return (
                                        <div key={idx} className={`p-4 rounded-[1.5rem] border animate-fadeIn ${getTheme()}`}>
                                            <div className="flex items-center gap-3 mb-3">
                                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs ${getIcon().split(' ')[1]}`}>
                                                    <i className={`fas ${getIcon().split(' ')[0]}`}></i>
                                                </div>
                                                <div>
                                                    <h4 className="font-black text-xs uppercase opacity-80">{s.period}</h4>
                                                    <p className="text-[8px] font-bold opacity-60 uppercase">Equipe de Plantão</p>
                                                </div>
                                            </div>
                                            <div className="flex flex-wrap gap-1.5">
                                                {s.staff.map((name, nIdx) => (
                                                    <div key={nIdx} className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[10px] font-bold ${name.toLowerCase().includes(userName.toLowerCase()) ? 'bg-white dark:bg-slate-700 border-indigo-200 ring-1 ring-indigo-500/20 shadow-sm' : 'bg-white/40 dark:bg-slate-800/40 border-transparent opacity-60'}`}>
                                                        {name.split(' ')[0]}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )
                                });
                            })()
                        ) : (
                            <div className="flex flex-col items-center justify-center py-20 opacity-20 text-center">
                                <i className="fas fa-hand-pointer text-5xl mb-4"></i>
                                <p className="font-bold uppercase tracking-widest text-xs">Selecione uma data<br/>para ver a equipe.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-800 rounded-[3rem] p-8 border shadow-xl animate-fadeIn">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-8 ml-2">Meus Plantões Confirmados</h3>
            <div className="space-y-3">
                {myShifts.length > 0 ? myShifts.map((s, idx) => {
                    const getTheme = () => {
                        if(s.period === 'Manhã') return 'bg-amber-50/20 border-amber-100';
                        if(s.period === 'Tarde') return 'bg-sky-50/20 border-sky-100';
                        return 'bg-purple-50/20 border-purple-100';
                    };
                    const getIcon = () => {
                        if(s.period === 'Manhã') return 'fa-sun bg-amber-500';
                        if(s.period === 'Tarde') return 'fa-cloud-sun bg-sky-500';
                        return 'fa-moon bg-purple-600';
                    };
                    return (
                        <div key={idx} className={`p-4 rounded-2xl border-2 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all hover:scale-[1.01] ${getTheme()}`}>
                            <div className="flex items-center gap-6">
                                <div className="text-center w-12">
                                    <p className="text-xl font-display font-bold leading-none">{s.date.split('/')[0]}</p>
                                    <p className="text-[9px] font-black uppercase text-slate-400 mt-1">{monthName.substring(0,3)}</p>
                                </div>
                                <div className="h-8 w-px bg-slate-200 dark:bg-slate-700"></div>
                                <div className="flex items-center gap-3">
                                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-white text-xs ${getIcon().split(' ')[1]}`}>
                                        <i className={`fas ${getIcon().split(' ')[0]}`}></i>
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold uppercase">{s.period}</p>
                                        <p className="text-[10px] text-slate-400 font-medium">Equipe Confirmada</p>
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-1.5 md:justify-end">
                                {s.staff.map((name, nIdx) => (
                                    <span key={nIdx} className={`px-2 py-0.5 rounded-md text-[9px] font-bold border ${name.toLowerCase().includes(userName.toLowerCase()) ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white dark:bg-slate-900 text-slate-500'}`}>
                                        {name.split(' ')[0]}
                                    </span>
                                ))}
                            </div>
                        </div>
                    );
                }) : (
                    <div className="text-center py-20 text-slate-300 italic">
                        Nenhum plantão encontrado para você neste mês.
                    </div>
                )}
            </div>
        </div>
      )}
    </div>
  );
};

export default UserRosterView;
