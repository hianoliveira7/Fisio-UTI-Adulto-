
import { Announcement, DutyShift, DocumentItem, UserTask, UserProfile, AnalyticsData, DashboardData, PasswordResetRequest, PrivateMessage } from '../types';
import { supabase } from '../lib/supabase';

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
    created_at: p.created_at,
    status: p.status,
    status_updated_at: p.status_updated_at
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

export const updateUserStatus = async (userId: string, status: string) => {
  const { data, error } = await supabase
    .from('profiles')
    .update({ status, status_updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select();
  if (error) throw error;
  return data;
};

export const sendUserTask = async (senderId: string, senderName: string, recipientId: string, message: string, patientName?: string, senderRole: string = 'user') => {
  const payload: any = { 
    sender_id: senderId, 
    sender_name: senderName,
    sender_role: senderRole,
    recipient_id: recipientId, 
    message: message, 
    is_read: false 
  };
  
  if (patientName && patientName.trim() !== '') {
    payload.patient_name = patientName;
  }

  const { data, error } = await supabase.from('user_tasks').insert([payload]).select();
  if (error) throw error;
  return data;
};

export const fetchMyPendingTasks = async (userId: string): Promise<UserTask[]> => {
  const { data, error } = await supabase
    .from('user_tasks')
    .select('*')
    .eq('recipient_id', userId)
    .eq('is_read', false)
    .order('created_at', { ascending: false });
    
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

export const rejectUser = async (userId: string) => {
  const { error } = await supabase.from('profiles').delete().eq('id', userId);
  if (error) throw error;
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

export const fetchRealAnalytics = async (month: number, year: number, posto?: string): Promise<any | null> => {
  const startDate = new Date(year, month, 1);
  const endDate = new Date(year, month + 1, 0, 23, 59, 59);
  
  let admQuery = supabase.from('admissions').select('*');
  let evoQuery = supabase.from('evolutions').select('*').order('created_at', { ascending: true });

  if (posto && posto !== 'todos') {
    admQuery = admQuery.eq('posto', posto);
    evoQuery = evoQuery.eq('posto', posto);
  }

  const { data: admissions, error: admError } = await admQuery;
  const { data: evolutions, error: evoError } = await evoQuery;

  if (admError || evoError || !admissions || !evolutions) return null;

  const periodEvos = evolutions.filter(e => {
    const d = new Date(e.created_at);
    return d >= startDate && d <= endDate;
  });

  // 1. Processar Desfechos (Evoluções + Admissões Diretas)
  const generalOutcomes: Record<string, number> = {};
  const patientsWithOutcomeInPeriod = new Set();

  // Primeiro as evoluções
  periodEvos.forEach(e => {
    if (e.desfecho_plantao && !['CONTINUANTE', 'Nenhum', 'Em Unidade'].includes(e.desfecho_plantao)) {
      if (!patientsWithOutcomeInPeriod.has(e.admission_id)) {
        generalOutcomes[e.desfecho_plantao] = (generalOutcomes[e.desfecho_plantao] || 0) + 1;
        patientsWithOutcomeInPeriod.add(e.admission_id);
      }
    }
  });

  // Depois as admissões que fecharam no período (caso não tenham evolução de desfecho)
  admissions.forEach(a => {
    if (!a.is_active && a.outcome_date) {
      const oDate = new Date(a.outcome_date);
      if (oDate >= startDate && oDate <= endDate) {
        if (!patientsWithOutcomeInPeriod.has(a.id)) {
          // Se não tem evolução, tentamos ver se há alguma evolução com desfecho
          // Se não, contamos como 'Alta' ou o que estiver na admissão se houvesse campo
          // Como não tem, vamos apenas garantir que se is_active é false, ele conta.
          // Mas AdmissionsView sempre cria uma evolução.
        }
      }
    }
  });

  // 2. Indicadores Respiratórios e Detalhamento
  const intubationsEvos = periodEvos.filter(e => e.nova_intubacao);
  const intubationMotives: Record<string, number> = {};
  intubationsEvos.forEach(e => {
    const motive = e.motivo_nova_intubacao || 'Outros / Não Especificado';
    intubationMotives[motive] = (intubationMotives[motive] || 0) + 1;
  });

  const extubationsEvos = periodEvos.filter(e => e.fim_vm);
  const extubationsBreakdown: Record<string, number> = {
    'Extubação': 0,
    'Extubação a critério médico': 0,
    'Fim de desmame ventilatório': 0,
    'Extubação acidental': 0
  };
  extubationsEvos.forEach(e => {
    const m = e.motivo_fim_vm || '';
    if (m.includes('Fim de desmame')) extubationsBreakdown['Fim de desmame ventilatório']++;
    else if (m === 'Extubação a critério médico') extubationsBreakdown['Extubação a critério médico']++;
    else if (m === 'Extubação acidental') extubationsBreakdown['Extubação acidental']++;
    else extubationsBreakdown['Extubação']++;
  });

  const failuresEvos = periodEvos.filter(e => e.falha_extubacao);
  const failuresBreakdown: Record<string, number> = {};
  failuresEvos.forEach(e => {
    const motive = e.motivo_falha_ext || 'Outros / Não Especificado';
    failuresBreakdown[motive] = (failuresBreakdown[motive] || 0) + 1;
  });

  const reintMotives: Record<string, number> = {};
  const reintubationsEvos = periodEvos.filter(e => e.is_reintubacao);
  reintubationsEvos.forEach(e => {
    const motive = e.motivo_reintubacao || 'Outros / Não Especificado';
    reintMotives[motive] = (reintMotives[motive] || 0) + 1;
  });

  // 2. Breakdown por Turno (Censo Diário)
  const dailyShiftBreakdown: any = {
    intubated: {},
    o2: {},
    tqt: {},
    intubation: {},
    extubation: {},
    reintubation: {},
    failure: {},
    treFail: {},
  };

  const initDayShift = (day: number, shift: string) => {
    const categories = ['intubated', 'o2', 'tqt', 'intubation', 'extubation', 'reintubation', 'failure', 'treFail'];
    categories.forEach(cat => {
      if (!dailyShiftBreakdown[cat][day]) {
        const shifts = { 'Manhã': 0, 'Tarde': 0, 'Noite': 0, 'Extraordinário': 0 };
        const details = { 'Manhã_details': [], 'Tarde_details': [], 'Noite_details': [], 'Extraordinário_details': [] };
        dailyShiftBreakdown[cat][day] = { ...shifts, ...details };
      }
      
      if (dailyShiftBreakdown[cat][day][shift] === undefined) {
        dailyShiftBreakdown[cat][day][shift] = 0;
      }
      if (!dailyShiftBreakdown[cat][day][`${shift}_details`]) {
        dailyShiftBreakdown[cat][day][`${shift}_details`] = [];
      }
    });
  };

  // 2.1 Eventos (Intubação, Extubação, Falhas, TRE) - Baseado em Evoluções Reais
  periodEvos.forEach(e => {
    const day = new Date(e.created_at).getDate();
    const shift = e.turno || 'Extraordinário';
    const patientName = admissions.find(a => a.id === e.admission_id)?.patient_name || 'Desconhecido';
    initDayShift(day, shift);

    if (e.nova_intubacao) {
      dailyShiftBreakdown.intubation[day][shift]++;
      dailyShiftBreakdown.intubation[day][`${shift}_details`].push(patientName);
    }
    if (e.fim_vm) {
      dailyShiftBreakdown.extubation[day][shift]++;
      dailyShiftBreakdown.extubation[day][`${shift}_details`].push(patientName);
    }
    if (e.is_reintubacao) {
      dailyShiftBreakdown.reintubation[day][shift]++;
      dailyShiftBreakdown.reintubation[day][`${shift}_details`].push(patientName);
    }
    if (e.falha_extubacao) {
      dailyShiftBreakdown.failure[day][shift]++;
      dailyShiftBreakdown.failure[day][`${shift}_details`].push(patientName);
    }
    if (e.tre_elegivel === false) {
      dailyShiftBreakdown.treFail[day][shift]++;
      dailyShiftBreakdown.treFail[day][`${shift}_details`].push(patientName);
    }
  });

  // 2.2 Censo de Suporte (VM, TQT, O2) - Baseado no Estado do Paciente (Resolve Evoluções Faltantes)
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const censusShifts = [
    { name: 'Manhã', hour: 10 },
    { name: 'Tarde', hour: 16 },
    { name: 'Noite', hour: 22 }
  ];

  for (let d = 1; d <= daysInMonth; d++) {
    censusShifts.forEach(shiftObj => {
      const shiftName = shiftObj.name;
      initDayShift(d, shiftName);
      
      const refTime = new Date(year, month, d, shiftObj.hour, 0, 0);

      const activeAtRef = admissions.filter(adm => {
        const admitDate = new Date(adm.created_at);
        const outcomeDate = adm.outcome_date ? new Date(adm.outcome_date) : null;
        return admitDate <= refTime && (!outcomeDate || outcomeDate >= refTime);
      });

      activeAtRef.forEach(adm => {
        const pEvosBefore = evolutions
          .filter(e => e.admission_id === adm.id && new Date(e.created_at) <= refTime)
          .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        
        const lastState = pEvosBefore[0] || adm;

        if (lastState.is_vm) {
          dailyShiftBreakdown.intubated[d][shiftName]++;
          dailyShiftBreakdown.intubated[d][`${shiftName}_details`].push(adm.patient_name);
          if (lastState.tipo_via_aerea === 'TQT') {
            dailyShiftBreakdown.tqt[d][shiftName]++;
            dailyShiftBreakdown.tqt[d][`${shiftName}_details`].push(adm.patient_name);
          }
        } else if (lastState.outro_disp && lastState.outro_disp !== 'Ar Ambiente') {
          dailyShiftBreakdown.o2[d][shiftName]++;
          dailyShiftBreakdown.o2[d][`${shiftName}_details`].push(adm.patient_name);
        }
      });
    });
  }

  // 3. Censo Diário e Perfil
  const dailyStats: Record<number, { 
    patients: number, 
    activeDetails: any[],
    admissionsCount: number,
    admissionDetails: any[],
    outcomes: Record<string, number>, 
    outcomeDetails: any[] 
  }> = {};

  for (let d = 1; d <= daysInMonth; d++) {
    const currentDayEnd = new Date(year, month, d, 23, 59, 59);
    const currentDayStart = new Date(year, month, d, 0, 0, 0);
    
    const activePatientsOnDay = admissions.filter(adm => {
      const admitDate = new Date(adm.created_at);
      const outcomeDate = adm.outcome_date ? new Date(adm.outcome_date) : null;
      // Ativos: Admitidos antes do fim do dia E (sem desfecho OU desfecho após o fim do dia)
      // Isso garante que quem teve desfecho NO DIA não conte como "Ativo" (Em Unidade) ao final do dia
      return admitDate <= currentDayEnd && (!outcomeDate || outcomeDate > currentDayEnd);
    });

    const outcomesOnDay = periodEvos.filter(e => {
      const evoDate = new Date(e.created_at);
      return evoDate.getDate() === d && e.desfecho_plantao && !['CONTINUANTE', 'Nenhum', 'Em Unidade'].includes(e.desfecho_plantao);
    });

    const dayOutcomesMap: Record<string, number> = {};
    outcomesOnDay.forEach(o => {
      dayOutcomesMap[o.desfecho_plantao] = (dayOutcomesMap[o.desfecho_plantao] || 0) + 1;
    });

    const admissionsOnDay = admissions.filter(adm => {
      const admitDate = new Date(adm.created_at);
      return admitDate.getDate() === d && admitDate.getMonth() === month && admitDate.getFullYear() === year;
    });

    dailyStats[d] = {
      patients: activePatientsOnDay.length,
      activeDetails: activePatientsOnDay.map(adm => ({
        patient: adm.patient_name,
        posto: adm.posto
      })),
      admissionsCount: admissionsOnDay.length,
      admissionDetails: admissionsOnDay.map(adm => ({
        patient: adm.patient_name,
        posto: adm.posto
      })),
      outcomes: dayOutcomesMap,
      outcomeDetails: outcomesOnDay.map(o => ({ 
        patient: admissions.find(a => a.id === o.admission_id)?.patient_name || 'Desconhecido',
        type: o.desfecho_plantao,
        posto: o.posto
      }))
    };
  }

  const totalAdmitted = admissions.filter(a => {
    const d = new Date(a.created_at);
    return d >= startDate && d <= endDate;
  }).length;

  const currentActive = admissions.filter(a => a.is_active).length;

  const males = admissions.filter(a => a.gender === 'M').length;
  const females = admissions.filter(a => a.gender === 'F').length;
  const avgAge = admissions.length > 0 ? (admissions.reduce((acc, a) => acc + (parseInt(a.age) || 0), 0) / admissions.length).toFixed(1) : 0;
  const vmAdms = admissions.filter(a => a.is_vm);
  const avgAgeVm = vmAdms.length > 0 ? (vmAdms.reduce((acc, a) => acc + (parseInt(a.age) || 0), 0) / vmAdms.length).toFixed(1) : 0;

  const metasCounts: Record<string, number> = {};
  const condutasCounts: Record<string, number> = {};

  periodEvos.forEach(e => {
    (e.metas_motoras || []).forEach((m: string) => metasCounts[m] = (metasCounts[m] || 0) + 1);
    (e.metas_resp || []).forEach((m: string) => metasCounts[m] = (metasCounts[m] || 0) + 1);
    (e.condutas_motoras || []).forEach((c: string) => condutasCounts[c] = (condutasCounts[c] || 0) + 1);
    (e.condutas_resp || []).forEach((c: string) => condutasCounts[c] = (condutasCounts[c] || 0) + 1);
  });

  const patientDetails: any[] = [];
  admissions.filter(a => {
    const d = new Date(a.created_at);
    const o = a.outcome_date ? new Date(a.outcome_date) : null;
    return d <= endDate && (!o || o >= startDate);
  }).forEach(adm => {
    const pEvos = evolutions.filter(e => e.admission_id === adm.id);
    const lastEvo = pEvos[pEvos.length - 1];
    if (!lastEvo) return;

    const admIms = parseInt(adm.ims_score) || 0;
    const evoIms = parseInt(lastEvo.ims_score) || 0;
    const imsVar = evoIms - admIms;

    const admMrc = parseInt(adm.mrc_score) || 0;
    const evoMrc = parseInt(lastEvo.forca_muscular) || 0;
    const mrcVar = evoMrc - admMrc;

    const diffMs = (adm.is_active ? new Date() : new Date(adm.outcome_date!)).getTime() - new Date(adm.created_at).getTime();
    const stayDays = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
    
    // Dias de VM baseados em dias únicos com registro de VM
    const vmDays = new Set(pEvos.filter(e => e.is_vm).map(e => new Date(e.created_at).toLocaleDateString('en-CA'))).size;

    let respiratoryStatus = 'Ar Ambiente';
    if (lastEvo.is_vm) {
      respiratoryStatus = 'VM';
    } else if (lastEvo.outro_disp && lastEvo.outro_disp !== 'Ar Ambiente') {
      respiratoryStatus = lastEvo.outro_disp;
    }

    patientDetails.push({
      id: adm.id,
      name: adm.patient_name,
      posto: adm.posto,
      leito: adm.leito,
      stayDays,
      vmDays,
      imsVar,
      mrcVar,
      isActive: adm.is_active,
      respiratoryStatus,
      admissionDate: adm.created_at,
      outcomeDate: adm.outcome_date
    });
  });

  const treFailMotives: Record<string, number> = {};
  periodEvos.forEach(e => {
    if (e.tre_elegivel === false && e.motivo_nao_tre) {
      treFailMotives[e.motivo_nao_tre] = (treFailMotives[e.motivo_nao_tre] || 0) + 1;
    }
  });

  const lastEvosByPatient = Array.from(periodEvos.reduce((acc, e) => acc.set(e.admission_id, e), new Map()).values());

  const patientsWithVm = patientDetails.filter(p => p.vmDays > 0);
  const avgVmDays = patientsWithVm.length > 0 ? (patientsWithVm.reduce((acc, p) => acc + p.vmDays, 0) / patientsWithVm.length).toFixed(1) : 0;
  
  const avgImsChange = patientDetails.length > 0 ? (patientDetails.reduce((acc, p) => acc + p.imsVar, 0) / patientDetails.length).toFixed(1) : 0;
  const avgMrcChange = patientDetails.length > 0 ? (patientDetails.reduce((acc, p) => acc + p.mrcVar, 0) / patientDetails.length).toFixed(1) : 0;

  const timeToTreList: number[] = [];
  admissions.forEach(adm => {
    const pEvos = evolutions.filter(e => e.admission_id === adm.id).sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    const firstTre = pEvos.find(e => e.tre_elegivel === true);
    if (firstTre) {
      const diff = Math.ceil((new Date(firstTre.created_at).getTime() - new Date(adm.created_at).getTime()) / (1000 * 60 * 60 * 24));
      timeToTreList.push(diff);
      // Update patientDetails with timeToTre
      const pd = patientDetails.find(p => p.id === adm.id);
      if (pd) pd.timeToTre = diff;
    }
  });
  const avgTimeToTre = timeToTreList.length > 0 ? (timeToTreList.reduce((a, b) => a + b, 0) / timeToTreList.length).toFixed(1) : 0;

  return {
    periodLabel: `${new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(startDate)} ${year}`,
    month,
    year,
    dailyStats,
    general: { 
      totalAdmitted, 
      currentlyActive: currentActive, 
      outcomesTotal: generalOutcomes,
      uniquePatients: new Set(periodEvos.map(e => e.admission_id)).size, 
      genderDist: { M: admissions.length > 0 ? Math.round((males/admissions.length)*100) : 0, F: admissions.length > 0 ? Math.round((females/admissions.length)*100) : 0 }, 
      avgAge, 
      avgAgeVm 
    },
    respSpec: { 
        intubations: intubationsEvos.length, 
        intubationMotives,
        extubations: extubationsEvos.length, 
        extubationsBreakdown,
        failures: failuresEvos.length, 
        failuresBreakdown,
        reintMotives, 
        treFailMotives,
        avgVmDays,
        avgTimeToTre,
        dailyShiftBreakdown,
        moradores: patientDetails.filter(p => p.vmDays > 14).map(p => ({ name: p.name, days: p.vmDays }))
    },
    respSupport: { 
      totalIntubated: admissions.filter(a => a.is_vm && a.is_active).length, 
      totalTqt: lastEvosByPatient.filter((e: any) => e.tipo_via_aerea === 'TQT').length, 
      tqtArAmbiente: lastEvosByPatient.filter((e: any) => e.tqt_ar_ambiente).length, 
      vniTotalPatients: new Set(periodEvos.filter(e => e.outro_disp?.includes('VNI')).map(e => e.admission_id)).size, 
      vniUsageCount: periodEvos.filter(e => e.outro_disp?.includes('VNI')).length, 
      o2Interfaces: periodEvos.filter(e => e.outro_disp && !e.outro_disp.includes('Ar Ambiente') && !e.is_vm).reduce((acc: any, e) => {
        acc[e.outro_disp] = (acc[e.outro_disp] || 0) + 1;
        return acc;
      }, {})
    },
    performance: { metasCounts, condutasCounts, patientDetails, avgImsChange, avgMrcChange }
  };
};

export const fetchDashboardData = async (): Promise<DashboardData | null> => null;
export const saveAdmission = async (d: any) => supabase.from('admissions').insert([d]);
export const updateAdmission = async (id: string, u: any) => supabase.from('admissions').update(u).eq('id', id);
export const deleteAdmission = async (id: string) => supabase.from('admissions').delete().eq('id', id);
export const findExistingPatient = async (name: string, birthDate: string) => {
  const { data } = await supabase
    .from('admissions')
    .select('*')
    .ilike('patient_name', name)
    .eq('birth_date', birthDate)
    .order('created_at', { ascending: false })
    .limit(1);
  return data && data.length > 0 ? data[0] : null;
};
export const fetchAdmissions = async (s?: string, posto?: string, onlyActive: boolean = false, leito?: string) => {
  let q = supabase.from('admissions').select('*').order('created_at', { ascending: false });
  if (s) q = q.ilike('patient_name', `%${s}%`);
  if (posto && posto !== 'todos') q = q.eq('posto', posto);
  if (leito && leito !== 'todos') q = q.eq('leito', leito);
  if (onlyActive) q = q.eq('is_active', true);
  const { data: admissions } = await q;
  if (!admissions) return [];

  // Busca a última evolução de cada paciente para determinar o status
  const { data: evolutions } = await supabase
    .from('evolutions')
    .select('admission_id, desfecho_plantao, created_at')
    .in('admission_id', admissions.map(a => a.id))
    .order('created_at', { ascending: false });

    return admissions.map(adm => {
      const latestEvo = evolutions?.find(e => e.admission_id === adm.id);
      const desfecho = latestEvo?.desfecho_plantao;
      let status = 'Em Unidade';
      
      if (desfecho && !['CONTINUANTE', 'Nenhum'].includes(desfecho)) {
        status = desfecho;
      } else if (adm.is_active === false) {
        status = 'Alta';
      }

      return {
        ...adm,
        status
      };
    });
};

// AUDITORIA REFINADA: Agora usa select('*') para evitar erros de colunas faltantes e busca TODOS os pacientes.
export const fetchAuditedAdmissions = async () => {
  const { data: admissions, error } = await supabase
    .from('admissions')
    .select('*')
    .order('created_at', { ascending: false });
  
  if (error || !admissions) {
    console.error("Erro ao buscar auditoria:", error);
    return [];
  }

  // Busca a última evolução de cada paciente para determinar o status
  const { data: evolutions } = await supabase
    .from('evolutions')
    .select('admission_id, desfecho_plantao, created_at')
    .in('admission_id', admissions.map(a => a.id))
    .order('created_at', { ascending: false });

  const criticalFields = ['birth_date', 'height_cm', 'diagnostico', 'ims_score', 'mrc_score', 'gender'];
  return admissions.map((adm: any) => {
    const latestEvo = evolutions?.find(e => e.admission_id === adm.id);
    const desfecho = latestEvo?.desfecho_plantao;
    let status = 'Em Unidade';
    
    if (desfecho && !['CONTINUANTE', 'Nenhum'].includes(desfecho)) {
      status = desfecho;
    } else if (adm.is_active === false) {
      status = 'Alta';
    }

    const missing = criticalFields.filter(f => {
      const val = adm[f];
      if (f === 'ims_score' || f === 'mrc_score') {
        return val === null || val === undefined || val === '';
      }
      return !val;
    });
    return { 
      ...adm, 
      missing_fields: missing,
      status
    };
  });
};

export const fetchActivePatientByBed = async (p: string, l: string) => {
  const { data } = await supabase
    .from('admissions')
    .select('*')
    .eq('posto', p)
    .eq('leito', l)
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(1);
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

export const saveEvolution = async (d: any) => {
  const { data, error } = await supabase.from('evolutions').insert([d]).select();
  if (error) {
    console.error("Erro Supabase Insert:", error);
    throw error;
  }
  return data;
};

export const fetchLastEvolution = async (id: string) => {
  const { data, error } = await supabase
    .from('evolutions')
    .select('*')
    .eq('admission_id', id)
    .order('created_at', { ascending: false })
    .limit(1);
  
  if (error || !data || data.length === 0) return null;
  return data[0];
};

export const fetchLatestPostoEvolutions = async (posto: string) => {
  // 1. Busca todos os pacientes do posto
  const { data: admissions } = await supabase.from('admissions').select('*').eq('posto', posto).order('leito', { ascending: true });
  if (!admissions) return [];

  // 2. Define o início do dia de hoje (00:00:00)
  const todayStart = new Date();
  todayStart.setHours(0,0,0,0);

  // 3. Para cada paciente, busca TODAS as evoluções do dia e unifica
  const results = await Promise.all(admissions.map(async (adm) => {
    // Busca todas as evoluções do paciente nas últimas 24h/hoje
    const { data: evosToday } = await supabase
      .from('evolutions')
      .select('*')
      .eq('admission_id', adm.id)
      .gte('created_at', todayStart.toISOString())
      .order('created_at', { ascending: true }); // Da mais antiga para a mais recente

    // Se o paciente está inativo E não teve evolução hoje, ignora ele no relatório de passagem de plantão
    if (adm.is_active === false && (!evosToday || evosToday.length === 0)) {
      return null;
    }

    if (!evosToday || evosToday.length === 0) {
      // Se não tem de hoje, tenta pegar apenas a última absoluta para preencher os dados clínicos básicos
      const { data: lastEvo } = await supabase
        .from('evolutions')
        .select('*')
        .eq('admission_id', adm.id)
        .order('created_at', { ascending: false })
        .limit(1);
      
      return { admission: adm, evolution: (lastEvo && lastEvo.length > 0) ? lastEvo[0] : null };
    }

    // Se houver múltiplas evoluções hoje, usamos a mais recente como fonte da verdade,
    // pois o app já carrega os dados da evolução anterior ao iniciar uma nova.
    const latestEvo = evosToday[evosToday.length - 1];
    
    return { 
      admission: adm, 
      evolution: latestEvo 
    };
  }));
  
  // Filtra os nulos (pacientes inativos sem evolução hoje)
  return results.filter(r => r !== null);
};

export const fetchSheetConfig = async () => (await supabase.from('sheet_config').select('*').order('id')).data || [];

export const createPasswordResetRequest = async (email: string, fullName: string, newPasswordPlain: string) => {
  const { error } = await supabase
    .from('password_reset_requests')
    .insert([{ 
      email: email.trim(), 
      full_name: fullName.trim(), 
      new_password_plain: newPasswordPlain,
      status: 'pending'
    }]);

  if (error) throw error;
  return true;
};

export const fetchPasswordResetRequests = async (): Promise<PasswordResetRequest[]> => {
  const { data, error } = await supabase
    .from('password_reset_requests')
    .select('*')
    .eq('status', 'pending')
    .order('created_at', { ascending: false });
  
  if (error) return [];
  return (data || []) as PasswordResetRequest[];
};

export const approvePasswordReset = async (requestId: string, adminId: string) => {
  const { error } = await supabase.rpc('approve_password_reset', { 
    request_id: requestId, 
    admin_id: adminId 
  });
  
  if (error) {
    console.error("Erro ao aprovar redefinição:", error);
    throw new Error(error.message || 'Erro ao processar a alteração de senha no servidor.');
  }
};

export const rejectPasswordReset = async (requestId: string) => {
  const { error } = await supabase
    .from('password_reset_requests')
    .update({ status: 'rejected', resolved_at: new Date().toISOString() })
    .eq('id', requestId);
  if (error) throw error;
};

export const fetchPrivateMessages = async (userId1: string, userId2: string): Promise<PrivateMessage[]> => {
  const { data, error } = await supabase
    .from('private_messages')
    .select('*')
    .or(`and(sender_id.eq.${userId1},recipient_id.eq.${userId2}),and(sender_id.eq.${userId2},recipient_id.eq.${userId1})`)
    .order('created_at', { ascending: true });
  
  if (error) throw error;
  return (data || []) as PrivateMessage[];
};

export const sendPrivateMessage = async (senderId: string, recipientId: string, message: string) => {
  const { error } = await supabase
    .from('private_messages')
    .insert([{ sender_id: senderId, recipient_id: recipientId, message }]);
  
  if (error) throw error;
};
