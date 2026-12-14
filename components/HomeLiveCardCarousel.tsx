import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Announcement, UserProfile, UserRole } from '../types';
import { fetchRealAnalytics } from '../services/api';

export type HomeNavTarget =
  | 'care_indicators'
  | 'evolution'
  | 'passagem'
  | 'monitoring'
  | 'admissions'
  | 'roster'
  | 'vmsim'
  | 'admin';

interface HomeLiveCardCarouselProps {
  greeting: string;
  userRole: UserRole;
  currentUser: UserProfile | null;
  allProfiles: UserProfile[];
  onlineUserIds: Set<string>;
  latestAnnouncement?: Announcement;
  pendingTasksCount: number;
  nextShift: any;
  isHomeActive: boolean;
  onNavigate: (view: HomeNavTarget) => void;
  onOpenTeam: () => void;
  onOpenAnnouncements: () => void;
  onOpenPendency: () => void;
}

const SLIDE_META = [
  { id: 'principal', label: 'Principal', icon: 'fa-home' },
  { id: 'resumo', label: 'Resumo do Plantão', icon: 'fa-clipboard-check' },
  { id: 'censo', label: 'Censo Respiratório', icon: 'fa-lungs' },
  { id: 'radar', label: 'Radar da Equipe', icon: 'fa-users' },
  { id: 'atalho', label: 'Atalho Inteligente', icon: 'fa-bolt' },
] as const;

export const HomeLiveCardCarousel: React.FC<HomeLiveCardCarouselProps> = ({
  greeting,
  userRole,
  currentUser,
  allProfiles,
  onlineUserIds,
  latestAnnouncement,
  pendingTasksCount,
  nextShift,
  isHomeActive,
  onNavigate,
  onOpenTeam,
  onOpenAnnouncements,
  onOpenPendency,
}) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [isAutoPlay, setIsAutoPlay] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [portalAnalytics, setPortalAnalytics] = useState<any>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  const loadPortalIndicators = useCallback(async () => {
    setLoadingAnalytics(true);
    try {
      const now = new Date();
      const data = await fetchRealAnalytics(now.getMonth(), now.getFullYear(), 'todos');
      setPortalAnalytics(data);
    } catch (err) {
      console.error('Erro ao carregar indicadores da gestão do portal:', err);
    } finally {
      setLoadingAnalytics(false);
    }
  }, []);

  useEffect(() => {
    if (isHomeActive) {
      loadPortalIndicators();
    }
  }, [isHomeActive, loadPortalIndicators]);

  // Alternância automática com pausa ao passar o mouse
  useEffect(() => {
    if (!isAutoPlay || isHovered || !isHomeActive) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % SLIDE_META.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [isAutoPlay, isHovered, isHomeActive, activeSlide]);

  const goPrev = () => {
    setActiveSlide((prev) => (prev - 1 + SLIDE_META.length) % SLIDE_META.length);
  };

  const goNext = () => {
    setActiveSlide((prev) => (prev + 1) % SLIDE_META.length);
  };

  const currentHour = new Date().getHours();
  const currentShiftPeriod: 'Manhã' | 'Tarde' | 'Noite' =
    currentHour >= 7 && currentHour < 13
      ? 'Manhã'
      : currentHour >= 13 && currentHour < 19
      ? 'Tarde'
      : 'Noite';

  // Dados reais vindos dos Indicadores da Gestão do Portal (fetchRealAnalytics)
  const portalSummary = useMemo(() => {
    const todayStats = portalAnalytics?.todayStats || null;
    const general = portalAnalytics?.general || null;
    const breakdown = portalAnalytics?.breakdownByPosto || {};

    const activeTotal =
      typeof general?.currentlyActive === 'number'
        ? general.currentlyActive
        : todayStats?.patients ?? 0;

    const admissionsToday = todayStats?.admissionsCount ?? 0;
    const outcomesToday = todayStats?.outcomes
      ? (Object.values(todayStats.outcomes) as number[]).reduce((acc, v) => acc + (Number(v) || 0), 0)
      : 0;
    const treToday = todayStats?.trePerformedCount ?? 0;
    const extubationsToday = todayStats?.extubationsCount ?? 0;

    const onMv = todayStats?.intubatedDetails?.length ?? 0;
    const tot = todayStats?.totDetails?.length ?? 0;
    const tqt = todayStats?.tqtDetails?.length ?? 0;
    const tqtVm = todayStats?.tqtVmCount ?? 0;
    const tqtOffVm = todayStats?.tqtOutsideVmCount ?? 0;
    const o2 = todayStats?.o2Details?.length ?? 0;
    const vni = todayStats?.vniDetails?.length ?? 0;
    const arAmbiente = todayStats?.arAmbienteCount ?? 0;

    const postosOccupancy = ['1', '2', '3', '4', '5', '6'].map((num) => {
      const pData = breakdown[num] || breakdown[`POSTO ${num}`] || {};
      return {
        id: num,
        name: `Posto ${num}`,
        activePatients: Number(pData.activePatients ?? 0),
        admissionsMonth: Number(pData.admissions ?? 0),
      };
    });

    const occupiedPostosCount = postosOccupancy.filter((p) => p.activePatients > 0).length;

    return {
      activeTotal,
      admissionsToday,
      outcomesToday,
      treToday,
      extubationsToday,
      onMv,
      tot,
      tqt,
      tqtVm,
      tqtOffVm,
      o2,
      vni,
      arAmbiente,
      postosOccupancy,
      occupiedPostosCount,
    };
  }, [portalAnalytics]);

  // Dados reais da equipe (considera apenas usuários realmente online no momento)
  const teamStats = useMemo(() => {
    const onlineMembers = allProfiles.filter((p) => onlineUserIds.has(p.id));
    const availableCount = onlineMembers.filter(
      (p) => p.status === 'Disponível' || p.status === 'No Posto'
    ).length;
    const attendingCount = onlineMembers.filter(
      (p) =>
        p.status === 'Em Atendimento' || p.status === 'Condução de Paciente'
    ).length;

    const displayMembers = onlineMembers.slice(0, 6);

    return {
      onlineCount: onlineMembers.length,
      totalCount: allProfiles.length,
      availableCount,
      attendingCount,
      displayMembers,
    };
  }, [allProfiles, onlineUserIds]);

  // Atalho inteligente baseado no horário do dia
  const smartShortcut = useMemo(() => {
    if ((currentHour >= 6 && currentHour < 10) || (currentHour >= 18 && currentHour < 21)) {
      return {
        phase: 'Troca de Plantão',
        badge: `Início ${currentShiftPeriod}`,
        title: 'Passagem de Plantão & Evoluções',
        subtitle:
          pendingTasksCount > 0
            ? `Você tem ${pendingTasksCount} pendência(s) aguardando atenção e ${portalSummary.activeTotal} paciente(s) ativos na unidade.`
            : `Revise as evoluções dos ${portalSummary.activeTotal} paciente(s) ativos e alinhe as prioridades na passagem.`,
        primaryLabel: 'Abrir Passagem',
        primaryTarget: 'passagem' as HomeNavTarget,
        secondaryLabel: 'Ir para Evoluções',
        secondaryTarget: 'evolution' as HomeNavTarget,
        icon: 'fa-exchange-alt',
        accent: 'from-emerald-500 to-teal-600',
      };
    }

    if ((currentHour >= 16 && currentHour < 18) || (currentHour >= 4 && currentHour < 6)) {
      return {
        phase: 'Fechamento de Turno',
        badge: `Turno ${currentShiftPeriod}`,
        title: 'Conferência de Evoluções & Indicadores',
        subtitle: `Atualmente há ${portalSummary.activeTotal} paciente(s) internados na UTI (${portalSummary.onMv} em VM). Confira os registros antes do fechamento.`,
        primaryLabel: 'Lançar Indicadores',
        primaryTarget: 'care_indicators' as HomeNavTarget,
        secondaryLabel: 'Monitorização',
        secondaryTarget: 'monitoring' as HomeNavTarget,
        icon: 'fa-check-double',
        accent: 'from-amber-500 to-orange-600',
      };
    }

    return {
      phase: 'Rotina do Turno',
      badge: `Plantão ${currentShiftPeriod}`,
      title: 'Acompanhamento Assistencial',
      subtitle: `${portalSummary.activeTotal} paciente(s) ativos distribuídos em ${portalSummary.occupiedPostosCount}/6 postos, com ${portalSummary.onMv} em VM hoje.`,
      primaryLabel: 'Evolução Diária',
      primaryTarget: 'evolution' as HomeNavTarget,
      secondaryLabel: 'Indicadores UTI',
      secondaryTarget: 'care_indicators' as HomeNavTarget,
      icon: 'fa-stethoscope',
      accent: 'from-brand-600 to-indigo-600',
    };
  }, [currentHour, currentShiftPeriod, pendingTasksCount, portalSummary]);

  return (
    <div
      className="relative"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="relative rounded-[3rem] p-8 sm:p-10 lg:p-14 overflow-hidden border border-slate-200 dark:border-slate-800 shadow-2xl bg-white dark:bg-slate-900 transition-all duration-500 min-h-[410px] flex flex-col justify-between">
        <div className="absolute top-0 right-0 w-2/3 h-full bg-gradient-to-l from-brand-50/40 dark:from-brand-900/10 to-transparent pointer-events-none"></div>
        <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-brand-500/5 rounded-full blur-[100px] pointer-events-none"></div>

        {/* Barra superior de controle do quadro (mini botões para passar para o lado + pausa) */}
        <div className="relative z-20 flex items-center justify-between gap-4 mb-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-brand-600/10 dark:bg-brand-400/10 text-brand-700 dark:text-brand-300 rounded-full text-[10px] font-black uppercase tracking-[0.15em] backdrop-blur-md border border-brand-200/50 dark:border-brand-700/30">
            <i className="fas fa-shield-alt animate-pulse"></i>
            <span>
              Acesso Restrito • Equipe{' '}
              {userRole === 'admin'
                ? (currentUser?.is_rotina ? `Administrativa • Rotina (Posto ${currentUser?.assigned_posto || '1'})` : 'Administrativa')
                : userRole === 'rotina'
                  ? `Rotina (Posto ${currentUser?.assigned_posto || '1'})`
                  : 'Assistencial'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100/80 dark:bg-slate-800/80 backdrop-blur-md p-1 rounded-2xl border border-slate-200/70 dark:border-slate-700/70">
            <button
              type="button"
              onClick={() => setIsAutoPlay((prev) => !prev)}
              title={
                isAutoPlay
                  ? 'Pausar troca automática'
                  : 'Ativar troca automática'
              }
              className="w-7 h-7 rounded-xl text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 hover:bg-white dark:hover:bg-slate-700 flex items-center justify-center text-[10px] transition-all"
            >
              <i className={`fas ${isAutoPlay ? 'fa-pause' : 'fa-play'}`}></i>
            </button>
            <button
              type="button"
              onClick={goPrev}
              title="Página anterior"
              className="w-7 h-7 rounded-xl text-slate-500 dark:text-slate-300 hover:bg-brand-600 hover:text-white flex items-center justify-center text-[11px] transition-all active:scale-90"
            >
              <i className="fas fa-chevron-left"></i>
            </button>
            <span className="hidden sm:inline-block px-2 text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-300">
              {activeSlide + 1}/{SLIDE_META.length}
            </span>
            <button
              type="button"
              onClick={goNext}
              title="Próxima página"
              className="w-7 h-7 rounded-xl text-slate-500 dark:text-slate-300 hover:bg-brand-600 hover:text-white flex items-center justify-center text-[11px] transition-all active:scale-90"
            >
              <i className="fas fa-chevron-right"></i>
            </button>
          </div>
        </div>

        {/* Conteúdo da página ativa */}
        <div className="relative z-10 flex-1 flex items-center">
          {/* PÁGINA 1: PRINCIPAL (Saudação + Botões + Ícone clássico do coração) */}
          {activeSlide === 0 && (
            <div className="w-full flex flex-col md:flex-row items-center justify-between gap-10 animate-fadeIn">
              <div className="flex-1">
                <h2 className="text-4xl lg:text-6xl font-display font-extrabold text-slate-900 dark:text-white mb-5 leading-[1.1] tracking-tight">
                  {greeting}, <br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-emerald-500">
                    {currentUser?.full_name?.split(' ')[0]}
                  </span>
                </h2>

                <p className="text-slate-500 dark:text-slate-400 text-base lg:text-lg mb-8 max-w-xl font-medium leading-relaxed">
                  {userRole === 'admin'
                    ? 'Painel de Controle Estratégico. Gerencie permissões da equipe, analise indicadores de qualidade global e mantenha a integridade da base de dados assistenciais.'
                    : 'Sua central de decisão clínica. Registre admissões, evolua seus pacientes e acesse calculadoras baseadas em evidências com agilidade e precisão.'}
                </p>

                <div className="flex flex-wrap gap-4 sm:gap-6">
                  <button
                    type="button"
                    onClick={() => onNavigate('admissions')}
                    className="px-8 lg:px-10 py-4 bg-brand-600 hover:bg-brand-700 text-white rounded-2xl font-bold text-xs uppercase tracking-[0.2em] transition-all shadow-xl shadow-brand-500/30 hover:-translate-y-1 active:scale-95"
                  >
                    <i className="fas fa-plus mr-2"></i> Nova Admissão
                  </button>
                  <button
                    type="button"
                    onClick={onOpenPendency}
                    className="px-8 lg:px-10 py-4 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-2xl font-bold text-xs uppercase tracking-[0.2em] transition-all border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 shadow-lg hover:-translate-y-1 active:scale-95"
                  >
                    Criar Pendência
                  </button>
                </div>
              </div>

              <div className="hidden lg:flex shrink-0 w-72 h-72 items-center justify-center relative">
                <div className="absolute inset-0 bg-brand-600/5 dark:bg-brand-400/5 rounded-full animate-pulse"></div>
                <div className="w-52 h-52 rounded-[3rem] bg-gradient-to-br from-brand-50 to-white dark:from-slate-800 dark:to-slate-900 flex items-center justify-center shadow-inner border border-brand-100 dark:border-brand-800 relative z-10 rotate-3">
                  <i className="fas fa-heartbeat text-8xl text-brand-600/20 dark:text-brand-400/20 absolute"></i>
                  <i className="fas fa-notes-medical text-6xl text-brand-600 dark:text-brand-400 relative animate-float"></i>
                </div>
                <div className="absolute -top-2 right-2 w-16 h-16 rounded-2xl bg-white dark:bg-slate-800 shadow-xl flex items-center justify-center text-brand-600 border border-brand-50 dark:border-slate-700 -rotate-12 z-20">
                  <i className="fas fa-check-circle text-3xl"></i>
                </div>
              </div>
            </div>
          )}

          {/* PÁGINA 2: RESUMO DO PLANTÃO HOJE (via Indicadores da Gestão do Portal) */}
          {activeSlide === 1 && (
            <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center animate-fadeIn">
              <div className="lg:col-span-5 space-y-5">
                <div>
                  <span className="text-[11px] font-black uppercase tracking-[0.2em] text-brand-600 dark:text-brand-400">
                    {userRole === 'admin'
                      ? `Gestão do Portal • Turno ${currentShiftPeriod}`
                      : userRole === 'rotina'
                        ? `Rotina Posto ${currentUser?.assigned_posto || '1'} • Turno ${currentShiftPeriod}`
                        : `Dados da Unidade • Turno ${currentShiftPeriod}`}
                  </span>
                  <h2 className="text-3xl lg:text-4xl font-display font-extrabold text-slate-900 dark:text-white mt-2 leading-tight">
                    Resumo do Plantão Hoje
                  </h2>
                  <p className="text-slate-500 dark:text-slate-400 text-sm lg:text-base mt-3 leading-relaxed">
                    Números em tempo real consolidados a partir das admissões ativas e evoluções registradas na UTI.
                  </p>
                </div>

                {(userRole === 'admin' || userRole === 'rotina') && (
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => onNavigate('admin')}
                      className="px-7 py-3.5 bg-brand-600 hover:bg-brand-700 text-white rounded-2xl font-bold text-xs uppercase tracking-widest transition-all shadow-lg shadow-brand-500/25 flex items-center gap-2"
                    >
                      <span>{userRole === 'rotina' ? `Auditoria Posto ${currentUser?.assigned_posto || '1'}` : 'Abrir Gestão do Portal'}</span>
                      <i className="fas fa-arrow-right"></i>
                    </button>
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/80">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                      Ativos na UTI
                    </p>
                    <p className="text-3xl font-black text-slate-900 dark:text-white mt-1">
                      {loadingAnalytics ? '—' : portalSummary.activeTotal}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-1">Em unidade</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/80">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                      Admissões Hoje
                    </p>
                    <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                      {loadingAnalytics ? '—' : portalSummary.admissionsToday}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-1">Novas entradas</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/80">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                      TRE Hoje
                    </p>
                    <p className="text-3xl font-black text-brand-600 dark:text-brand-400 mt-1">
                      {loadingAnalytics ? '—' : portalSummary.treToday}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-1">
                      {portalSummary.extubationsToday} extubação(ões)
                    </p>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/80">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                      Desfechos Hoje
                    </p>
                    <p className="text-3xl font-black text-indigo-600 dark:text-indigo-400 mt-1">
                      {loadingAnalytics ? '—' : portalSummary.outcomesToday}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-1">Altas / Óbitos</p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/70">
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
                      Pacientes Ativos por Posto
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">
                      Ocupação em tempo real (Postos 1 a 6)
                    </span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {portalSummary.postosOccupancy.map((u) => (
                      <div
                        key={u.id}
                        className={`py-2 px-2.5 rounded-xl text-center border transition-colors ${
                          u.activePatients > 0
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-400'
                        }`}
                      >
                        <p className="text-[10px] font-black uppercase">{u.name}</p>
                        <p className="text-sm font-black mt-0.5">
                          {loadingAnalytics ? '—' : u.activePatients}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PÁGINA 3: CENSO RESPIRATÓRIO RÁPIDO (via Indicadores da Gestão do Portal) */}
          {activeSlide === 2 && (
            <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center animate-fadeIn">
              <div className="lg:col-span-5 space-y-5">
                <div>
                  <span className="text-[11px] font-black uppercase tracking-[0.2em] text-sky-600 dark:text-sky-400">
                    {userRole === 'admin'
                      ? 'Gestão do Portal • Suporte Ventilatório Hoje'
                      : 'Censo do Dia • Suporte Ventilatório'}
                  </span>
                  <h2 className="text-3xl lg:text-4xl font-display font-extrabold text-slate-900 dark:text-white mt-2 leading-tight">
                    Censo Respiratório Rápido
                  </h2>
                  <p className="text-slate-500 dark:text-slate-400 text-sm lg:text-base mt-3 leading-relaxed">
                    Distribuição atual dos pacientes ativos por via aérea e suporte ventilatório nas evoluções de hoje.
                  </p>
                </div>

                {userRole === 'admin' && (
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => onNavigate('admin')}
                      className="px-7 py-3.5 bg-sky-600 hover:bg-sky-700 text-white rounded-2xl font-bold text-xs uppercase tracking-widest transition-all shadow-lg shadow-sky-500/25 flex items-center gap-2"
                    >
                      <span>Abrir Gestão do Portal</span>
                      <i className="fas fa-chart-bar"></i>
                    </button>
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {[
                  {
                    label: 'Em Ventilação Mecânica',
                    sub: `${portalSummary.treToday} TRE realizado(s) hoje`,
                    value: portalSummary.onMv,
                    color: 'bg-sky-500',
                    text: 'text-sky-600 dark:text-sky-400',
                  },
                  {
                    label: 'Intubados (TOT)',
                    sub: 'Via aérea orotraqueal em VM',
                    value: portalSummary.tot,
                    color: 'bg-indigo-500',
                    text: 'text-indigo-600 dark:text-indigo-400',
                  },
                  {
                    label: 'Traqueostomizados (TQT)',
                    sub: `${portalSummary.tqtVm} em VM • ${portalSummary.tqtOffVm} fora VM`,
                    value: portalSummary.tqt,
                    color: 'bg-amber-500',
                    text: 'text-amber-600 dark:text-amber-400',
                  },
                  {
                    label: 'Oxigenoterapia & VNI',
                    sub: `${portalSummary.vni} em VNI • ${portalSummary.arAmbiente} Ar Amb.`,
                    value: portalSummary.o2,
                    color: 'bg-emerald-500',
                    text: 'text-emerald-600 dark:text-emerald-400',
                  },
                ].map((item) => {
                  const denom = Math.max(
                    1,
                    portalSummary.activeTotal,
                    portalSummary.onMv,
                    portalSummary.o2
                  );
                  const pct = Math.min(100, Math.round((item.value / denom) * 100));
                  return (
                    <div
                      key={item.label}
                      className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/80 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-extrabold text-slate-800 dark:text-white">
                            {item.label}
                          </p>
                          <p className="text-[10px] font-medium text-slate-400 mt-0.5">
                            {item.sub}
                          </p>
                        </div>
                        <span className={`text-2xl font-black ${item.text}`}>
                          {loadingAnalytics ? '—' : item.value}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-200/80 dark:bg-slate-900 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${item.color} transition-all duration-500`}
                          style={{ width: `${item.value > 0 ? Math.max(10, pct) : 0}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* PÁGINA 4: RADAR DA EQUIPE NA UTI */}
          {activeSlide === 3 && (
            <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center animate-fadeIn">
              <div className="lg:col-span-6 space-y-5">
                <div>
                  <span className="text-[11px] font-black uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">
                    Colaboração em Tempo Real
                  </span>
                  <h2 className="text-3xl lg:text-4xl font-display font-extrabold text-slate-900 dark:text-white mt-2 leading-tight">
                    Radar da Equipe na UTI
                  </h2>
                  <p className="text-slate-500 dark:text-slate-400 text-sm lg:text-base mt-3 leading-relaxed">
                    Veja colegas online no plantão, acompanhe o status de atendimento e acesse comunicados importantes do mural.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={onOpenTeam}
                    className="px-7 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold text-xs uppercase tracking-widest transition-all shadow-lg shadow-indigo-500/25 flex items-center gap-2"
                  >
                    <span>Abrir Chat & Equipe</span>
                    <i className="fas fa-comments"></i>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenAnnouncements}
                    className="px-6 py-3.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-2xl font-bold text-xs uppercase tracking-widest transition-all"
                  >
                    Ver Mural
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6 space-y-4">
                <div className="p-5 rounded-3xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center -space-x-2.5 min-h-[2.75rem]">
                    {teamStats.displayMembers.length === 0 ? (
                      <span className="text-xs font-bold text-slate-400">
                        Nenhum colega online
                      </span>
                    ) : (
                      teamStats.displayMembers.map((member) => (
                        <div
                          key={member.id}
                          title={`${member.full_name} • ${member.status || 'Online'}`}
                          className="relative w-11 h-11 rounded-2xl bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 border-2 border-white dark:border-slate-900 flex items-center justify-center text-xs font-black overflow-hidden shadow-sm"
                        >
                          {member.avatar_url ? (
                            <img
                              src={member.avatar_url}
                              alt={member.full_name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            (member.full_name || 'US').substring(0, 2).toUpperCase()
                          )}
                          <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900"></span>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="flex items-center gap-5">
                    <div>
                      <p className="text-2xl font-black text-slate-900 dark:text-white leading-none">
                        {teamStats.onlineCount}
                      </p>
                      <p className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400 mt-1">
                        Online agora
                      </p>
                    </div>
                    <div className="h-8 w-px bg-slate-200 dark:bg-slate-700"></div>
                    <div>
                      <p className="text-2xl font-black text-slate-900 dark:text-white leading-none">
                        {teamStats.attendingCount}
                      </p>
                      <p className="text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400 mt-1">
                        Em atend.
                      </p>
                    </div>
                    <div className="h-8 w-px bg-slate-200 dark:bg-slate-700"></div>
                    <div>
                      <p className="text-2xl font-black text-slate-900 dark:text-white leading-none">
                        {teamStats.availableCount}
                      </p>
                      <p className="text-[10px] font-bold uppercase text-slate-400 mt-1">
                        Disp./Posto
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onOpenAnnouncements}
                  className="w-full text-left p-5 rounded-3xl bg-amber-50/70 dark:bg-amber-900/15 border border-amber-200/70 dark:border-amber-800/40 hover:border-amber-400 transition-colors"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-black uppercase tracking-widest text-amber-700 dark:text-amber-400 flex items-center gap-2">
                      <i className="fas fa-bullhorn"></i> Último Comunicado do Mural
                    </span>
                    {latestAnnouncement?.data && (
                      <span className="text-[10px] font-bold text-slate-400">
                        {latestAnnouncement.data}
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                    {latestAnnouncement
                      ? latestAnnouncement.titulo
                      : 'Nenhum aviso ativo no mural no momento'}
                  </p>
                  {latestAnnouncement?.mensagem && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 whitespace-pre-line leading-relaxed mt-1">
                      {latestAnnouncement.mensagem}
                    </p>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* PÁGINA 5: ATALHO INTELIGENTE POR HORÁRIO */}
          {activeSlide === 4 && (
            <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center animate-fadeIn">
              <div className="lg:col-span-6 space-y-5">
                <div>
                  <span className="text-[11px] font-black uppercase tracking-[0.2em] text-amber-600 dark:text-amber-400">
                    {smartShortcut.phase} • {smartShortcut.badge}
                  </span>
                  <h2 className="text-3xl lg:text-4xl font-display font-extrabold text-slate-900 dark:text-white mt-2 leading-tight">
                    {smartShortcut.title}
                  </h2>
                  <p className="text-slate-500 dark:text-slate-400 text-sm lg:text-base mt-3 leading-relaxed">
                    {smartShortcut.subtitle}
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate(smartShortcut.primaryTarget)}
                    className="px-7 py-3.5 bg-brand-600 hover:bg-brand-700 text-white rounded-2xl font-bold text-xs uppercase tracking-widest transition-all shadow-lg shadow-brand-500/25 flex items-center gap-2"
                  >
                    <span>{smartShortcut.primaryLabel}</span>
                    <i className="fas fa-arrow-right"></i>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate(smartShortcut.secondaryTarget)}
                    className="px-6 py-3.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-2xl font-bold text-xs uppercase tracking-widest transition-all"
                  >
                    {smartShortcut.secondaryLabel}
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={onOpenPendency}
                  className="text-left p-5 rounded-3xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/80 hover:border-brand-400 transition-all group"
                >
                  <div className="w-10 h-10 rounded-2xl bg-brand-600/10 text-brand-600 dark:text-brand-400 flex items-center justify-center text-base mb-3 group-hover:scale-110 transition-transform">
                    <i className="fas fa-tasks"></i>
                  </div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    Suas Pendências
                  </p>
                  <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                    {pendingTasksCount} aberta(s)
                  </p>
                  <p className="text-[11px] font-bold text-brand-600 dark:text-brand-400 mt-1">
                    Clique para enviar nova pendência
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('roster')}
                  className="text-left p-5 rounded-3xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/80 hover:border-purple-400 transition-all group"
                >
                  <div className={`w-10 h-10 rounded-2xl bg-gradient-to-br ${smartShortcut.accent} text-white flex items-center justify-center text-base mb-3 shadow-md group-hover:scale-110 transition-transform`}>
                    <i className={`fas ${smartShortcut.icon}`}></i>
                  </div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    Próximo Plantão
                  </p>
                  <p className="text-xl font-black text-slate-900 dark:text-white mt-1 truncate">
                    {nextShift?.date ? `${nextShift.date}` : 'Consultar Escala'}
                  </p>
                  <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mt-1">
                    {nextShift?.period ? `Período: ${nextShift.period}` : 'Ver escala completa'}
                  </p>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Indicadores minimalistas de página */}
        <div className="relative z-20 flex items-center justify-center gap-1.5 mt-6">
          {SLIDE_META.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => setActiveSlide(idx)}
              aria-label={slide.label}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                activeSlide === idx
                  ? 'w-6 bg-brand-600 dark:bg-brand-400'
                  : 'w-1.5 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default HomeLiveCardCarousel;
