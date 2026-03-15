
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

  const { data: admissions } = await admQuery;
  const { data: evolutions } = await evoQuery;

  if (!admissions || !evolutions) return null;

  const periodEvos = evolutions.filter(e => {
    const d = new Date(e.created_at);
    return d >= startDate && d <= endDate;
  });

  const intubationsEvos = periodEvos.filter(e => e.nova_intubacao);
  const intubations = intubationsEvos.length;
  const intubationMotives: Record<string, number> = {};
  intubationsEvos.forEach(e => {
    const motive = e.motivo_nova_intubacao || 'Outros / Não Especificado';
    intubationMotives[motive] = (intubationMotives[motive] || 0) + 1;
  });

  const extubationsEvos = periodEvos.filter(e => e.fim_vm);
  const extubations = extubationsEvos.length;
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
  const failures = failuresEvos.length;
  const failuresBreakdown: Record<string, number> = {};
  failuresEvos.forEach(e => {
    const motive = e.motivo_falha_ext || 'Outros / Não Especificado';
    failuresBreakdown[motive] = (failuresBreakdown[motive] || 0) + 1;
  });

  const reintMotives: Record<string, number> = {};
  periodEvos.filter(e => e.is_reintubacao).forEach(e => {
    const motive = e.motivo_reintubacao || 'Outros / Não Especificado';
    reintMotives[motive] = (reintMotives[motive] || 0) + 1;
  });

  let totalVmTimeMs = 0;
  let vmPatientsCount = 0;
  const moradores: any[] = [];

  admissions.forEach(adm => {
    const pEvos = evolutions.filter(e => e.admission_id === adm.id);
    const firstVmEvo = pEvos.find(e => e.is_vm);
    let vmStart = adm.data_intubacao ? new Date(adm.data_intubacao) : (firstVmEvo ? new Date(firstVmEvo.created_at) : null);
    
    if (vmStart) {
      const lastVmEvo = [...pEvos].reverse().find(e => e.is_vm);
      const extubEvo = pEvos.find(e => e.fim_vm);
      let vmEnd = adm.data_extubacao ? new Date(adm.data_extubacao) : (extubEvo ? new Date(extubEvo.created_at) : (lastVmEvo ? new Date(lastVmEvo.created_at) : new Date()));

      const calcStart = vmStart < startDate ? startDate : vmStart;
      const calcEnd = vmEnd > endDate ? endDate : vmEnd;

      if (calcStart <= endDate && calcEnd >= startDate) {
         const diff = calcEnd.getTime() - calcStart.getTime();
         if (diff > 0) {
           totalVmTimeMs += diff;
           vmPatientsCount++;
         }
         if (vmStart < startDate && vmEnd > startDate) {
            const totalDays = Math.ceil((new Date().getTime() - vmStart.getTime()) / (1000 * 60 * 60 * 24));
            if (totalDays > 15) {
              moradores.push({ name: adm.patient_name, days: totalDays });
            }
         }
      }
    }
  });

  const avgVmDays = vmPatientsCount > 0 ? (totalVmTimeMs / (1000 * 60 * 60 * 24) / vmPatientsCount).toFixed(1) : 0;

  let totalTimeToTre = 0;
  let treCount = 0;
  const treFailMotives: Record<string, number> = {};

  admissions.forEach(adm => {
    const pEvos = evolutions.filter(e => e.admission_id === adm.id);
    const vmStart = adm.data_intubacao ? new Date(adm.data_intubacao) : pEvos.find(e => e.is_vm)?.created_at;
    const firstTre = pEvos.find(e => e.tre_elegivel !== null);
    
    if (vmStart && firstTre) {
      totalTimeToTre += new Date(firstTre.created_at).getTime() - new Date(vmStart).getTime();
      treCount++;
    }
  });

  periodEvos.filter(e => e.tre_elegivel === false).forEach(e => {
    const motive = e.motivo_nao_tre || 'Não Informado';
    treFailMotives[motive] = (treFailMotives[motive] || 0) + 1;
  });

  const dailyStats: Record<number, { patients: number, outcomes: Record<string, number>, outcomeDetails: any[] }> = {};
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  for (let d = 1; d <= daysInMonth; d++) {
    const currentDay = new Date(year, month, d);
    const currentDayEnd = new Date(year, month, d, 23, 59, 59);
    
    const patientsOnDay = admissions.filter(adm => {
      const pEvos = evolutions.filter(e => e.admission_id === adm.id);
      const firstEvo = pEvos[0];
      const admitDate = adm.created_at ? new Date(adm.created_at) : (firstEvo ? new Date(firstEvo.created_at) : new Date());
      const lastEvoWithOutcome = [...pEvos].reverse().find(e => e.desfecho_plantao && e.desfecho_plantao !== 'CONTINUANTE');
      const outcomeDate = lastEvoWithOutcome ? new Date(lastEvoWithOutcome.created_at) : null;
      return admitDate <= currentDayEnd && (!outcomeDate || outcomeDate >= currentDay);
    }).length;

    const outcomesOnDayRaw = periodEvos.filter(e => {
      const evoDate = new Date(e.created_at);
      return evoDate.getDate() === d && e.desfecho_plantao && e.desfecho_plantao !== 'CONTINUANTE';
    });

    // Filtra para contar apenas um desfecho por paciente no dia (caso haja duplicidade)
    const outcomesOnDay: any[] = [];
    const seenPatientsOnDay = new Set();
    outcomesOnDayRaw.forEach(o => {
      if (!seenPatientsOnDay.has(o.admission_id)) {
        outcomesOnDay.push(o);
        seenPatientsOnDay.add(o.admission_id);
      }
    });

    const dayOutcomesMap: Record<string, number> = {};
    outcomesOnDay.forEach(o => {
      dayOutcomesMap[o.desfecho_plantao] = (dayOutcomesMap[o.desfecho_plantao] || 0) + 1;
    });

    dailyStats[d] = {
      patients: patientsOnDay,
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

  const currentActive = admissions.filter(adm => {
    const pEvos = evolutions.filter(e => e.admission_id === adm.id);
    const hasFinalOutcome = pEvos.some(e => e.desfecho_plantao && !['CONTINUANTE', 'Nenhum'].includes(e.desfecho_plantao));
    return !hasFinalOutcome;
  }).length;

  const generalOutcomes: Record<string, number> = {};
  const patientsWithOutcomeInPeriod = new Set();
  periodEvos.forEach(e => {
    if (e.desfecho_plantao && !['CONTINUANTE', 'Nenhum'].includes(e.desfecho_plantao)) {
      if (!patientsWithOutcomeInPeriod.has(e.admission_id)) {
        generalOutcomes[e.desfecho_plantao] = (generalOutcomes[e.desfecho_plantao] || 0) + 1;
        patientsWithOutcomeInPeriod.add(e.admission_id);
      }
    }
  });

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

  let totalImsChange = 0;
  let totalMrcChange = 0;
  let patientsWithImsData = 0;
  let patientsWithMrcData = 0;
  const patientDetails: any[] = [];

  const uniquePatientIdsInPeriod = Array.from(new Set(periodEvos.map(e => e.admission_id)));

  uniquePatientIdsInPeriod.forEach(pid => {
    const adm = admissions.find(a => a.id === pid);
    const pEvos = periodEvos.filter(e => e.admission_id === pid);
    const lastEvo = pEvos[pEvos.length - 1];

    if (adm && lastEvo) {
      const admIms = parseInt(adm.ims_score);
      const evoIms = lastEvo.ims_score !== null ? parseInt(lastEvo.ims_score) : null;
      const imsVar = (evoIms !== null && !isNaN(admIms)) ? (evoIms - admIms) : 0;
      if (!isNaN(admIms) && evoIms !== null && !isNaN(evoIms)) {
        totalImsChange += imsVar;
        patientsWithImsData++;
      }

      const admMrc = parseInt(adm.mrc_score);
      const evoMrc = lastEvo.forca_muscular !== null ? parseInt(lastEvo.forca_muscular) : null;
      const mrcVar = (evoMrc !== null && !isNaN(admMrc)) ? (evoMrc - admMrc) : 0;
      if (!isNaN(admMrc) && evoMrc !== null && !isNaN(evoMrc)) {
        totalMrcChange += mrcVar;
        patientsWithMrcData++;
      }

      const admissionDate = new Date(adm.created_at);
      const outcomeEvo = pEvos.find(e => e.desfecho_plantao && !['CONTINUANTE', 'Nenhum'].includes(e.desfecho_plantao));
      const endDateCalc = outcomeEvo ? new Date(outcomeEvo.created_at) : new Date();
      const stayDays = Math.ceil((endDateCalc.getTime() - admissionDate.getTime()) / (1000 * 60 * 60 * 24));

      let vmDays = 0;
      let timeToTre = 0;
      const vmStart = adm.data_intubacao ? new Date(adm.data_intubacao) : pEvos.find(e => e.is_vm)?.created_at ? new Date(pEvos.find(e => e.is_vm)!.created_at) : null;
      if (vmStart) {
        const vmEnd = adm.data_extubacao ? new Date(adm.data_extubacao) : pEvos.find(e => e.fim_vm)?.created_at ? new Date(pEvos.find(e => e.fim_vm)!.created_at) : endDateCalc;
        vmDays = Math.ceil((vmEnd.getTime() - vmStart.getTime()) / (1000 * 60 * 60 * 24));
        const firstTre = pEvos.find(e => e.tre_elegivel !== null);
        if (firstTre) {
          timeToTre = Math.ceil((new Date(firstTre.created_at).getTime() - vmStart.getTime()) / (1000 * 60 * 60 * 24));
        }
      }

      patientDetails.push({
        id: adm.id,
        name: adm.patient_name,
        posto: adm.posto,
        leito: adm.leito,
        stayDays,
        vmDays,
        timeToTre,
        imsVar,
        mrcVar,
        isActive: !outcomeEvo,
        lastEvoAt: lastEvo.created_at
      });
    }
  });

  const avgImsChange = patientsWithImsData > 0 ? (totalImsChange / patientsWithImsData).toFixed(1) : "0";
  const avgMrcChange = patientsWithMrcData > 0 ? (totalMrcChange / patientsWithMrcData).toFixed(1) : "0";

  const lastEvosByPatient = Array.from(periodEvos.reduce((acc, e) => acc.set(e.admission_id, e), new Map()).values());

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
        intubations, 
        intubationMotives,
        extubations, 
        extubationsBreakdown,
        failures, 
        failuresBreakdown,
        reintMotives, 
        avgVmDays, 
        moradores, 
        avgTimeToTre: treCount > 0 ? (totalTimeToTre / (1000 * 60 * 60 * 24) / treCount).toFixed(1) : 0, 
        treFailMotives 
    },
    respSupport: { 
      totalIntubated: admissions.filter(a => a.is_vm).length, 
      totalTqt: lastEvosByPatient.filter((e: any) => e.tipo_via_aerea === 'TQT').length, 
      tqtArAmbiente: lastEvosByPatient.filter((e: any) => e.tqt_ar_ambiente).length, 
      vniTotalPatients: new Set(periodEvos.filter(e => e.outro_disp?.includes('VNI')).map(e => e.admission_id)).size, 
      vniUsageCount: periodEvos.filter(e => e.outro_disp?.includes('VNI')).length, 
      o2Interfaces: periodEvos.filter(e => e.outro_disp && !e.outro_disp.includes('Ar Ambiente') && !e.is_vm).reduce((acc: any, e) => {
        acc[e.outro_disp] = (acc[e.outro_disp] || 0) + 1;
        return acc;
      }, {})
    },
    performance: { metasCounts, condutasCounts, avgImsChange, avgMrcChange, patientDetails }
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
