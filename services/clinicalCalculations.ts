
import { differenceInDays, startOfDay, endOfDay, isWithinInterval, min, max, eachDayOfInterval, format } from 'date-fns';

/**
 * Centralized logic for clinical indicators to ensure consistency across the app.
 */

export interface PatientDay {
  date: Date;
  admissionId: string;
  patientName: string;
  bed: string;
  isVm: boolean;
  isTqt: boolean;
  isO2: boolean;
  isVni: boolean;
  o2Interface?: string;
  posto: string;
  fraction: number; // Fraction of the day the patient was present (0 to 1)
}

export interface MonthlyMetrics {
  patientDays: number;
  vmDays: number;
  o2Days: number;
  tqtDays: number;
  tqtOutsideVmDays: number;
  occupancyRate: number; // Based on a fixed capacity or just average
  avgOccupancy: number;
  avgVmPatients: number;
  avgO2Patients: number;
  vmUtilizationRate: number;
  o2UtilizationRate: number;
  tqtIncidence: number;
  avgVm: number;
  avgO2: number;
  avgVni: number;
  totalPatientDays: number;
  totalVmDays: number;
  totalO2Days: number;
  totalVniDays: number;
  totalTqtOutsideVmDays: number;
  vniUtilizationRate: number;
  tqtOutsideVmIncidence: number;
  avgTqtOutsideVm: number;
}

/**
 * Calculates patient-days and support-days by analyzing the timeline of each admission.
 * This is more accurate than midnight snapshots as it accounts for duration.
 */
export const calculatePatientDays = (
  admissions: any[],
  evolutions: any[],
  startDate: Date,
  endDate: Date
): PatientDay[] => {
  const allPatientDays: PatientDay[] = [];
  const periodStart = startDate;
  const periodEnd = endDate;

  admissions.forEach(adm => {
    const admitDate = new Date(adm.created_at);
    const outcomeDate = adm.outcome_date ? new Date(adm.outcome_date) : new Date(); // Use now if still active
    
    // Intersection of admission interval and report interval
    const start = max([admitDate, periodStart]);
    const end = min([outcomeDate, periodEnd]);

    if (start > end) return; // Admission outside period

    const days = eachDayOfInterval({ start: startOfDay(start), end: startOfDay(end) });

    const pEvos = evolutions
      .filter(e => e.admission_id === adm.id)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    days.forEach((day: Date) => {
      const dayEnd = endOfDay(day);
      const dayStart = startOfDay(day);

      // Find the state of the patient on this day.
      // We look for the last evolution BEFORE or ON this day.
      const evosBeforeOrOnDay = pEvos.filter(e => new Date(e.created_at) <= dayEnd);
      const lastEvo = evosBeforeOrOnDay[evosBeforeOrOnDay.length - 1];
      
      // If no evolution yet, use admission data as baseline
      const state = lastEvo || adm;

      // Logic to infer VM/O2/TQT even if evolution is missing for one day
      // If the last evolution was VM and it's less than 48h old, we assume still VM
      // unless there's a newer evolution saying otherwise or an extubation event.
      let isVm = !!state.is_vm;
      let isTqt = state.tipo_via_aerea === 'TQT' || !!state.tqt_ar_ambiente;
      let isVni = !!state.is_vni || (state.outro_disp && state.outro_disp.includes('VNI'));
      let isO2 = state.outro_disp && state.outro_disp !== 'Ar Ambiente' && !isVni;
      let o2Interface = isO2 ? state.outro_disp : undefined;

      // Refinement: If the patient was in VM in the morning and extubated in the afternoon,
      // they count as a VM-day (standard clinical practice: any part of the day in VM = VM day).
      const evosOnDay = pEvos.filter(e => 
        isWithinInterval(new Date(e.created_at), { start: dayStart, end: dayEnd })
      );
      
      if (evosOnDay.some(e => e.is_vm)) isVm = true;
      if (evosOnDay.some(e => e.tipo_via_aerea === 'TQT' || e.tqt_ar_ambiente)) isTqt = true;
      if (evosOnDay.some(e => e.is_vni || (e.outro_disp && e.outro_disp.includes('VNI')))) isVni = true;
      
      const o2Evo = evosOnDay.find(e => e.outro_disp && e.outro_disp !== 'Ar Ambiente' && !(e.is_vni || (e.outro_disp && e.outro_disp.includes('VNI'))));
      if (o2Evo) {
        isO2 = true;
        o2Interface = o2Evo.outro_disp;
      }

      // Calculate fraction of the day present
      const overlapStart = Math.max(start.getTime(), dayStart.getTime());
      const overlapEnd = Math.min(end.getTime(), dayEnd.getTime());
      const fraction = Math.max(0, (overlapEnd - overlapStart) / (24 * 60 * 60 * 1000));

      allPatientDays.push({
        date: day,
        admissionId: adm.id,
        patientName: adm.patient_name,
        bed: state.leito || adm.leito,
        isVm,
        isTqt,
        isO2,
        isVni,
        o2Interface,
        posto: state.posto || adm.posto,
        fraction
      });
    });
  });

  return allPatientDays;
};

/**
 * Aggregates patient days into monthly metrics.
 */
export const aggregateMonthlyMetrics = (patientDays: PatientDay[]): MonthlyMetrics => {
  const totalDays = patientDays.length;
  const vmDays = patientDays.filter(d => d.isVm).length;
  const o2Days = patientDays.filter(d => d.isO2).length;
  const vniDays = patientDays.filter(d => d.isVni).length;
  const tqtDays = patientDays.filter(d => d.isTqt).length;
  const tqtOutsideVmDays = patientDays.filter(d => d.isTqt && !d.isVm).length;

  // Unique days in the sample to calculate averages
  const uniqueDays = new Set(patientDays.map(d => format(d.date, 'yyyy-MM-dd'))).size || 1;

  // Use fractions for averages to avoid exceeding capacity due to turnover
  const sumFractions = patientDays.reduce((acc, d) => acc + d.fraction, 0);
  const sumVmFractions = patientDays.filter(d => d.isVm).reduce((acc, d) => acc + d.fraction, 0);
  const sumO2Fractions = patientDays.filter(d => d.isO2).reduce((acc, d) => acc + d.fraction, 0);
  const sumVniFractions = patientDays.filter(d => d.isVni).reduce((acc, d) => acc + d.fraction, 0);

  return {
    patientDays: totalDays,
    vmDays,
    o2Days,
    tqtDays,
    tqtOutsideVmDays,
    avgOccupancy: sumFractions / uniqueDays,
    avgVmPatients: sumVmFractions / uniqueDays,
    avgO2Patients: sumO2Fractions / uniqueDays,
    vmUtilizationRate: totalDays > 0 ? (vmDays / totalDays) * 100 : 0,
    o2UtilizationRate: totalDays > 0 ? (o2Days / totalDays) * 100 : 0,
    tqtIncidence: totalDays > 0 ? (tqtOutsideVmDays / totalDays) * 100 : 0,
    occupancyRate: 0, // Needs capacity context
    avgVm: sumVmFractions / uniqueDays,
    avgO2: sumO2Fractions / uniqueDays,
    avgVni: sumVniFractions / uniqueDays,
    totalPatientDays: totalDays,
    totalVmDays: vmDays,
    totalO2Days: o2Days,
    totalVniDays: vniDays,
    totalTqtOutsideVmDays: tqtOutsideVmDays,
    vniUtilizationRate: totalDays > 0 ? (vniDays / totalDays) * 100 : 0,
    tqtOutsideVmIncidence: totalDays > 0 ? (tqtOutsideVmDays / totalDays) * 100 : 0,
    avgTqtOutsideVm: uniqueDays > 0 ? tqtOutsideVmDays / uniqueDays : 0,
  };
};

/**
 * Calculates extubation success rate with better linking.
 */
export const calculateExtubationSuccess = (
  extubations: any[],
  failures: any[]
) => {
  const totalPlanned = extubations.filter(e => 
    ['Extubação a critério médico', 'Extubação', 'Fim de desmame ventilatório'].includes(e.motivo_fim_vm)
  ).length;
  
  const totalFailures = failures.length;
  
  // Note: In a perfect world, we'd link failures to specific extubations via ID.
  // Since we don't have that yet, we use the period totals but cap at 0.
  const successRate = totalPlanned > 0 
    ? Math.max(0, ((totalPlanned - totalFailures) / totalPlanned) * 100)
    : 0;
    
  return {
    totalPlanned,
    totalFailures,
    successRate: successRate.toFixed(1)
  };
};
