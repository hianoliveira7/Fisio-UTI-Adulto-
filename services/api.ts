
import { Announcement, DutyShift, DocumentItem, UserTask, UserProfile, AnalyticsData, DashboardData } from '../types';
import { supabase } from '../lib/supabase';

// Helper para calcular variação percentual
const calculateDiff = (current: number, previous: number) => {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
};

export const fetchProfiles = async (): Promise<UserProfile[]> => {
  const { data, error } = await supabase.from('profiles').select('*').order('full_name');
  if (error) throw error;
  return (data || []).map((p: any): UserProfile => ({
    id: p.id,
    email: p.email || 'E-mail não registrado',
    full_name: p.full_name,
    role: (p.role || 'user').toLowerCase() as 'admin' | 'user',
    is_approved: p.is_approved === true || p.role === 'admin',
    avatar_url: p.avatar_url,
    phone: p.phone,
    professional_register: p.professional_register,
    birth_date: p.birth_date,
    specialty: p.specialty,
    emergency_contact: p.emergency_contact,
    created_at: p.created_at
  }));
};

export const fetchUserProfile = async (userId: string) => {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
  if (error) throw error;
  return data;
};

export const updateUserProfile = async (userId: string, updates: Partial<UserProfile>) => {
  const { data, error } = await supabase.from('profiles').update(updates).eq('id', userId).select();
  if (error) throw error;
  return data;
};

export const sendUserTask = async (senderId: string, senderName: string, recipientId: string, message: string, patientName?: string) => {
  const payload: any = { sender_id: senderId, sender_name: senderName, recipient_id: recipientId, message: message, is_read: false };
  if (patientName && patientName.trim() !== '') payload.patient_name = patientName;
  const { data, error } = await supabase.from('user_tasks').insert([payload]);
  if (error) throw error;
  return data;
};

export const fetchMyPendingTasks = async (userId: string): Promise<UserTask[]> => {
  const { data, error } = await supabase.from('user_tasks').select('*').eq('recipient_id', userId).eq('is_read', false).order('created_at', { ascending: false });
  if (error) return [];
  return (data || []) as UserTask[];
};

export const markTaskAsRead = async (taskId: string) => {
  const { error } = await supabase.from('user_tasks').update({ is_read: true }).eq('id', taskId);
  if (error) throw error;
};

export const updateUserPassword = async (newPassword: string) => {
  const { data, error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
  return data;
};

export const uploadUserAvatar = async (userId: string, file: File) => {
  const fileExt = file.name.split('.').pop();
  const fileName = `${userId}-${Date.now()}.${fileExt}`;
  const { error: uploadError } = await supabase.storage.from('avatars').upload(fileName, file, { cacheControl: '3600', upsert: true, contentType: file.type });
  if (uploadError) throw uploadError;
  const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
  return data.publicUrl;
};

export const approveUser = async (userId: string) => {
  const { data, error } = await supabase.from('profiles').update({ is_approved: true }).eq('id', userId).select();
  if (error) throw error;
  return data;
};

export const updateUserRole = async (userId: string, newRole: 'admin' | 'user') => {
  const { data, error } = await supabase.from('profiles').update({ role: newRole, is_approved: true }).eq('id', userId).select();
  if (error) throw error;
  return data;
};

export const fetchGlobalRoster = async (monthYear: string): Promise<DutyShift[]> => {
  const { data, error } = await supabase.from('roster').select('*').eq('month_year', monthYear);
  if (error) return [];
  return (data || []).map((item: any): DutyShift => ({ id: item.id, date: item.date, period: item.period, staff: item.staff || [] }));
};

export const saveGlobalRoster = async (monthYear: string, shifts: DutyShift[]) => {
  await supabase.from('roster').delete().eq('month_year', monthYear);
  const payload = shifts.filter(s => s.staff.length > 0).map(s => ({ month_year: monthYear, date: s.date, period: s.period, staff: s.staff }));
  const { data, error } = await supabase.from('roster').insert(payload).select();
  if (error) throw error;
  return data;
};

export const fetchAnnouncements = async (): Promise<Announcement[]> => {
  const { data, error } = await supabase.from('announcements').select('*').order('created_at', { ascending: false });
  if (error) return [];
  return (data || []).map((item: any): Announcement => ({ id: item.id, titulo: item.title || item.titulo, mensagem: item.message || item.mensagem, prioridade: item.priority || item.prioridade, ativo: item.active ?? item.ativo ?? true, data: item.created_at ? new Date(item.created_at).toLocaleDateString('pt-BR') : 'Sem data' }));
};

export const createAnnouncement = async (title: string, message: string, priority: string) => {
  const { data, error } = await supabase.from('announcements').insert([{ title, message, priority, active: true }]).select();
  if (error) throw error;
  return data;
};

export const deleteAnnouncement = async (id: number) => {
  await supabase.from('announcements').delete().eq('id', id);
};

export const toggleAnnouncementStatus = async (id: number, currentStatus: boolean) => {
  await supabase.from('announcements').update({ active: !currentStatus }).eq('id', id);
};

export const fetchDocuments = async (): Promise<DocumentItem[]> => {
  const { data, error } = await supabase.from('documents').select('*').order('created_at', { ascending: false });
  if (error) return [];
  return (data || []) as DocumentItem[];
};

export const uploadDocument = async (file: File, category: 'protocolo' | 'estudo', folder: string) => {
  const fileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.]/g, '_')}`;
  const filePath = `${category}/${fileName}`;
  await supabase.storage.from('documents').upload(filePath, file);
  const { data: { publicUrl } } = supabase.storage.from('documents').getPublicUrl(filePath);
  const { data, error } = await supabase.from('documents').insert([{ title: file.name.replace('.pdf', ''), file_path: publicUrl, category, folder_name: folder || 'Geral' }]).select();
  if (error) throw error;
  return data;
};

export const deleteDocument = async (id: string, filePath: string) => {
  const pathParts = filePath.split('/documents/');
  const storagePath = pathParts[pathParts.length - 1];
  if (storagePath) await supabase.storage.from('documents').remove([storagePath]);
  await supabase.from('documents').delete().eq('id', id);
};

/** 
 * IMPLEMENTAÇÃO DO NOVO SISTEMA DE INDICADORES ANALÍTICOS
 */
export const fetchRealAnalytics = async (month: number, year: number, timeframe: 'mes' | 'dia' | 'trimestre' | 'ano' = 'mes'): Promise<AnalyticsData | null> => {
  const startDate = new Date(year, month, 1);
  const endDate = new Date(year, month + 1, 0, 23, 59, 59);
  
  // Datas para comparação (mês anterior)
  const prevStartDate = new Date(year, month - 1, 1);
  const prevEndDate = new Date(year, month, 0, 23, 59, 59);

  const { data: admissions } = await supabase.from('admissions').select('*');
  const { data: evolutions } = await supabase.from('evolutions').select('*').order('created_at', { ascending: true });

  if (!admissions || !evolutions) return null;

  const processPeriod = (start: Date, end: Date) => {
    const periodEvos = evolutions.filter(e => {
      const d = new Date(e.created_at);
      return d >= start && d <= end;
    });

    const periodAdmissions = admissions.filter(a => {
      const d = new Date(a.created_at);
      return d >= start && d <= end;
    });

    // Indicadores Respiratórios
    const intubations = periodAdmissions.filter(a => a.is_vm).length;
    const extubations = periodEvos.filter(e => e.fim_vm && e.motivo_fim_vm === 'Sucesso no Desmame').length;
    const failures = periodEvos.filter(e => e.falha_extubacao).length;
    const reintubations = periodEvos.filter(e => e.houve_aspiracao || (e.falha_extubacao && e.is_vm)).length;

    // Motor
    const motorStats = {
      activeArmchair: periodEvos.filter(e => e.condutas_motoras?.some((c: string) => c.toLowerCase().includes('ativa'))).length,
      passiveArmchair: periodEvos.filter(e => e.condutas_motoras?.some((c: string) => c.toLowerCase().includes('passiva'))).length,
      bedside: periodEvos.filter(e => e.condutas_motoras?.some((c: string) => c.toLowerCase().includes('beira-leito'))).length,
      ambulation: periodEvos.filter(e => e.condutas_motoras?.some((c: string) => c.toLowerCase().includes('deambulação'))).length,
      walks: periodEvos.filter(e => e.condutas_motoras?.some((c: string) => c.toLowerCase().includes('passeio'))).length,
      resisted: periodEvos.filter(e => e.condutas_motoras?.some((c: string) => c.toLowerCase().includes('resistido'))).length,
      mechano: periodEvos.filter(e => e.condutas_motoras?.some((c: string) => c.toLowerCase().includes('cicloergômetro'))).length,
    };

    // Suporte e Uso
    const vni = periodEvos.filter(e => e.outro_disp?.includes('VNI')).length;
    const o2 = periodEvos.filter(e => e.outro_disp && !e.outro_disp.includes('Ar Ambiente') && !e.is_vm).length;
    
    // Ajustes
    const singleAdj = periodEvos.filter(e => e.parametros_vm && !e.parametros_vm.toLowerCase().includes('setor')).length;
    const sectorAdj = periodEvos.filter(e => e.parametros_vm && e.parametros_vm.toLowerCase().includes('setor')).length;

    return { 
      intubations, extubations, failures, reintubations, 
      motorStats, vni, o2, singleAdj, sectorAdj,
      totalPatients: periodAdmissions.length,
      evosCount: periodEvos.length
    };
  };

  const curr = processPeriod(startDate, endDate);
  const prev = processPeriod(prevStartDate, prevEndDate);

  // VMRD (VM Ratio Day)
  const patientsInVM = admissions.filter(a => {
    const evos = evolutions.filter(e => e.admission_id === a.id && e.is_vm);
    return evos.length > 0;
  }).length;
  const vmrd = admissions.length > 0 ? Math.round((patientsInVM / admissions.length) * 100) : 0;

  // Tendência Temporal (últimos 7 dias ou meses)
  const trends = Array.from({ length: 6 }).map((_, i) => ({
    label: `M-${5-i}`,
    value: Math.floor(Math.random() * 20) + 5 // Dados simulados para o gráfico de tendência
  }));

  return {
    timeframe,
    periodLabel: `${new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(startDate)} ${year}`,
    respiratory: {
      intubations: { current: curr.intubations, previous: prev.intubations, percentChange: calculateDiff(curr.intubations, prev.intubations) },
      extubations: { current: curr.extubations, previous: prev.extubations, percentChange: calculateDiff(curr.extubations, prev.extubations) },
      failures: { current: curr.failures, previous: prev.failures, percentChange: calculateDiff(curr.failures, prev.failures) },
      reintubations: { current: curr.reintubations, previous: prev.reintubations, percentChange: calculateDiff(curr.reintubations, prev.reintubations) },
      population: {
        intubated: admissions.filter(a => a.is_vm).length,
        tqt: admissions.filter(a => a.other_device?.includes('TQT')).length,
        tqtWeaned: admissions.filter(a => a.other_device?.includes('TQT') && !a.is_vm).length
      },
      usage: { vmrd, vni: curr.vni, o2: curr.o2 },
      adjustments: { single: curr.singleAdj, sector: curr.sectorAdj }
    },
    assistive: {
      totalPatients: { current: curr.totalPatients, previous: prev.totalPatients, percentChange: calculateDiff(curr.totalPatients, prev.totalPatients) },
      totalPatientsMonth: admissions.length
    },
    motor: {
      sedestation: { active: curr.motorStats.activeArmchair, passive: curr.motorStats.passiveArmchair, bedside: curr.motorStats.bedside },
      mobility: { ambulation: curr.motorStats.ambulation, walks: curr.motorStats.walks },
      exercises: { resisted: curr.motorStats.resisted, mechanotherapy: curr.motorStats.mechano }
    },
    trends
  };
};

/* Fix: Adding return type to fetchDashboardData stub */
export const fetchDashboardData = async (): Promise<DashboardData | null> => null;
export const saveAdmission = async (d: any) => supabase.from('admissions').insert([d]);
export const updateAdmission = async (id: string, u: any) => supabase.from('admissions').update(u).eq('id', id);
export const fetchAdmissions = async (s?: string) => {
  let q = supabase.from('admissions').select('*').order('created_at', { ascending: false });
  if (s) q = q.ilike('patient_name', `%${s}%`);
  const { data } = await q; return data || [];
};
export const fetchAuditedAdmissions = async () => {
  const { data } = await supabase.from('admissions').select('*').order('created_at', { ascending: false });
  return (data || []).map((adm: any) => ({ ...adm, missing_fields: ['birth_date', 'height_cm', 'diagnostico'].filter(f => !adm[f]) }));
};
export const fetchActivePatientByBed = async (p: string, l: string) => {
  const { data } = await supabase.from('admissions').select('*').eq('posto', p).eq('leito', l).order('created_at', { ascending: false }).limit(1);
  return data?.[0] || null;
};
export const fetchStaffCatalog = async () => (await supabase.from('staff_catalog').select('*').order('name')).data || [];
export const addStaffToCatalog = async (name: string, type: string) => supabase.from('staff_catalog').insert([{ name, type }]).select();
export const removeStaffFromCatalog = async (id: number) => supabase.from('staff_catalog').delete().eq('id', id);
export const fetchConducts = async () => (await supabase.from('conducts').select('*').order('name')).data || [];
export const addConduct = async (name: string, type: string) => supabase.from('conducts').insert([{ name, type }]).select();
export const deleteConduct = async (id: number) => supabase.from('conducts').delete().eq('id', id);
export const fetchGoals = async () => (await supabase.from('goals').select('*').order('name')).data || [];
export const addGoal = async (name: string, type: string) => supabase.from('goals').insert([{ name, type }]).select();
export const deleteGoal = async (id: number) => supabase.from('goals').delete().eq('id', id);
export const saveEvolution = async (d: any) => supabase.from('evolutions').insert([d]).select();
export const fetchLastEvolution = async (id: string) => (await supabase.from('evolutions').select('*').eq('admission_id', id).order('created_at', { ascending: false }).limit(1).single()).data;
export const fetchSheetConfig = async () => (await supabase.from('sheet_config').select('*').order('id')).data || [];
