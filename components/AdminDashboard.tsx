
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  fetchAnnouncements, 
  fetchProfiles,
  fetchGlobalRoster,
  saveGlobalRoster,
  createAnnouncement, 
  deleteAnnouncement,
  toggleAnnouncementStatus, 
  updateUserRole, 
  approveUser,
  rejectUser,
  deleteUser,
  fetchStaffCatalog,
  addStaffToCatalog,
  removeStaffFromCatalog,
  fetchRealAnalytics,
  fetchConducts,
  addConduct,
  deleteConduct,
  fetchGoals,
  addGoal,
  deleteGoal,
  fetchDocuments,
  uploadDocument,
  deleteDocument,
  fetchAuditedAdmissions,
  sendUserTask,
  fetchPasswordResetRequests,
  approvePasswordReset,
  rejectPasswordReset,
  fetchScaleLogsForAdmin,
  markTaskAsRead
} from '../services/api';
import { parseSchedulePDF } from '../services/scheduleParser';
import { toast } from 'sonner';
import { Announcement, DutyShift, DocumentItem, UserProfile, PasswordResetRequest } from '../types';
import { METAS_MOTORAS, METAS_RESPIRATORIAS, CONDUTAS_MOTORAS, CONDUTAS_RESPIRATORIAS } from '../constants';
import ClinicalDashboard from './ClinicalDashboard';
import UserManagementView from './UserManagementView';

const cleanStaffName = (name: string): string => {
  if (!name) return '';
  return name.replace(/\s*\[.*?\]/g, '').trim();
};

interface Props {
  onBack: () => void;
  onLogout: () => void;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
  currentUser: UserProfile | null;
}

const AdminDashboard: React.FC<Props> = ({ onBack, onLogout, currentUser }) => {
  const isRotina = currentUser?.role === 'rotina';
  const rotinaPosto = isRotina ? String(currentUser?.assigned_posto || '1') : null;

  const [currentTab, setCurrentTab] = useState<'indicators' | 'auditoria' | 'mural' | 'roster' | 'usuarios' | 'biblioteca' | 'ajustes'>(
    isRotina ? 'auditoria' : 'indicators'
  );
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [indicatorType, setIndicatorType] = useState<'posto' | 'global'>('posto');
  const [loading, setLoading] = useState(true);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [realAnalytics, setRealAnalytics] = useState<any>(null);
  const [staffCatalog, setStaffCatalog] = useState<any[]>([]);
  const [dbStaffCatalog, setDbStaffCatalog] = useState<any[]>([]);
  const [conductsList, setConductsList] = useState<any[]>([]);
  const [goalsList, setGoalsList] = useState<any[]>([]);
  const [auditedAdmissions, setAuditedAdmissions] = useState<any[]>([]);
  const [passwordRequests, setPasswordRequests] = useState<PasswordResetRequest[]>([]);
  
  // Estados de Filtro da Autoria de Dados
  const [auditSearch, setAuditSearch] = useState('');
  const [auditFilterProf, setAuditFilterProf] = useState('todos');
  const [auditFilterPosto, setAuditFilterPosto] = useState(rotinaPosto || 'todos');
  const [auditFilterLeito, setAuditFilterLeito] = useState('todos');
  const [auditFilterDesfecho, setAuditFilterDesfecho] = useState('todos');

  const [muralTitle, setMuralTitle] = useState('');
  const [muralMsg, setMuralMsg] = useState('');
  const [muralPrio, setMuralPrio] = useState('media');
  const [isPublishingMural, setIsPublishingMural] = useState(false);

  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadCategory, setUploadCategory] = useState<'protocolo' | 'estudo'>('protocolo');
  const [uploadFolder, setUploadFolder] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [roster, setRoster] = useState<DutyShift[]>([]);
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [rosterViewMode, setRosterViewMode] = useState<'lista' | 'calendario' | 'semana'>('lista');
  const [weekOffset, setWeekOffset] = useState(0); 
  const [isSavingRoster, setIsSavingRoster] = useState(false);
  const [isUploadingRoster, setIsUploadingRoster] = useState(false);
  const rosterFileInputRef = useRef<HTMLInputElement>(null);
  const [activeSlot, setActiveSlot] = useState<{date: string, period: 'Manhã'|'Tarde'|'Noite'} | null>(null);
  const [modalSearch, setModalSearch] = useState('');
  const [scaleLogs, setScaleLogs] = useState<any[]>([]);
  const [loadingScaleLogs, setLoadingScaleLogs] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const [dashMonth, setDashMonth] = useState(new Date().getMonth());
  const [dashYear, setDashYear] = useState(new Date().getFullYear());
  const [dashPosto, setDashPosto] = useState('1');

  const [newCondName, setNewCondName] = useState('');
  const [newCondType, setNewCondType] = useState<'motora' | 'respiratoria'>('motora');
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalType, setNewGoalType] = useState<'motora' | 'respiratoria'>('motora');
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffType, setNewStaffType] = useState<'medico' | 'enfermeiro'>('medico');

  const [isQuickMessageOpen, setIsQuickMessageOpen] = useState(false);
  const [quickRecipientId, setQuickRecipientId] = useState('');
  const [quickMessageText, setQuickMessageText] = useState('');
  const [isSendingMsg, setIsSendingMsg] = useState(false);

  const monthYearRoster = useMemo(() => `${(currentMonth + 1).toString().padStart(2, '0')}/${currentYear}`, [currentMonth, currentYear]);

  useEffect(() => {
    if (isRotina) {
      if (currentTab !== 'auditoria') setCurrentTab('auditoria');
      if (rotinaPosto && auditFilterPosto !== rotinaPosto) {
        setAuditFilterPosto(rotinaPosto);
        setAuditFilterLeito('todos');
      }
    }
  }, [isRotina, rotinaPosto, currentTab, auditFilterPosto]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (isRotina) {
        const [profilesRes, auditedRes] = await Promise.all([
          fetchProfiles(),
          fetchAuditedAdmissions()
        ]);
        setProfiles(profilesRes || []);
        setAuditedAdmissions(auditedRes || []);
        return;
      }

      const activePosto = indicatorType === 'global' ? 'todos' : dashPosto;
      const [
        analyticsRes,
        announcementsRes,
        profilesRes,
        rosterRes,
        staffRes,
        conductsRes,
        documentsRes,
        auditedRes,
        goalsRes,
        passwordRes
      ] = await Promise.all([
        fetchRealAnalytics(dashMonth, dashYear, activePosto),
        fetchAnnouncements(),
        fetchProfiles(),
        fetchGlobalRoster(monthYearRoster),
        fetchStaffCatalog(),
        fetchConducts(),
        fetchDocuments(),
        fetchAuditedAdmissions(),
        fetchGoals(),
        fetchPasswordResetRequests()
      ]);
      
      let scaleLogsRes: any[] = [];
      if (currentUser) {
        scaleLogsRes = await fetchScaleLogsForAdmin(currentUser.id);
      }
      
      setRealAnalytics(analyticsRes);
      setAnnouncements(announcementsRes || []);
      setProfiles(profilesRes || []);
      setRoster(rosterRes || []);
      
      const approvedProfiles = (profilesRes || []).filter(p => p.is_approved) || [];
      const mappedStaff = approvedProfiles
        .map(p => ({
          id: p.id,
          name: p.full_name,
          type: p.role === 'admin'
            ? (p.is_rotina ? `Admin • Rotina (Posto ${p.assigned_posto || '1'})` : 'Administrador')
            : p.role === 'rotina'
              ? `Rotina (Posto ${p.assigned_posto || '1'})`
              : (p.specialty || 'Fisioterapeuta')
        }))
        .sort((a, b) => a.name.localeCompare(b.name));
      setStaffCatalog(mappedStaff);
      setDbStaffCatalog(staffRes || []);

      setConductsList(conductsRes || []);
      setDocuments(documentsRes || []);
      setAuditedAdmissions(auditedRes || []);
      setGoalsList(goalsRes || []);
      setPasswordRequests(passwordRes || []);
      setScaleLogs(scaleLogsRes || []);
      
    } catch (err) {
      console.error("Erro ao carregar dados admin:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [monthYearRoster, dashMonth, dashYear, dashPosto, currentTab, indicatorType, isRotina]);

  const markLogAsRead = async (logId: string) => {
    try {
      await markTaskAsRead(logId);
      setScaleLogs(prev => prev.map(log => log.id === logId ? { ...log, is_read: true } : log));
      toast.success("Notificação marcada como lida!");
    } catch (err) {
      console.error("Erro ao ler notificação:", err);
      toast.error("Erro ao atualizar notificação");
    }
  };

  // Lógica de Auditoria Estendida (isolada por Posto para perfil Rotina)
  const scopedAuditedAdmissions = useMemo(() => {
    if (!isRotina || !rotinaPosto) return auditedAdmissions;
    return auditedAdmissions.filter((adm: any) => String(adm.posto || '') === rotinaPosto);
  }, [auditedAdmissions, isRotina, rotinaPosto]);

  const filteredAuditedAdmissions = useMemo(() => {
    return scopedAuditedAdmissions.filter((adm: any) => {
      const matchesSearch = (adm.patient_name || '').toLowerCase().includes(auditSearch.toLowerCase());
      const matchesProf =
        auditFilterProf === 'todos' ||
        adm.creator_name === auditFilterProf ||
        adm.outcome_author === auditFilterProf;
      const matchesPosto = isRotina && rotinaPosto
        ? String(adm.posto || '') === rotinaPosto
        : (auditFilterPosto === 'todos' || adm.posto === auditFilterPosto);
      const matchesLeito = auditFilterLeito === 'todos' || adm.leito === auditFilterLeito;
      const matchesDesfecho = auditFilterDesfecho === 'todos' || adm.status === auditFilterDesfecho;

      return matchesSearch && matchesProf && matchesPosto && matchesLeito && matchesDesfecho;
    });
  }, [scopedAuditedAdmissions, auditSearch, auditFilterProf, auditFilterPosto, auditFilterLeito, auditFilterDesfecho, isRotina, rotinaPosto]);

  const uniqueCreators = useMemo(() => {
    const names = new Set<string>();
    scopedAuditedAdmissions.forEach((a: any) => {
      if (a.creator_name) names.add(a.creator_name);
      if (a.outcome_author) names.add(a.outcome_author);
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [scopedAuditedAdmissions]);

  const bedConflicts = useMemo(() => {
    const active = scopedAuditedAdmissions.filter(a => a.status === 'Em Unidade');
    const bedMap: Record<string, any[]> = {};
    active.forEach(a => {
      const key = `${a.posto}-${a.leito}`;
      if (!bedMap[key]) bedMap[key] = [];
      bedMap[key].push(a);
    });

    const conflicts = Object.entries(bedMap).filter(([_, patients]) => patients.length > 1);
    
    const grouped: Record<string, { leito: string, patients: string }[]> = {};
    conflicts.forEach(([key, patients]) => {
      const [posto, leito] = key.split('-');
      if (!grouped[posto]) grouped[posto] = [];
      grouped[posto].push({
        leito,
        patients: patients.map(p => p.patient_name).join(' e ')
      });
    });
    
    return grouped;
  }, [scopedAuditedAdmissions]);

  const handleOpenQuickMessage = (physioId?: string) => {
    if (physioId) setQuickRecipientId(physioId);
    setIsQuickMessageOpen(true);
  };

  const handleSendQuickMessage = async () => {
    if (!currentUser || !quickRecipientId || !quickMessageText) {
      alert("Selecione um destinatário e digite uma mensagem.");
      return;
    }
    setIsSendingMsg(true);
    try {
      await sendUserTask(currentUser.id, currentUser.full_name, quickRecipientId, quickMessageText, undefined, currentUser.role);
      alert("Mensagem enviada com sucesso!");
      setIsQuickMessageOpen(false);
      setQuickMessageText('');
      setQuickRecipientId('');
    } catch (err) {
      alert("Erro ao enviar mensagem.");
    } finally {
      setIsSendingMsg(false);
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!muralTitle.trim() || !muralMsg.trim() || isPublishingMural) return;
    setIsPublishingMural(true);
    try {
      const inserted = await createAnnouncement(muralTitle.trim(), muralMsg.trim(), muralPrio);
      const created = inserted?.[0];
      if (created) {
        const newAnnouncement: Announcement = {
          id: created.id,
          titulo: created.title || created.titulo || muralTitle.trim(),
          mensagem: created.message || created.mensagem || muralMsg.trim(),
          prioridade: created.priority || created.prioridade || muralPrio,
          ativo: created.active ?? created.ativo ?? true,
          data: created.created_at
            ? new Date(created.created_at).toLocaleDateString('pt-BR')
            : new Date().toLocaleDateString('pt-BR'),
        };
        setAnnouncements(prev => [newAnnouncement, ...prev]);
      } else {
        const refreshed = await fetchAnnouncements();
        setAnnouncements(refreshed || []);
      }
      setMuralTitle('');
      setMuralMsg('');
      toast.success("Aviso publicado no mural!");
    } catch (err) {
      toast.error("Erro ao criar aviso");
    } finally {
      setIsPublishingMural(false);
    }
  };

  const handleSaveRoster = async () => {
    setIsSavingRoster(true);
    try {
      await saveGlobalRoster(monthYearRoster, roster);
      toast.success("Escala do mês salva com sucesso!");
    } catch (err) { 
      toast.error("Erro ao salvar escala"); 
    } finally { 
      setIsSavingRoster(false); 
    }
  };

  const handleClearRoster = () => {
    setRoster([]);
    setShowClearConfirm(false);
    toast.success("Todos os profissionais foram removidos desta escala localmente! Clique em 'Salvar' para gravar no banco.", { duration: 5000 });
  };

  const handleUploadRoster = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingRoster(true);
    const toastId = toast.loading("Processando PDF da escala...");
    
    try {
      const validNames = (profiles || []).map(p => p.full_name);
      const parsedShifts = await parseSchedulePDF(file, currentMonth, currentYear, validNames);
      if (parsedShifts.length > 0) {
        // Correlacionar nomes do PDF com perfis de usuários existentes
        const normalizedProfiles = profiles.map(p => ({
          original: p.full_name,
          normalized: p.full_name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim()
        }));

        const matchedShifts = parsedShifts.map(shift => ({
          ...shift,
          staff: shift.staff.map(name => {
            if (name.toLowerCase().includes("extra") || name.includes("[EXTRA]")) {
              return name;
            }
            const normName = name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
            // Tenta encontrar um match exato ou parcial
            const match = normalizedProfiles.find(p => 
              p.normalized === normName || 
              (p.normalized.length > 5 && normName.length > 5 && (p.normalized.includes(normName) || normName.includes(p.normalized)))
            );
            return match ? match.original : name;
          })
        }));

        setRoster(matchedShifts);
        toast.success(`Escala importada com sucesso! (${matchedShifts.length} plantões identificados)`, { id: toastId });
      } else {
        toast.error("Não foi possível identificar plantões no PDF.", { id: toastId });
      }
    } catch (error: any) {
      console.error("Erro ao processar PDF:", error);
      const msg = error?.message || "Erro ao processar PDF. Verifique o formato do arquivo.";
      toast.error(msg, { id: toastId, duration: 6000 });
    } finally {
      setIsUploadingRoster(false);
      if (rosterFileInputRef.current) rosterFileInputRef.current.value = '';
    }
  };

  const updateSlot = (name: string) => {
    if (!activeSlot) return;
    const existingIndex = roster.findIndex(s => s.date === activeSlot.date && s.period === activeSlot.period);
    let newRoster = [...roster];
    
    if (existingIndex !== -1) {
      const existing = newRoster[existingIndex];
      const existingMatchIndex = existing.staff.findIndex(n => cleanStaffName(n).toLowerCase() === name.toLowerCase());
      const isRemoving = existingMatchIndex !== -1;
      const newStaff = isRemoving 
        ? existing.staff.filter((_, idx) => idx !== existingMatchIndex) 
        : [...existing.staff, name];
      
      newRoster[existingIndex] = { ...existing, staff: newStaff };
    } else {
      newRoster.push({ 
        id: `temp-${Date.now()}`, 
        date: activeSlot.date, 
        period: activeSlot.period, 
        staff: [name] 
      });
    }
    setRoster(newRoster);
  };

  const toggleRosterShift = (name: string, period: 'Manhã' | 'Tarde' | 'Noite') => {
    if (!activeSlot) return;
    const existingIndex = roster.findIndex(item => item.date === activeSlot.date && item.period === period);
    let newRoster = [...roster];
    
    if (existingIndex !== -1) {
      const existing = newRoster[existingIndex];
      const isPresent = existing.staff.includes(name);
      const newStaff = isPresent
        ? existing.staff.filter(n => n !== name)
        : [...existing.staff, name];
      newRoster[existingIndex] = { ...existing, staff: newStaff };
    } else {
      newRoster.push({
        id: `temp-${Date.now()}-${period}`,
        date: activeSlot.date,
        period: period,
        staff: [name]
      });
    }
    setRoster(newRoster);
  };

  const applyMultiShifts = (name: string, periods: ('Manhã' | 'Tarde' | 'Noite')[]) => {
    if (!activeSlot) return;
    let newRoster = [...roster];
    
    // Se o usuário está presente em todos os períodos solicitados, removemos de todos.
    // Caso contrário, adicionamos em todos.
    const allPresent = periods.every(period => {
      return roster.find(item => item.date === activeSlot.date && item.period === period)?.staff.includes(name);
    });
    
    periods.forEach(period => {
      const existingIndex = newRoster.findIndex(item => item.date === activeSlot.date && item.period === period);
      if (existingIndex !== -1) {
        const existing = newRoster[existingIndex];
        const isPresent = existing.staff.includes(name);
        if (allPresent) {
          newRoster[existingIndex] = { ...existing, staff: existing.staff.filter(n => n !== name) };
        } else if (!isPresent) {
          newRoster[existingIndex] = { ...existing, staff: [...existing.staff, name] };
        }
      } else {
        if (!allPresent) {
          newRoster.push({
            id: `temp-${Date.now()}-${period}`,
            date: activeSlot.date,
            period: period,
            staff: [name]
          });
        }
      }
    });
    
    setRoster(newRoster);
  };

  const removeStaffFromSlot = (e: React.MouseEvent, date: string, period: 'Manhã' | 'Tarde' | 'Noite', name: string) => {
    e.stopPropagation();
    setRoster(prev => prev.map(s => {
      if (s.date === date && s.period === period) {
        return { ...s, staff: s.staff.filter(n => n !== name) };
      }
      return s;
    }));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || file.type !== 'application/pdf') return;
    setIsUploading(true);
    try {
        await uploadDocument(file, uploadCategory, uploadFolder);
        setUploadFolder('');
        if (fileInputRef.current) fileInputRef.current.value = '';
        loadData();
    } catch (err: any) { alert("Erro no upload: " + err.message); }
    finally { setIsUploading(false); }
  };

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
  
  const getDayOfWeek = (day: number) => {
    const d = new Date(currentYear, currentMonth, day);
    return new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(d).replace('.', '');
  };

  const isWeekend = (day: number) => {
    const d = new Date(currentYear, currentMonth, day).getDay();
    return d === 0 || d === 6;
  };

  const monthName = (m: number) => new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(new Date(2024, m));

  const weekDays = useMemo(() => {
    const days = [];
    const today = new Date();
    const startOfWeek = new Date(today.setDate(today.getDate() - today.getDay() + (weekOffset * 7)));
    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      days.push({
        day: d.getDate(),
        month: d.getMonth(),
        year: d.getFullYear(),
        dateStr: `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}`,
        weekday: new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(d).replace('.', '')
      });
    }
    return days;
  }, [weekOffset]);

  if (loading && profiles.length === 0) return <div className="h-screen flex items-center justify-center dark:bg-slate-950 text-indigo-500"><i className="fas fa-circle-notch fa-spin text-4xl"></i></div>;

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 overflow-hidden font-sans">
      <aside className={`${isSidebarCollapsed ? 'w-20' : 'w-72'} bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col p-6 shrink-0 shadow-sm no-print transition-all duration-300 relative`}>
         <div className={`flex items-center ${isSidebarCollapsed ? 'justify-center' : 'gap-3'} mb-10 px-2`}>
            <div className={`w-10 h-10 rounded-xl ${isRotina ? 'bg-teal-600' : 'bg-indigo-600'} flex items-center justify-center text-white shadow-lg shrink-0`}><i className="fas fa-user-shield"></i></div>
            {!isSidebarCollapsed && (
              <div className="overflow-hidden whitespace-nowrap">
                <h1 className="font-bold text-slate-800 dark:text-white leading-tight text-lg">
                  {isRotina ? `Rotina • Posto ${rotinaPosto}` : currentUser?.is_rotina ? `Admin • Rotina P${currentUser?.assigned_posto || '1'}` : 'Admin'}
                </h1>
                <p className={`text-[10px] ${isRotina ? 'text-teal-600 dark:text-teal-400' : 'text-indigo-600 dark:text-indigo-400'} font-bold uppercase tracking-widest`}>
                  {isRotina ? 'Auditoria do Posto' : 'Painel de Gestão'}
                </p>
              </div>
            )}
         </div>
         <button 
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="absolute -right-3 top-12 w-6 h-6 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full flex items-center justify-center text-[10px] text-slate-400 hover:text-indigo-600 shadow-sm z-50 transition-transform"
            style={{ transform: `rotate(${isSidebarCollapsed ? '180deg' : '0deg'})` }}
          >
            <i className="fas fa-chevron-left"></i>
          </button>
         <nav className="flex-1 space-y-2">
            {(isRotina
              ? [{ id: 'auditoria', label: 'Autoria de Dados', icon: 'fas fa-user-check' }]
              : [
                  { id: 'indicators', label: 'Indicadores', icon: 'fas fa-chart-line' },
                  { id: 'auditoria', label: 'Autoria de Dados', icon: 'fas fa-user-check' },
                  { id: 'roster', label: 'Escala Mensal', icon: 'fas fa-calendar-alt' },
                  { id: 'usuarios', label: 'Controle de Equipe', icon: 'fas fa-users-cog' },
                  { id: 'biblioteca', label: 'Biblioteca', icon: 'fas fa-book-medical' },
                  { id: 'mural', label: 'Mural', icon: 'fas fa-bullhorn' },
                  { id: 'ajustes', label: 'Configurações', icon: 'fas fa-cog' }
                ]
            ).map(item => (
              <button 
                key={item.id} 
                onClick={() => setCurrentTab(item.id as any)} 
                title={isSidebarCollapsed ? item.label : ''}
                className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center' : 'gap-3 px-4'} py-3 rounded-xl font-bold text-sm transition-all ${currentTab === item.id ? (isRotina ? 'bg-teal-600 text-white shadow-md' : 'bg-indigo-600 text-white shadow-md') : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
              >
                <i className={`${item.icon} w-5`}></i> {!isSidebarCollapsed && item.label}
              </button>
            ))}
         </nav>
         <div className="mt-auto pt-6 border-t border-slate-100 dark:border-slate-800">
            <button onClick={onBack} className="w-full py-3 mb-2 rounded-xl border border-slate-200 dark:border-slate-800 font-bold text-xs uppercase tracking-widest text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all flex items-center justify-center gap-2 font-sans" title={isSidebarCollapsed ? 'Portal Público' : ''}>
              <i className="fas fa-desktop text-indigo-500"></i> {!isSidebarCollapsed && 'Portal Público'}
            </button>
            <button onClick={onLogout} className="w-full py-3 rounded-xl bg-rose-600 text-white font-bold text-xs uppercase hover:bg-rose-700 transition-all font-sans tracking-widest" title={isSidebarCollapsed ? 'Sair' : ''}>
              {!isSidebarCollapsed ? 'Sair' : <i className="fas fa-sign-out-alt"></i>}
            </button>
         </div>
      </aside>

      <main className="flex-1 p-8 overflow-y-auto bg-slate-50 dark:bg-slate-950">
        {!isRotina && (
          <div className="mb-8 flex items-center justify-between no-print">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => { setCurrentTab('indicators'); setIndicatorType('posto'); }}
                className="px-6 py-2.5 bg-brand-600 text-white rounded-xl font-bold text-[10px] uppercase tracking-widest shadow-lg shadow-brand-500/20 hover:bg-brand-700 transition-all flex items-center gap-2"
              >
                <i className="fas fa-hospital"></i> Indicadores Locais
              </button>
            </div>
          </div>
        )}

        {!isRotina && currentTab === 'indicators' && (
          <div className="animate-fadeIn">
            <header className="mb-10 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
              <div>
                <h2 className="text-3xl font-display font-bold text-slate-800 dark:text-white">Indicadores {indicatorType === 'global' ? 'Globais' : 'por Posto'}</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest mt-1">
                  {indicatorType === 'global' ? 'Performance Clínica Consolidada (Todos os Postos)' : 'Performance Clínica Individualizada'}
                </p>
              </div>
              
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex bg-white dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <button 
                    onClick={() => setIndicatorType('global')}
                    className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${indicatorType === 'global' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                  >
                    Global
                  </button>
                  {['1', '2', '3', '4', '5', '6'].map((p) => (
                    <button 
                      key={p}
                      onClick={() => { setIndicatorType('posto'); setDashPosto(p); }}
                      className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${indicatorType === 'posto' && dashPosto === p ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                    >
                      Posto {p}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-4 bg-white dark:bg-slate-900 p-3 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => {
                        setDashMonth(prev => {
                          if (prev === 0) {
                            setDashYear(y => y - 1);
                            return 11;
                          }
                          return prev - 1;
                        });
                      }} 
                      className="w-8 h-8 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-400 transition-colors"
                    >
                      <i className="fas fa-chevron-left"></i>
                    </button>
                    <span className="text-[10px] font-black uppercase tracking-widest min-w-[100px] text-center text-slate-800 dark:text-slate-200">{monthName(dashMonth)}</span>
                    <button 
                      onClick={() => {
                        setDashMonth(prev => {
                          if (prev === 11) {
                            setDashYear(y => y + 1);
                            return 0;
                          }
                          return prev + 1;
                        });
                      }} 
                      className="w-8 h-8 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-400 transition-colors"
                    >
                      <i className="fas fa-chevron-right"></i>
                    </button>
                  </div>
                  <div className="h-6 w-px bg-slate-100 dark:bg-slate-700"></div>
                  <select 
                    value={dashYear} 
                    onChange={e => setDashYear(parseInt(e.target.value))}
                    className="bg-transparent text-[10px] font-black outline-none border-none text-slate-500"
                  >
                    {[2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030].map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>
              </div>
            </header>
            <ClinicalDashboard 
              data={realAnalytics} 
              periodLabel={`${monthName(dashMonth)} ${dashYear}`} 
              indicatorType={indicatorType}
              dashPosto={dashPosto}
              dashMonth={dashMonth}
              dashYear={dashYear}
            />
          </div>
        )}

        {currentTab === 'auditoria' && (
            <div className="animate-fadeIn space-y-8 pb-20">
                <header className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
                    <div>
                        <div className="flex items-center gap-3 flex-wrap">
                          <h2 className="text-3xl font-display font-bold text-slate-800 dark:text-white">Autoria de Dados</h2>
                          {isRotina && rotinaPosto && (
                            <span className="px-3 py-1 rounded-xl bg-teal-100 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300 text-xs font-black uppercase tracking-widest border border-teal-200 dark:border-teal-800">
                              Exclusivo Posto {rotinaPosto}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest mt-1">
                          {isRotina && rotinaPosto
                            ? `Fisioterapeuta responsável pela admissão e pelo desfecho • Posto ${rotinaPosto}`
                            : 'Fisioterapeuta responsável pela admissão e pelo desfecho'}
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <button 
                            onClick={() => loadData()}
                            className="px-6 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-2xl font-bold text-xs uppercase tracking-widest hover:bg-slate-50 transition-all flex items-center gap-2 shadow-sm"
                        >
                            <i className={`fas fa-sync-alt ${loading ? 'fa-spin' : ''}`}></i> Atualizar Lista
                        </button>
                        {!isRotina && (
                          <>
                            <div className="h-10 w-px bg-slate-200 dark:bg-slate-800 hidden md:block mx-1"></div>
                            <button 
                                onClick={() => handleOpenQuickMessage()}
                                className="px-6 py-3 bg-indigo-600 text-white rounded-2xl font-bold text-xs uppercase tracking-widest shadow-xl shadow-indigo-500/20 hover:bg-indigo-700 transition-all flex items-center gap-2"
                            >
                                <i className="fas fa-paper-plane"></i> Enviar Mensagem
                            </button>
                          </>
                        )}
                    </div>
                </header>

                {Object.keys(bedConflicts).length > 0 && (
                    <div className="bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 p-6 rounded-[2rem] animate-pulse">
                        <div className="flex items-center gap-4 text-rose-600 dark:text-rose-400">
                            <i className="fas fa-exclamation-triangle text-2xl"></i>
                            <div>
                                <h4 className="font-bold text-lg">Alerta de Conflito de Leitos</h4>
                                <p className="text-sm font-medium mb-4">Detectamos mais de um paciente ativo no mesmo leito:</p>
                                <div className="space-y-4">
                                    {Object.entries(bedConflicts).map(([posto, conflicts]) => (
                                        <div key={posto} className="bg-white/50 dark:bg-slate-900/50 p-4 rounded-2xl border border-rose-100 dark:border-rose-900/30">
                                            <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-rose-700 dark:text-rose-400 mb-2 flex items-center gap-2">
                                                <i className="fas fa-hospital"></i> Posto {posto}
                                            </h5>
                                            <ul className="space-y-1.5">
                                                {conflicts.map((conf, idx) => (
                                                    <li key={idx} className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-start gap-2">
                                                        <span className="shrink-0 w-16 text-rose-600 dark:text-rose-400">Leito {conf.leito}:</span>
                                                        <span>{conf.patients}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Filtros */}
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
                    <div className="relative lg:col-span-2">
                        <div className="relative flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden focus-within:ring-2 focus-within:ring-indigo-500/50 transition-all">
                            <div className="pl-5 text-slate-400">
                                <i className="fas fa-search"></i>
                            </div>
                            <input 
                                type="text"
                                placeholder="Paciente..."
                                value={auditSearch}
                                onChange={(e) => setAuditSearch(e.target.value)}
                                className="w-full bg-transparent border-none py-4 px-4 text-sm font-bold text-slate-800 dark:text-white outline-none placeholder:text-slate-400"
                            />
                        </div>
                    </div>

                    <select 
                        value={auditFilterDesfecho} 
                        onChange={e => setAuditFilterDesfecho(e.target.value)}
                        className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm font-bold outline-none shadow-sm"
                    >
                        <option value="todos">Desfecho: Todos</option>
                        <option value="Em Unidade">Em Unidade</option>
                        <option value="Alta">Alta</option>
                        <option value="Óbito">Óbito</option>
                        <option value="Evasão">Evasão</option>
                        <option value="Transferência">Transferência</option>
                    </select>

                    <select 
                        value={isRotina && rotinaPosto ? rotinaPosto : auditFilterPosto} 
                        disabled={isRotina}
                        onChange={e => { setAuditFilterPosto(e.target.value); setAuditFilterLeito('todos'); }}
                        className={`bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm font-bold outline-none shadow-sm ${isRotina ? 'opacity-80 cursor-not-allowed text-teal-700 dark:text-teal-300' : ''}`}
                    >
                        {isRotina && rotinaPosto ? (
                          <option value={rotinaPosto}>Posto {rotinaPosto} (Exclusivo)</option>
                        ) : (
                          <>
                            <option value="todos">Posto: Todos</option>
                            {[1, 2, 3, 4, 5, 6].map(p => <option key={p} value={p.toString()}>Posto {p}</option>)}
                          </>
                        )}
                    </select>

                    <select 
                        value={auditFilterLeito} 
                        onChange={e => setAuditFilterLeito(e.target.value)}
                        className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm font-bold outline-none shadow-sm"
                    >
                        <option value="todos">Leito: Todos</option>
                        {auditFilterPosto === 'todos' ? (
                          Array.from({ length: 60 }, (_, i) => i + 1).map(l => (
                            <option key={l} value={l.toString()}>Leito {l}</option>
                          ))
                        ) : (
                          Array.from({ length: 10 }, (_, i) => (parseInt(auditFilterPosto) - 1) * 10 + 1 + i).map(l => (
                            <option key={l} value={l.toString()}>Leito {l}</option>
                          ))
                        )}
                    </select>

                    <select 
                        value={auditFilterProf} 
                        onChange={e => setAuditFilterProf(e.target.value)}
                        className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm font-bold outline-none shadow-sm"
                    >
                        <option value="todos">Fisioterapeuta: Todos</option>
                        {uniqueCreators.map((c: any) => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>
                
                <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="bg-slate-50 dark:bg-slate-950/50 text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest border-b dark:border-slate-800">
                                    <th className="px-6 py-5">Paciente / Unidade</th>
                                    <th className="px-6 py-5">Status</th>
                                    <th className="px-6 py-5">Admitido por</th>
                                    <th className="px-6 py-5">Desfecho por</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {filteredAuditedAdmissions.length > 0 ? filteredAuditedAdmissions.map((adm: any) => (
                                    <tr key={adm.id} className="group transition-colors hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                                        <td className="px-6 py-5">
                                            <div>
                                                <p className="font-bold text-sm text-indigo-600 dark:text-indigo-400 uppercase tracking-tight">{adm.patient_name}</p>
                                                <p className="text-[9px] text-slate-500 dark:text-slate-400 uppercase font-black">Posto {adm.posto} • Leito {adm.leito} • {new Date(adm.created_at).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</p>
                                            </div>
                                        </td>
                                        <td className="px-6 py-5">
                                            <div className="flex flex-col items-start gap-1">
                                                <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-tighter ${
                                                    adm.status === 'Em Unidade' ? 'bg-emerald-100 text-emerald-700' : 
                                                    adm.status === 'Óbito' ? 'bg-slate-200 text-slate-700' : 
                                                    adm.status === 'Alta' ? 'bg-blue-100 text-blue-700' : 
                                                    adm.status === 'Evasão' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'
                                                }`}>
                                                    {adm.status}
                                                </span>
                                                {adm.status !== 'Em Unidade' && adm.outcome_date && (
                                                    <span className="text-[10px] font-bold text-slate-400">
                                                        {new Date(adm.outcome_date).toLocaleDateString('pt-BR')}
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-5">
                                            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{adm.creator_name || 'Desconhecido'}</span>
                                        </td>
                                        <td className="px-6 py-5">
                                            {adm.status === 'Em Unidade' ? (
                                                <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">Em aberto</span>
                                            ) : (
                                                <span className={`text-xs font-bold ${adm.outcome_author ? 'text-slate-700 dark:text-slate-200' : 'text-slate-400 dark:text-slate-500'}`}>
                                                    {adm.outcome_author || 'Não registrado'}
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                )) : (
                                    <tr>
                                        <td colSpan={4} className="py-20 text-center text-slate-500 dark:text-slate-400 font-bold">
                                            <i className="fas fa-database text-3xl mb-3 block opacity-20"></i>
                                            Nenhum registro corresponde aos filtros aplicados.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        )}

        {!isRotina && currentTab === 'usuarios' && (
          <div className="animate-fadeIn">
            <UserManagementView 
              users={profiles} 
              currentUserId={currentUser?.id}
              passwordRequests={passwordRequests}
              onUpdateRole={async (id, role, assignedPosto, isRotinaFlag) => { 
                const previousProfiles = profiles;
                const effectiveIsRotina = isRotinaFlag !== undefined ? isRotinaFlag : role === 'rotina';
                const nextPosto = effectiveIsRotina ? String(assignedPosto || '1') : undefined;

                setProfiles(prev => prev.map(u => u.id === id ? {
                  ...u,
                  role,
                  is_rotina: effectiveIsRotina,
                  assigned_posto: nextPosto,
                  is_approved: true
                } : u));

                try {
                  await updateUserRole(id, role, assignedPosto, isRotinaFlag); 
                  toast.success(
                    role === 'admin' && isRotinaFlag
                      ? `Administrador também definido como Rotina • Posto ${assignedPosto || '1'}`
                      : role === 'rotina'
                        ? `Perfil atualizado para Rotina • Posto ${assignedPosto || '1'}`
                        : role === 'admin'
                          ? (isRotinaFlag === false ? 'Removido da Rotina (mantido como Administrador)' : 'Perfil atualizado para Administrador')
                          : 'Perfil atualizado para Usuário (removido da Rotina)'
                  );
                } catch (err: any) {
                  setProfiles(previousProfiles);
                  alert("Erro ao atualizar cargo: " + (err.message || "Erro desconhecido"));
                }
              }} 
              onApprove={async (id) => { 
                const previousProfiles = profiles;
                setProfiles(prev => prev.map(u => u.id === id ? { ...u, is_approved: true } : u));
                try {
                  await approveUser(id); 
                  toast.success("Usuário aprovado com sucesso!");
                } catch (err: any) {
                  setProfiles(previousProfiles);
                  alert("Erro ao aprovar usuário: " + (err.message || "Erro desconhecido"));
                }
              }} 
              onReject={async (id) => { 
                const previousProfiles = profiles;
                setProfiles(prev => prev.filter(u => u.id !== id));
                try {
                  await rejectUser(id); 
                  toast.success("Solicitação recusada.");
                } catch (err: any) {
                  setProfiles(previousProfiles);
                  alert("Erro ao recusar usuário: " + (err.message || "Erro desconhecido"));
                }
              }}
              onDeleteUser={async (id) => {
                if (!confirm("Tem certeza que deseja excluir este usuário permanentemente? Esta ação não pode ser desfeita.")) return;
                const previousProfiles = profiles;
                setProfiles(prev => prev.filter(u => u.id !== id));
                try {
                  await deleteUser(id);
                  toast.success("Usuário excluído com sucesso!");
                } catch (err: any) {
                  setProfiles(previousProfiles);
                  alert("Erro ao excluir usuário: " + (err.message || "Erro desconhecido"));
                }
              }}
              onApproveReset={async (requestId) => { 
                if (!currentUser) return;
                try {
                  await approvePasswordReset(requestId, currentUser.id); 
                  setPasswordRequests(prev => prev.filter(r => r.id !== requestId));
                  alert("Senha redefinida com sucesso!");
                } catch (err: any) {
                  console.error("Erro ao aprovar:", err);
                  alert("Erro ao aprovar redefinição: " + (err.message || "Erro desconhecido"));
                }
              }}
              onRejectReset={async (requestId) => { 
                try {
                  await rejectPasswordReset(requestId); 
                  alert("Solicitação recusada.");
                  loadData(); 
                } catch (err: any) {
                  alert("Erro ao recusar: " + (err.message || "Erro desconhecido"));
                }
              }}
            />
          </div>
        )}
        
        {!isRotina && currentTab === 'mural' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 animate-fadeIn">
            <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-200 dark:border-slate-700 shadow-sm h-fit">
              <h3 className="font-bold text-lg mb-6 text-indigo-600 dark:text-indigo-400 flex items-center gap-2"><i className="fas fa-plus-circle"></i> Novo Aviso</h3>
              <form onSubmit={handleCreateAnnouncement} className="space-y-4">
                <input value={muralTitle} onChange={e => setMuralTitle(e.target.value)} placeholder="Título" className="w-full bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl text-sm border-none outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-100 font-bold" />
                <textarea value={muralMsg} onChange={e => setMuralMsg(e.target.value)} placeholder="Mensagem..." rows={4} className="w-full bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl text-sm border-none outline-none focus:ring-2 focus:ring-indigo-500 resize-none text-slate-800 dark:text-slate-100 font-semibold" />
                <div className="flex gap-2">
                   {['baixa', 'media', 'alta'].map(p => (
                     <button key={p} type="button" onClick={() => setMuralPrio(p)} className={`flex-1 py-2 rounded-xl text-[10px] font-black uppercase border transition-all ${muralPrio === p ? 'bg-indigo-600 text-white border-indigo-600 shadow-md' : 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-transparent'}`}>{p}</button>
                   ))}
                </div>
                <button type="submit" disabled={isPublishingMural} className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold uppercase text-xs shadow-lg hover:bg-indigo-700 transition-all font-sans tracking-widest disabled:opacity-60 disabled:cursor-not-allowed">{isPublishingMural ? 'Publicando...' : 'Publicar'}</button>
              </form>
            </div>
            <div className="lg:col-span-2 space-y-4">
                {announcements.length === 0 ? (
                  <div className="bg-white dark:bg-slate-900 p-12 rounded-[2rem] border border-dashed border-slate-300 dark:border-slate-700 text-center">
                    <i className="fas fa-bullhorn text-4xl text-slate-200 dark:text-slate-800 mb-4"></i>
                    <p className="text-slate-400 font-medium">Nenhum aviso publicado ainda.</p>
                  </div>
                ) : (
                  announcements.map(a => (
                    <div key={a.id} className={`bg-white dark:bg-slate-900 p-6 rounded-[2rem] border shadow-sm flex justify-between items-start group transition-all ${a.ativo ? 'border-slate-100 dark:border-slate-800' : 'border-slate-200 dark:border-slate-800 opacity-60 bg-slate-50/50 dark:bg-slate-900/50'}`}>
                       <div className="flex gap-4">
                          <div className={`w-1.5 h-12 rounded-full ${a.prioridade?.toLowerCase() === 'alta' ? 'bg-rose-500' : a.prioridade?.toLowerCase() === 'media' ? 'bg-amber-500' : 'bg-blue-500'}`}></div>
                          <div>
                             <div className="flex items-center gap-2">
                                <h4 className="font-bold text-slate-800 dark:text-white">{a.titulo}</h4>
                                {!a.ativo && <span className="text-[8px] font-black uppercase px-1.5 py-0.5 bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 rounded">Inativo</span>}
                             </div>
                             <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 font-sans">{a.mensagem}</p>
                             <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mt-2 font-mono">{a.data}</p>
                          </div>
                       </div>
                       <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button 
                            onClick={async () => {
                              const prevAtivo = a.ativo;
                              setAnnouncements(prev => prev.map(item => item.id === a.id ? { ...item, ativo: !prevAtivo } : item));
                              try {
                                await toggleAnnouncementStatus(a.id, prevAtivo);
                              } catch {
                                setAnnouncements(prev => prev.map(item => item.id === a.id ? { ...item, ativo: prevAtivo } : item));
                                toast.error("Erro ao atualizar status do aviso");
                              }
                            }} 
                            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${a.ativo ? 'bg-slate-50 dark:bg-slate-800 text-slate-500 hover:text-indigo-500' : 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600'}`}
                            title={a.ativo ? 'Desativar' : 'Ativar'}
                          >
                            <i className={`fas ${a.ativo ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                          </button>
                          <button onClick={async () => { if(confirm("Excluir?")) { try { await deleteAnnouncement(a.id); setAnnouncements(prev => prev.filter(item => item.id !== a.id)); toast.success("Aviso excluído!"); } catch { toast.error("Erro ao excluir aviso"); } } }} className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-900/30 text-rose-500 flex items-center justify-center hover:bg-rose-100 transition-all"><i className="fas fa-trash"></i></button>
                       </div>
                    </div>
                  ))
                )}
            </div>
          </div>
        )}

        {!isRotina && currentTab === 'roster' && (
          <div className="space-y-6 animate-fadeIn pb-20">
            <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-200 dark:border-slate-700 shadow-sm">
               <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                    <i className="fas fa-calendar-alt text-xl"></i>
                  </div>
                  <div>
                    <h2 className="text-2xl font-display font-bold text-slate-800 dark:text-white">Gestão de Escala</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest mt-1 font-sans">Planejamento Visual de Plantões (Manhã, Tarde e Noite)</p>
                  </div>
               </div>

               <div className="flex flex-wrap items-center gap-4">
                  <div className="flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-inner">
                    {[
                      { id: 'lista', icon: 'fas fa-list', label: 'Lista' },
                      { id: 'calendario', icon: 'fas fa-th', label: 'Mês' },
                      { id: 'semana', icon: 'fas fa-calendar-week', label: 'Semana' }
                    ].map(mode => (
                      <button 
                        key={mode.id} 
                        onClick={() => setRosterViewMode(mode.id as any)}
                        className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 ${rosterViewMode === mode.id ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-800'}`}
                      >
                        <i className={mode.icon}></i> {mode.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-950 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-inner">
                    <button 
                      onClick={() => {
                        if(rosterViewMode === 'semana') {
                          setWeekOffset(prev => prev - 1);
                        } else {
                          setCurrentMonth(prev => {
                            if (prev === 0) {
                              setCurrentYear(y => y - 1);
                              return 11;
                            }
                            return prev - 1;
                          });
                        }
                      }} 
                      className="w-10 h-10 rounded-lg hover:bg-white dark:hover:bg-slate-800 transition-all flex items-center justify-center text-slate-500 dark:text-slate-400"
                    >
                      <i className="fas fa-chevron-left"></i>
                    </button>
                    <button 
                      onClick={() => {
                        if(rosterViewMode === 'semana') setWeekOffset(0);
                        else {
                          setCurrentMonth(new Date().getMonth());
                          setCurrentYear(new Date().getFullYear());
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 text-[10px] font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400 shadow-sm hover:bg-indigo-50 transition-all border border-slate-200 dark:border-slate-700"
                    >
                      Hoje
                    </button>
                    <h3 className="text-xs font-black uppercase tracking-widest min-w-[140px] text-center text-slate-800 dark:text-slate-200">
                      {rosterViewMode === 'semana' ? `Semana ${weekOffset === 0 ? 'Atual' : weekOffset > 0 ? '+'+weekOffset : weekOffset}` : `${monthName(currentMonth)} ${currentYear}`}
                    </h3>
                    <button 
                      onClick={() => {
                        if(rosterViewMode === 'semana') {
                          setWeekOffset(prev => prev + 1);
                        } else {
                          setCurrentMonth(prev => {
                            if (prev === 11) {
                              setCurrentYear(y => y + 1);
                              return 0;
                            }
                            return prev + 1;
                          });
                        }
                      }} 
                      className="w-10 h-10 rounded-lg hover:bg-white dark:hover:bg-slate-800 transition-all flex items-center justify-center text-slate-500 dark:text-slate-400"
                    >
                      <i className="fas fa-chevron-right"></i>
                    </button>
                  </div>

                  <input 
                    type="file" 
                    ref={rosterFileInputRef} 
                    onChange={handleUploadRoster} 
                    accept=".pdf" 
                    className="hidden" 
                  />
                  <button 
                    onClick={() => setShowClearConfirm(true)}
                    className="px-6 py-3 bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/50 rounded-2xl font-bold text-xs uppercase shadow-sm hover:bg-rose-100 dark:hover:bg-rose-950/40 transition-all flex items-center gap-2 font-sans tracking-widest"
                  >
                     <i className="fas fa-trash-alt"></i> Limpar Tudo
                  </button>
                  <button 
                    onClick={() => rosterFileInputRef.current?.click()} 
                    disabled={isUploadingRoster} 
                    className="px-6 py-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-2xl font-bold text-xs uppercase shadow-sm hover:bg-slate-200 dark:hover:bg-slate-700 transition-all flex items-center gap-2 disabled:opacity-50 font-sans tracking-widest border border-slate-200 dark:border-slate-700"
                  >
                     {isUploadingRoster ? <i className="fas fa-circle-notch fa-spin"></i> : <i className="fas fa-file-pdf"></i>} Upload Escala (PDF)
                  </button>
                  <button onClick={handleSaveRoster} disabled={isSavingRoster} className="px-6 py-3 bg-indigo-600 text-white rounded-2xl font-bold text-xs uppercase shadow-lg hover:bg-indigo-700 transition-all flex items-center gap-2 disabled:opacity-50 font-sans tracking-widest">
                     {isSavingRoster ? <i className="fas fa-circle-notch fa-spin"></i> : <i className="fas fa-save"></i>} Salvar
                  </button>
               </div>
            </header>

             {/* PAINEL DE ALERTAS DE TROCAS DE PLANTÃO PARA O ADM */}
             {scaleLogs && scaleLogs.length > 0 && (
               <div className="bg-amber-500/5 dark:bg-amber-950/10 border-2 border-amber-500/20 rounded-[2rem] p-6 text-slate-800 dark:text-slate-100 flex flex-col gap-4 mb-6 animate-fadeIn">
                 <div className="flex items-center justify-between gap-4">
                   <div className="flex items-center gap-3">
                     <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                       <i className="fas fa-exchange-alt"></i>
                     </div>
                     <div>
                       <h4 className="font-bold text-sm">Notificações de Trocas e Anúncios</h4>
                       <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Acompanhamento de alterações da escala</p>
                     </div>
                   </div>
                   {scaleLogs.some(l => !l.is_read) && (
                     <button 
                       onClick={async () => {
                         try {
                           const unread = scaleLogs.filter(l => !l.is_read);
                           for (const log of unread) {
                             await markTaskAsRead(log.id);
                           }
                           setScaleLogs(prev => prev.map(log => ({ ...log, is_read: true })));
                           toast.success("Todas as notificações marcadas como lidas!");
                         } catch (err) {
                           console.error(err);
                         }
                       }}
                       className="px-4 py-2 bg-amber-500/20 text-amber-800 dark:text-amber-200 hover:bg-amber-500/30 text-[10px] font-black uppercase tracking-wider rounded-xl transition-all"
                     >
                       Limpar Todas
                     </button>
                   )}
                 </div>
                 
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[220px] overflow-y-auto pr-2 custom-scrollbar">
                   {scaleLogs.map(log => (
                     <div key={log.id} className={`p-4 rounded-xl border flex items-center justify-between gap-4 transition-all ${log.is_read ? 'bg-slate-50/50 dark:bg-slate-800/10 border-slate-100 dark:border-slate-800 opacity-60' : 'bg-white dark:bg-slate-800 border-amber-200 dark:border-amber-900 shadow-xs'}`}>
                       <div className="flex-1">
                         <p className="text-xs font-bold">{log.message.replace('🔄 [ESCALA] ', '')}</p>
                         <p className="text-[9px] text-slate-400 dark:text-slate-500 font-bold mt-1 uppercase">
                           Recebido em: {new Date(log.created_at).toLocaleString('pt-BR')}
                         </p>
                       </div>
                       
                       {!log.is_read && (
                         <button 
                           onClick={() => markLogAsRead(log.id)}
                           className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all whitespace-nowrap"
                         >
                           Marcar Lido
                         </button>
                       )}
                     </div>
                   ))}
                 </div>
               </div>
             )}

            <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden min-h-[500px]">
               {rosterViewMode === 'lista' && (
                 <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                        <thead>
                          <tr className="bg-slate-50 dark:bg-slate-950 text-[10px] font-black uppercase text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                              <th className="p-5 border-r dark:border-slate-800 w-28 text-center">Data</th>
                              <th className="p-5 border-r dark:border-slate-800 text-amber-600 dark:text-amber-500 bg-amber-50/20"><i className="fas fa-sun mr-2"></i>MANHÃ</th>
                              <th className="p-5 border-r dark:border-slate-800 text-sky-600 dark:text-sky-500 bg-sky-50/20"><i className="fas fa-cloud-sun mr-2"></i>TARDE</th>
                              <th className="p-5 text-purple-600 dark:text-purple-400 bg-purple-50/20"><i className="fas fa-moon mr-2"></i>NOITE</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                          {Array.from({ length: daysInMonth }).map((_, i) => {
                              const day = i + 1;
                              const dateStr = `${day.toString().padStart(2, '0')}/${(currentMonth + 1).toString().padStart(2, '0')}`;
                              const dayW = getDayOfWeek(day);
                              const weekend = isWeekend(day);
                              return (
                                <tr key={day} className={`group transition-colors ${weekend ? 'bg-slate-50/50 dark:bg-slate-950/40' : 'hover:bg-slate-50/30 dark:hover:bg-slate-800/20'}`}>
                                  <td className={`p-4 border-r dark:border-slate-800 text-center ${weekend ? 'bg-indigo-50/30 dark:bg-indigo-900/10' : ''}`}>
                                      <span className={`block text-xl font-display font-bold leading-none ${weekend ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-800 dark:text-slate-200'}`}>{day}</span>
                                      <span className={`text-[10px] font-black uppercase tracking-tighter ${weekend ? 'text-indigo-500 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400'}`}>{dayW}</span>
                                  </td>
                                  {(['Manhã', 'Tarde', 'Noite'] as const).map(p => {
                                      const shift = roster.find(s => s.date === dateStr && s.period === p);
                                      return (
                                        <td key={p} onClick={() => setActiveSlot({ date: dateStr, period: p })} className="p-4 border-r last:border-r-0 dark:border-slate-800 min-w-[250px] cursor-pointer relative">
                                          <div className="flex flex-wrap gap-2 items-center">
                                              {shift?.staff.map((name, idx) => {
                                                const isAnnounced = name.includes('[ANUNCIADO]');
                                                const isSwap = name.includes('[SOLICITA_TROCA|');
                                                const isExtra = name.toLowerCase().includes('extra') || name.includes('[EXTRA]');
                                                let cardBorder = 'border-slate-100 dark:border-slate-700 hover:border-indigo-400';
                                                let extraClass = '';
                                                if (isExtra) {
                                                  cardBorder = 'border-rose-300 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/25 border-dashed';
                                                  extraClass = 'text-rose-700 dark:text-rose-300';
                                                } else if (isAnnounced) {
                                                  cardBorder = 'border-amber-300 dark:border-amber-800 bg-amber-50/30 dark:bg-amber-950/20';
                                                  extraClass = 'text-amber-800 dark:text-amber-300';
                                                } else if (isSwap) {
                                                  cardBorder = 'border-purple-300 dark:border-purple-800 bg-purple-50/30 dark:bg-purple-950/20';
                                                  extraClass = 'text-purple-800 dark:text-purple-300';
                                                }
                                                return (
                                                  <span key={`${name}-${idx}`} className={`inline-flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-slate-800 border-2 ${cardBorder} rounded-xl text-[11px] font-bold text-slate-700 dark:text-slate-200 shadow-sm animate-fadeIn group/tag transition-all ${extraClass}`}>
                                                    {cleanStaffName(name).split(' ')[0]} {isExtra && <span className="text-[9px] font-black uppercase text-rose-500 tracking-wider">Extra</span>}
                                                    {isAnnounced && <i className="fas fa-bullhorn text-amber-500 animate-pulse text-[10px]" title="Anunciado para doação/troca"></i>}
                                                    {isSwap && <i className="fas fa-exchange-alt text-purple-500 animate-pulse text-[10px]" title="Proposta de troca ativa"></i>}
                                                    <button onClick={(e) => removeStaffFromSlot(e, dateStr, p, name)} className="opacity-0 group-hover/tag:opacity-100 text-slate-400 hover:text-rose-500 transition-all"><i className="fas fa-times-circle"></i></button>
                                                  </span>
                                                );
                                              })}
                                              <div className="w-10 h-10 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-300 dark:text-slate-600 hover:border-indigo-400 hover:text-indigo-500 transition-all bg-transparent group-hover:bg-slate-50/50">
                                                <i className="fas fa-plus"></i>
                                              </div>
                                          </div>
                                        </td>
                                      )
                                  })}
                                </tr>
                              )
                          })}
                        </tbody>
                    </table>
                 </div>
               )}

               {rosterViewMode === 'calendario' && (
                 <div className="p-8">
                    <div className="grid grid-cols-7 gap-px bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
                        {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(d => (
                          <div key={d} className="bg-slate-50 dark:bg-slate-950 p-4 text-center text-[10px] font-black uppercase text-slate-500 dark:text-slate-400">{d}</div>
                        ))}
                        {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                          <div key={`empty-${i}`} className="bg-white dark:bg-slate-900/50 aspect-square opacity-30"></div>
                        ))}
                        {Array.from({ length: daysInMonth }).map((_, i) => {
                          const day = i + 1;
                          const dateStr = `${day.toString().padStart(2, '0')}/${(currentMonth + 1).toString().padStart(2, '0')}`;
                          const shifts = roster.filter(s => s.date === dateStr);
                          const isToday = day === new Date().getDate() && currentMonth === new Date().getMonth() && currentYear === new Date().getFullYear();
                          
                          return (
                            <div key={day} className={`bg-white dark:bg-slate-900 min-h-[160px] p-3 border-none flex flex-col group transition-all hover:bg-slate-50 dark:hover:bg-slate-800 ${isToday ? 'ring-2 ring-inset ring-indigo-500/50' : ''}`}>
                                <div className="flex justify-between items-center mb-2">
                                  <span className={`text-sm font-black ${isToday ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'} group-hover:text-indigo-600 dark:group-hover:text-indigo-400`}>{day}</span>
                                  {isToday && <span className="text-[8px] font-black uppercase text-indigo-500 tracking-tighter">Hoje</span>}
                                </div>
                                <div className="flex flex-col gap-1.5 flex-1">
                                    {(['Manhã', 'Tarde', 'Noite'] as const).map(p => {
                                      const s = shifts.find(item => item.period === p);
                                      const getTheme = () => {
                                          if(p === 'Manhã') return 'bg-amber-50 dark:bg-amber-900/30 border-amber-100 text-amber-700';
                                          if(p === 'Tarde') return 'bg-sky-50 dark:bg-sky-900/30 border-sky-100 text-sky-700';
                                          return 'bg-purple-50 dark:bg-purple-900/30 border-purple-100 text-purple-700';
                                      };
                                      return (
                                        <div 
                                          key={p} 
                                          onClick={() => setActiveSlot({ date: dateStr, period: p })}
                                          className={`p-1.5 rounded-lg border cursor-pointer transition-all ${getTheme()} hover:scale-[1.02] shadow-sm`}
                                        >
                                           <div className="flex items-center gap-1 mb-0.5">
                                              <i className={`fas ${p === 'Manhã' ? 'fa-sun' : p === 'Tarde' ? 'fa-cloud-sun' : 'fa-moon'} text-[8px]`}></i>
                                              <span className="uppercase text-[6px] font-black truncate">{p}</span>
                                           </div>
                                           <div className="flex flex-wrap gap-0.5">
                                              {s?.staff.map((name, idx) => {
                                                const isExtra = name.toLowerCase().includes('extra') || name.includes('[EXTRA]');
                                                const bgCol = isExtra ? 'bg-rose-500 text-white shadow-xs' : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-white';
                                                const borderCol = isExtra ? 'border-rose-400 dark:border-rose-600' : 'border-slate-200 dark:border-slate-700';
                                                return (
                                                  <div key={`${name}-${idx}`} className={`w-4 h-4 rounded text-[7px] flex items-center justify-center border font-bold shadow-xs truncate ${bgCol} ${borderCol}`} title={name}>
                                                     {isExtra ? 'E' : name.substring(0, 1)}
                                                  </div>
                                                );
                                              })}
                                              {(s?.staff.length || 0) === 0 && <div className="w-4 h-4 rounded border border-dashed border-current opacity-30 flex items-center justify-center"><i className="fas fa-plus text-[5px]"></i></div>}
                                           </div>
                                        </div>
                                      );
                                    })}
                                </div>
                            </div>
                          )
                        })}
                    </div>
                 </div>
               )}

               {rosterViewMode === 'semana' && (
                  <div className="p-8 grid grid-cols-1 md:grid-cols-7 gap-6">
                    {weekDays.map(d => {
                       const shifts = roster.filter(s => s.date === d.dateStr);
                       return (
                         <div key={d.dateStr} className="flex flex-col gap-4">
                            <div className="text-center p-4 bg-slate-50 dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-sm">
                               <p className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest font-sans">{d.weekday}</p>
                               <p className="text-2xl font-display font-bold text-slate-800 dark:text-white leading-none mt-1">{d.day}</p>
                               <p className="text-[9px] font-bold text-slate-500 dark:text-slate-400 uppercase font-sans">{monthName(d.month).substring(0,3)}</p>
                            </div>
                            {(['Manhã', 'Tarde', 'Noite'] as const).map(p => {
                               const s = shifts.find(item => item.period === p);
                               const getTheme = () => {
                                   if(p === 'Manhã') return 'bg-amber-50/30 dark:bg-amber-900/10 border-amber-100';
                                   if(p === 'Tarde') return 'bg-sky-50/30 dark:bg-sky-900/10 border-sky-100';
                                   return 'bg-purple-50/30 dark:bg-purple-900/10 border-purple-100';
                               };
                               const getIcon = () => {
                                   if(p === 'Manhã') return 'fa-sun text-amber-500';
                                   if(p === 'Tarde') return 'fa-cloud-sun text-sky-500';
                                   return 'fa-moon text-purple-500';
                               };
                               return (
                                 <div 
                                   key={p} 
                                   onClick={() => setActiveSlot({ date: d.dateStr, period: p })}
                                   className={`flex-1 p-3 rounded-[1.5rem] border-2 cursor-pointer transition-all flex flex-col gap-2 min-h-[140px] hover:border-indigo-400 shadow-sm ${getTheme()}`}
                                 >
                                    <div className="flex items-center justify-between">
                                       <i className={`fas ${getIcon()} text-xs`}></i>
                                       <span className="text-[8px] font-black uppercase text-slate-500 dark:text-slate-400 tracking-tighter">{p}</span>
                                    </div>
                                    <div className="space-y-1">
                                       {s?.staff.map((name, idx) => {
                                         const isExtra = name.toLowerCase().includes('extra') || name.includes('[EXTRA]');
                                         const bgCol = isExtra ? 'bg-rose-50/55 dark:bg-rose-950/25 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-900/60 border-dashed' : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-white border-slate-100 dark:border-slate-700';
                                         return (
                                           <div key={`${name}-${idx}`} className={`text-[9px] font-bold p-1 rounded-lg shadow-sm border truncate ${bgCol}`} title={name}>
                                              {cleanStaffName(name).split(' ')[0]} {isExtra && <span className="text-[8px] font-black uppercase text-rose-500">(Extra)</span>}
                                           </div>
                                         );
                                       })}
                                       <div className="py-1 text-center text-slate-300 dark:text-slate-600"><i className="fas fa-plus-circle text-[10px]"></i></div>
                                    </div>
                                 </div>
                               )
                            })}
                         </div>
                       )
                     })}
                  </div>
               )}
            </div>
          </div>
        )}

        {!isRotina && currentTab === 'ajustes' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 animate-fadeIn pb-20">
             <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col">
                <h3 className="font-bold text-lg mb-6 flex items-center gap-2"><i className="fas fa-user-md text-indigo-500"></i> Profissionais (Escala)</h3>
                <div className="space-y-4 flex flex-col h-full justify-between">
                   <div className="p-4 bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/40 rounded-2xl">
                     <p className="text-xs text-indigo-700 dark:text-indigo-400 font-bold leading-relaxed">
                       <i className="fas fa-info-circle mr-1"></i> Os profissionais da escala mensal são sincronizados automaticamente a partir de todos os usuários cadastrados e aprovados no sistema.
                     </p>
                     <button
                       onClick={() => setCurrentTab('usuarios')}
                       className="mt-3 w-full py-2.5 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 transition-all text-center flex items-center justify-center gap-2"
                     >
                       <i className="fas fa-users-cog"></i> Gerenciar Usuários
                     </button>
                   </div>
                   
                   <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mt-2">Profissionais Ativos ({staffCatalog.length})</p>
                   <div className="flex-1 max-h-56 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                      {staffCatalog.map(s => (
                        <div key={s.id} className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                           <span className="text-xs font-bold text-slate-800 dark:text-white">{s.name} <span className="opacity-50 font-medium ml-1">({s.type})</span></span>
                           <span className="text-[8px] font-black uppercase bg-emerald-500/10 text-emerald-600 px-2 py-0.5 rounded-md flex items-center gap-1"><i className="fas fa-check text-[7px]"></i>Ativo</span>
                        </div>
                      ))}
                      {staffCatalog.length === 0 && (
                        <div className="text-center py-6 text-slate-400">
                          <p className="text-xs font-bold">Nenhum profissional aprovado.</p>
                        </div>
                      )}
                   </div>
                </div>
             </div>

             <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col">
                <h3 className="font-bold text-lg mb-6 flex items-center gap-2"><i className="fas fa-clipboard-check text-emerald-500"></i> Condutas Terapêuticas</h3>
                <div className="space-y-4">
                   <div className="flex flex-col gap-2">
                      <input 
                        value={newCondName} 
                        onChange={e => setNewCondName(e.target.value)} 
                        placeholder="Nome da conduta..." 
                        className="w-full bg-slate-50 dark:bg-slate-800 p-3 rounded-xl text-sm border-none outline-none focus:ring-2 focus:ring-emerald-500" 
                      />
                      <div className="flex gap-2">
                        <select 
                          value={newCondType} 
                          onChange={e => setNewCondType(e.target.value as any)} 
                          className="flex-1 bg-slate-50 dark:bg-slate-800 p-3 rounded-xl text-sm border-none outline-none focus:ring-2 focus:ring-emerald-500"
                        >
                           <option value="motora">Motora</option>
                           <option value="respiratoria">Respiratória</option>
                        </select>
                        <button 
                          onClick={async () => { 
                             if(newCondName) { 
                               await addConduct(newCondName, newCondType); 
                               setNewCondName('');
                               loadData(); 
                             }
                          }} 
                          className="bg-emerald-600 text-white px-5 rounded-xl hover:bg-emerald-700 transition-all"
                        >
                          <i className="fas fa-plus"></i>
                        </button>
                      </div>
                   </div>
                   <div className="flex-1 max-h-72 overflow-y-auto space-y-2 pr-1 custom-scrollbar mt-4">
                      {conductsList.map(c => (
                        <div key={c.id} className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                           <span className="text-xs font-bold">{c.name} <span className="opacity-50 font-medium ml-1">({c.type})</span></span>
                           <button onClick={async () => { if(confirm("Remover?")) { await deleteConduct(c.id); loadData(); } }} className="text-rose-400 hover:text-rose-600 transition-colors"><i className="fas fa-times-circle"></i></button>
                        </div>
                      ))}
                   </div>
                </div>
             </div>

             <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col">
                <h3 className="font-bold text-lg mb-6 flex items-center gap-2"><i className="fas fa-bullseye text-amber-500"></i> Metas Assistenciais</h3>
                <div className="space-y-4">
                   <div className="flex flex-col gap-2">
                      <input 
                        value={newGoalName} 
                        onChange={e => setNewGoalName(e.target.value)} 
                        placeholder="Nome da meta..." 
                        className="w-full bg-slate-50 dark:bg-slate-800 p-3 rounded-xl text-sm border-none outline-none focus:ring-2 focus:ring-amber-500" 
                      />
                      <div className="flex gap-2">
                        <select 
                          value={newGoalType} 
                          onChange={e => setNewGoalType(e.target.value as any)} 
                          className="flex-1 bg-slate-50 dark:bg-slate-800 p-3 rounded-xl text-sm border-none outline-none focus:ring-2 focus:ring-amber-500"
                        >
                           <option value="motora">Motora</option>
                           <option value="respiratoria">Respiratória</option>
                        </select>
                        <button 
                          onClick={async () => { 
                             if(newGoalName) { 
                               await addGoal(newGoalName, newGoalType); 
                               setNewGoalName('');
                               loadData(); 
                             }
                          }} 
                          className="bg-amber-500 text-white px-5 rounded-xl hover:bg-amber-600 transition-all"
                        >
                          <i className="fas fa-plus"></i>
                        </button>
                      </div>
                   </div>
                   <div className="flex-1 max-h-72 overflow-y-auto space-y-2 pr-1 custom-scrollbar mt-4">
                      {goalsList.map(g => (
                        <div key={g.id} className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                           <span className="text-xs font-bold">{g.name} <span className="opacity-50 font-medium ml-1">({g.type})</span></span>
                           <button onClick={async () => { if(confirm("Remover?")) { await deleteGoal(g.id); loadData(); } }} className="text-rose-400 hover:text-rose-600 transition-colors"><i className="fas fa-times-circle"></i></button>
                        </div>
                      ))}
                   </div>
                </div>
             </div>

             <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col">
                <h3 className="font-bold text-lg mb-6 flex items-center gap-2"><i className="fas fa-user-md text-rose-500"></i> Médicos e Enfermeiros</h3>
                <div className="space-y-4">
                   <div className="flex flex-col gap-2">
                      <input 
                        value={newStaffName} 
                        onChange={e => setNewStaffName(e.target.value)} 
                        placeholder="Nome do profissional..." 
                        className="w-full bg-slate-50 dark:bg-slate-800 p-3 rounded-xl text-sm border-none outline-none focus:ring-2 focus:ring-rose-500 text-slate-800 dark:text-white font-semibold" 
                      />
                      <div className="flex gap-2">
                        <select 
                          value={newStaffType} 
                          onChange={e => setNewStaffType(e.target.value as any)} 
                          className="flex-1 bg-slate-50 dark:bg-slate-800 p-3 rounded-xl text-sm border-none outline-none focus:ring-2 focus:ring-rose-500 text-slate-800 dark:text-white font-semibold"
                        >
                           <option value="medico">Médico</option>
                           <option value="enfermeiro">Enfermeiro</option>
                        </select>
                        <button 
                          onClick={async () => { 
                             if (newStaffName.trim()) { 
                               try {
                                 await addStaffToCatalog(newStaffName, newStaffType); 
                                 setNewStaffName('');
                                 toast.success("Profissional adicionado!");
                                 loadData(); 
                               } catch (err: any) {
                                 toast.error("Erro ao adicionar profissional: " + err.message);
                               }
                             }
                          }} 
                          className="bg-rose-600 hover:bg-rose-700 text-white px-5 rounded-xl transition-all"
                        >
                          <i className="fas fa-plus"></i>
                        </button>
                      </div>
                   </div>
                   <div className="flex-1 max-h-72 overflow-y-auto space-y-2 pr-1 custom-scrollbar mt-4">
                      {dbStaffCatalog.map(s => (
                        <div key={s.id} className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                           <span className="text-xs font-bold text-slate-800 dark:text-white">{s.name} <span className="opacity-50 font-medium ml-1">({s.type === 'medico' ? 'Médico' : 'Enfermeiro'})</span></span>
                           <button 
                             onClick={async () => { 
                               if (confirm("Remover profissional?")) { 
                                 try {
                                   await removeStaffFromCatalog(s.id); 
                                   toast.success("Profissional removido!");
                                   loadData(); 
                                 } catch (err: any) {
                                   toast.error("Erro ao remover profissional: " + err.message);
                                 }
                               } 
                             }} 
                             className="text-rose-400 hover:text-rose-600 transition-colors"
                           >
                             <i className="fas fa-times-circle"></i>
                           </button>
                        </div>
                      ))}
                      {dbStaffCatalog.length === 0 && (
                        <div className="text-center py-6 text-slate-400">
                          <p className="text-xs font-bold">Nenhum médico ou enfermeiro cadastrado.</p>
                        </div>
                      )}
                   </div>
                </div>
             </div>
          </div>
        )}

        {!isRotina && currentTab === 'biblioteca' && (
            <div className="animate-fadeIn space-y-10">
                <header className="flex justify-between items-center bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border shadow-sm">
                    <div>
                        <h2 className="text-2xl font-bold">Gestão de Documentos</h2>
                        <p className="text-sm text-slate-500">Upload de protocolos e estudos científicos</p>
                    </div>
                    <div className="flex gap-4">
                        <select value={uploadCategory} onChange={e => setUploadCategory(e.target.value as any)} className="bg-slate-50 dark:bg-slate-800 p-3 rounded-xl text-sm border-none outline-none">
                            <option value="protocolo">Protocolo</option>
                            <option value="estudo">Estudo</option>
                        </select>
                        <input value={uploadFolder} onChange={e => setUploadFolder(e.target.value)} placeholder="Pasta (Ex: Ventilação)" className="bg-slate-50 dark:bg-slate-800 p-3 rounded-xl text-sm border-none outline-none" />
                        <button onClick={() => fileInputRef.current?.click()} className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-widest hover:bg-indigo-700 transition-all flex items-center gap-2">
                           {isUploading ? <i className="fas fa-circle-notch fa-spin"></i> : <i className="fas fa-file-upload"></i>} Upload PDF
                        </button>
                        <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept="application/pdf" />
                    </div>
                </header>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {documents.map(doc => (
                        <div key={doc.id} className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] border shadow-sm flex flex-col group relative overflow-hidden">
                            <div className="flex items-center gap-4 mb-4">
                                <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-900/30 text-rose-500 flex items-center justify-center text-xl">
                                    <i className="fas fa-file-pdf"></i>
                                </div>
                                <div className="overflow-hidden">
                                    <h4 className="font-bold text-sm truncate pr-8">{doc.title}</h4>
                                    <p className="text-[10px] text-slate-400 uppercase font-black">{doc.category} • {doc.folder_name}</p>
                                </div>
                            </div>
                            <div className="flex justify-between items-center mt-auto">
                                <a href={doc.file_path} target="_blank" rel="noreferrer" className="text-[10px] font-black text-indigo-500 uppercase hover:underline">Ver Documento</a>
                                <button onClick={() => { if(confirm("Apagar documento?")) { deleteDocument(doc.id, doc.file_path).then(() => loadData()); } }} className="text-slate-300 hover:text-rose-500 transition-colors"><i className="fas fa-trash-alt"></i></button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        )}
      </main>

      {/* MODAL DE MENSAGEM DIRETA (ADMIN -> FISIO) */}
      {isQuickMessageOpen && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-fadeIn">
              <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl border border-white/10">
                  <div className="flex justify-between items-start mb-6">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600">
                          <i className="fas fa-paper-plane text-xl"></i>
                      </div>
                      <button onClick={() => setIsQuickMessageOpen(false)} className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 hover:text-rose-500 transition-all"><i className="fas fa-times"></i></button>
                  </div>
                  
                  <h3 className="text-2xl font-bold mb-2">Mensagem Direta</h3>
                  <p className="text-sm text-slate-500 mb-8 font-medium">Envie um aviso ou orientação diretamente para o profissional.</p>

                  <div className="space-y-6">
                      <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Destinatário</label>
                          <select 
                            value={quickRecipientId} 
                            onChange={e => setQuickRecipientId(e.target.value)}
                            className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                          >
                              <option value="">Selecione o profissional...</option>
                              {profiles.map(u => (
                                  <option key={u.id} value={u.id}>
                                    {u.full_name} ({u.role === 'admin' ? (u.is_rotina ? `Admin • Rotina P${u.assigned_posto || '1'}` : 'Admin') : u.role === 'rotina' ? `Rotina • Posto ${u.assigned_posto || '1'}` : 'Usuário'})
                                  </option>
                              ))}
                          </select>
                      </div>

                      <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Mensagem</label>
                          <textarea 
                            value={quickMessageText} 
                            onChange={e => setQuickMessageText(e.target.value)}
                            rows={4}
                            placeholder="Digite aqui o aviso..."
                            className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                          />
                      </div>

                      <button 
                        onClick={handleSendQuickMessage}
                        disabled={isSendingMsg || !quickRecipientId || !quickMessageText}
                        className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl hover:bg-indigo-700 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                      >
                          {isSendingMsg ? <i className="fas fa-circle-notch fa-spin"></i> : <i className="fas fa-check"></i>} 
                          Confirmar Envio
                      </button>
                  </div>
              </div>
          </div>
      )}

      {showClearConfirm && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-[2.5rem] p-8 shadow-2xl border border-rose-500/10 text-center">
            <div className="w-16 h-16 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-500 flex items-center justify-center mx-auto mb-5 text-2xl">
              <i className="fas fa-exclamation-triangle"></i>
            </div>
            <h3 className="font-bold text-xl text-slate-800 dark:text-white mb-2">Esvaziar Escala?</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 font-semibold">
              Esta ação removerá todos os profissionais inseridos na escala do mês de <span className="font-bold text-rose-500">{monthName(currentMonth)} {currentYear}</span> localmente.
              <br/><br/>
              Para gravar e consolidar esta alteração no banco de dados, você precisará clicar em <span className="font-bold">Salvar</span> depois.
            </p>
            <div className="flex gap-3 justify-center">
              <button 
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="px-5 py-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-200 transition-all font-sans"
              >
                Cancelar
              </button>
              <button 
                type="button"
                onClick={handleClearRoster}
                className="px-5 py-3 bg-rose-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-rose-700 shadow-lg shadow-rose-600/20 transition-all font-sans"
              >
                Limpar Tudo
              </button>
            </div>
          </div>
        </div>
      )}

      {activeSlot && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-fadeIn">
           <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-[2.5rem] p-8 shadow-2xl border border-white/10">
              <div className="flex justify-between items-start mb-6">
                 <div>
                    <h3 className="font-bold text-2xl text-slate-800 dark:text-white leading-none">{activeSlot.date}</h3>
                    <p className="text-[10px] uppercase font-black tracking-[0.2em] mt-2 text-slate-400">
                      Gestão de Escala por Turnos
                    </p>
                 </div>
                 <button onClick={() => setActiveSlot(null)} className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 hover:text-rose-500 transition-all"><i className="fas fa-times"></i></button>
              </div>
              <div className="relative mb-6">
                <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
                <input value={modalSearch} onChange={e => setModalSearch(e.target.value)} placeholder="Pesquisar profissional..." className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-950 rounded-2xl text-sm font-bold border-none ring-2 ring-transparent focus:ring-indigo-500 text-slate-800 dark:text-white shadow-inner" />
              </div>
               <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                 {staffCatalog
                   .filter(s => s.name.toLowerCase().includes(modalSearch.toLowerCase()))
                   .map(s => {
                     const inManha = roster.find(item => item.date === activeSlot.date && item.period === 'Manhã')?.staff.includes(s.name);
                     const inTarde = roster.find(item => item.date === activeSlot.date && item.period === 'Tarde')?.staff.includes(s.name);
                     const inNoite = roster.find(item => item.date === activeSlot.date && item.period === 'Noite')?.staff.includes(s.name);
                     const isSelectedInActivePeriod = roster.find(item => item.date === activeSlot.date && item.period === activeSlot.period)?.staff.includes(s.name);

                     return (
                       <div 
                         key={s.id}
                         className={`flex flex-col gap-3 p-4 rounded-2xl border-2 transition-all bg-white dark:bg-slate-800/40 ${isSelectedInActivePeriod ? 'border-indigo-500/40 bg-indigo-50/10 dark:bg-indigo-950/10' : 'border-slate-100 dark:border-slate-800/80'}`}
                       >
                         <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                               <div className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center font-bold text-xs ${isSelectedInActivePeriod ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-100 dark:bg-slate-700 text-slate-400'}`}>
                                 {s.name.substring(0, 2).toUpperCase()}
                               </div>
                               <div className="flex flex-col items-start min-w-0">
                                 <span className="text-xs font-black text-slate-800 dark:text-white truncate">{s.name}</span>
                                 <span className="text-[9px] opacity-50 uppercase font-bold text-slate-400">{s.type}</span>
                               </div>
                            </div>
                            {isSelectedInActivePeriod && (
                              <span className="text-[8px] font-black uppercase text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded-sm shrink-0 border border-indigo-200 dark:border-indigo-800 animate-pulse">
                                Ativo no {activeSlot.period}
                              </span>
                            )}
                         </div>

                         <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800/60">
                           {/* Seleção por turno individual */}
                           <div className="flex items-center gap-1">
                             <button
                               onClick={() => toggleRosterShift(s.name, 'Manhã')}
                               className={`h-7 px-2.5 rounded-lg text-[9px] font-black flex items-center gap-1.5 transition-all uppercase ${inManha ? 'bg-amber-500 text-white shadow-md shadow-amber-500/20' : 'bg-slate-50 dark:bg-slate-800 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                               title="Manhã"
                             >
                               <i className="fas fa-sun text-[8px]"></i> M
                             </button>
                             <button
                               onClick={() => toggleRosterShift(s.name, 'Tarde')}
                               className={`h-7 px-2.5 rounded-lg text-[9px] font-black flex items-center gap-1.5 transition-all uppercase ${inTarde ? 'bg-sky-500 text-white shadow-md shadow-sky-500/20' : 'bg-slate-50 dark:bg-slate-800 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                               title="Tarde"
                             >
                               <i className="fas fa-cloud-sun text-[8px]"></i> T
                             </button>
                             <button
                               onClick={() => toggleRosterShift(s.name, 'Noite')}
                               className={`h-7 px-2.5 rounded-lg text-[9px] font-black flex items-center gap-1.5 transition-all uppercase ${inNoite ? 'bg-purple-500 text-white shadow-md shadow-purple-500/20' : 'bg-slate-50 dark:bg-slate-800 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                               title="Noite"
                             >
                               <i className="fas fa-moon text-[8px]"></i> N
                             </button>
                           </div>

                           {/* Ações em lote */}
                           <div className="flex items-center gap-1.5 justify-start sm:justify-end">
                             <button
                               onClick={() => applyMultiShifts(s.name, ['Manhã', 'Tarde'])}
                               className={`h-7 px-2.5 rounded-lg text-[9px] font-black flex items-center gap-1 transition-all uppercase border ${inManha && inTarde ? 'bg-indigo-600 text-white border-transparent shadow-md shadow-indigo-600/20' : 'bg-white dark:bg-slate-800/80 text-slate-500 border-slate-200 dark:border-slate-700 hover:bg-slate-50'}`}
                             >
                               <i className="fas fa-user-friends text-[8px]"></i> Duo (M+T)
                             </button>
                             <button
                               onClick={() => applyMultiShifts(s.name, ['Manhã', 'Tarde', 'Noite'])}
                               className={`h-7 px-2.5 rounded-lg text-[9px] font-black flex items-center gap-1 transition-all uppercase border ${inManha && inTarde && inNoite ? 'bg-rose-600 text-white border-transparent shadow-md shadow-rose-600/20' : 'bg-white dark:bg-slate-800/80 text-slate-500 border-slate-200 dark:border-slate-700 hover:bg-slate-50'}`}
                             >
                               <i className="fas fa-layer-group text-[8px]"></i> Trio (3T)
                             </button>
                           </div>
                         </div>
                       </div>
                     );
                   })}
                 {staffCatalog.filter(s => s.name.toLowerCase().includes(modalSearch.toLowerCase())).length === 0 && (
                   <div className="text-center py-10 text-slate-400">
                     <i className="fas fa-user-slash text-2xl mb-2 block"></i>
                     <p className="text-xs font-bold">Nenhum profissional encontrado no catálogo.</p>
                     <button onClick={() => setCurrentTab('ajustes')} className="mt-4 text-indigo-500 text-[10px] font-black uppercase tracking-widest hover:underline">Ir para Ajustes</button>
                   </div>
                 )}
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
