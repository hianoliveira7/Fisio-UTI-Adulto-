-- ============================================================================
-- MIGRAÇÃO SUPABASE: INDICADORES ASSISTENCIAIS — FISIOTERAPIA UTI
-- Execute este script no SQL Editor do projeto Supabase para habilitar
-- persistência relacional nativa com controle de unicidade e auditoria.
-- ============================================================================

-- 1. Postos da Unidade de Terapia Intensiva configuráveis (Posto 1 a 6)
CREATE TABLE IF NOT EXISTS public.icu_care_units (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  bed_range TEXT,
  bed_count INTEGER NOT NULL DEFAULT 10 CHECK (bed_count >= 0),
  census_reference_shift TEXT NOT NULL DEFAULT 'Manhã' CHECK (census_reference_shift IN ('Manhã', 'Noite')),
  census_reference_hour TEXT NOT NULL DEFAULT '08:00',
  census_consolidation_mode TEXT NOT NULL DEFAULT 'daily_mean' CHECK (census_consolidation_mode IN ('daily_mean', 'reference_shift')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.icu_care_units (id, name, bed_range, bed_count, census_reference_shift, census_reference_hour, census_consolidation_mode, is_active)
VALUES
  ('posto-1', 'Posto 1', 'Leitos 01 a 10', 10, 'Manhã', '08:00', 'daily_mean', true),
  ('posto-2', 'Posto 2', 'Leitos 11 a 20', 10, 'Manhã', '08:00', 'daily_mean', true),
  ('posto-3', 'Posto 3', 'Leitos 21 a 30', 10, 'Manhã', '08:00', 'daily_mean', true),
  ('posto-4', 'Posto 4', 'Leitos 31 a 40', 10, 'Manhã', '08:00', 'daily_mean', true),
  ('posto-5', 'Posto 5', 'Leitos 41 a 50', 10, 'Manhã', '08:00', 'daily_mean', true),
  ('posto-6', 'Posto 6', 'Leitos 51 a 60', 10, 'Manhã', '08:00', 'daily_mean', true)
ON CONFLICT (id) DO NOTHING;

-- 2. Permissões específicas do módulo de Indicadores (Fisioterapeuta / Coordenador / Administrador)
CREATE TABLE IF NOT EXISTS public.icu_indicator_permissions (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  indicator_role TEXT NOT NULL DEFAULT 'FISIOTERAPEUTA' CHECK (indicator_role IN ('FISIOTERAPEUTA', 'COORDENADOR', 'ADMINISTRADOR')),
  updated_by_id UUID,
  updated_by_name TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Registros quantitativos por plantão (sem dados pessoais de pacientes)
CREATE TABLE IF NOT EXISTS public.icu_indicator_shifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  professional_id UUID NOT NULL,
  professional_name TEXT NOT NULL,
  unit_id TEXT NOT NULL REFERENCES public.icu_care_units(id),
  unit_name TEXT NOT NULL,
  shift_date DATE NOT NULL,
  shift_type TEXT NOT NULL CHECK (shift_type IN ('Manhã', 'Noite')),
  status TEXT NOT NULL DEFAULT 'RASCUNHO' CHECK (status IN ('RASCUNHO', 'AGUARDANDO_VALIDACAO', 'APROVADO', 'DEVOLVIDO_CORRECAO')),

  -- Etapa 2: Censo Assistencial
  patients_hospitalized INTEGER CHECK (patients_hospitalized >= 0),
  patients_on_mv INTEGER CHECK (patients_on_mv >= 0),
  patients_intubated_tot INTEGER CHECK (patients_intubated_tot >= 0),
  patients_tracheostomized INTEGER CHECK (patients_tracheostomized >= 0),
  respiratory_conducts INTEGER CHECK (respiratory_conducts >= 0),
  patients_tqt_off_mv INTEGER CHECK (patients_tqt_off_mv >= 0),
  patients_oxygen_therapy INTEGER CHECK (patients_oxygen_therapy >= 0),
  patients_niv INTEGER CHECK (patients_niv >= 0),

  -- Etapa 3A: Acompanhamento do Desmame
  patients_weaning_eligible INTEGER CHECK (patients_weaning_eligible >= 0),
  patients_sbt_performed INTEGER CHECK (patients_sbt_performed >= 0),
  patients_sbt_failed INTEGER CHECK (patients_sbt_failed >= 0),

  -- Etapa 3B: Eventos Ventilatórios e Denominadores de Acompanhamento Concluído
  extubations_planned INTEGER CHECK (extubations_planned >= 0),
  extubations_medical_decision INTEGER CHECK (extubations_medical_decision >= 0),
  extubations_unplanned INTEGER CHECK (extubations_unplanned >= 0),
  reintubations_under_48h INTEGER CHECK (reintubations_under_48h >= 0),
  eligible_extubations_48h_completed INTEGER CHECK (eligible_extubations_48h_completed >= 0),
  extubations_48h_pending_followup INTEGER CHECK (extubations_48h_pending_followup >= 0),
  tqt_returned_mv_under_72h INTEGER CHECK (tqt_returned_mv_under_72h >= 0),
  tqt_weanings_72h_completed INTEGER CHECK (tqt_weanings_72h_completed >= 0),
  tqt_weanings_72h_pending_followup INTEGER CHECK (tqt_weanings_72h_pending_followup >= 0),

  -- Etapa 4: Mobilização e Funcionalidade
  mobilization_indicated INTEGER CHECK (mobilization_indicated >= 0),
  mobilized_out_of_bed INTEGER CHECK (mobilized_out_of_bed >= 0),
  sat_in_bed_above_45 INTEGER CHECK (sat_in_bed_above_45 >= 0),
  sat_in_armchair INTEGER CHECK (sat_in_armchair >= 0),
  ambulated INTEGER CHECK (ambulated >= 0),
  therapeutic_walk INTEGER CHECK (therapeutic_walk >= 0),
  resistance_or_cycle_exercises INTEGER CHECK (resistance_or_cycle_exercises >= 0),

  -- Fluxo de envio, validação e correção controlada
  submitted_at TIMESTAMPTZ,
  validated_at TIMESTAMPTZ,
  validated_by_id UUID,
  validated_by_name TEXT,
  return_justification TEXT,
  correction_requested_at TIMESTAMPTZ,
  correction_requested_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT uq_icu_indicator_shift UNIQUE (professional_id, unit_id, shift_date, shift_type)
);

-- Caso a tabela já exista de versão anterior, garante as novas colunas complementares:
ALTER TABLE public.icu_care_units ADD COLUMN IF NOT EXISTS bed_range TEXT;
ALTER TABLE public.icu_care_units ADD COLUMN IF NOT EXISTS census_reference_hour TEXT NOT NULL DEFAULT '08:00';
ALTER TABLE public.icu_care_units ADD COLUMN IF NOT EXISTS census_consolidation_mode TEXT NOT NULL DEFAULT 'daily_mean';
ALTER TABLE public.icu_indicator_shifts ADD COLUMN IF NOT EXISTS eligible_extubations_48h_completed INTEGER CHECK (eligible_extubations_48h_completed >= 0);
ALTER TABLE public.icu_indicator_shifts ADD COLUMN IF NOT EXISTS extubations_48h_pending_followup INTEGER CHECK (extubations_48h_pending_followup >= 0);
ALTER TABLE public.icu_indicator_shifts ADD COLUMN IF NOT EXISTS tqt_weanings_72h_completed INTEGER CHECK (tqt_weanings_72h_completed >= 0);
ALTER TABLE public.icu_indicator_shifts ADD COLUMN IF NOT EXISTS tqt_weanings_72h_pending_followup INTEGER CHECK (tqt_weanings_72h_pending_followup >= 0);

CREATE INDEX IF NOT EXISTS idx_icu_indicator_shifts_date ON public.icu_indicator_shifts(shift_date DESC);
CREATE INDEX IF NOT EXISTS idx_icu_indicator_shifts_status ON public.icu_indicator_shifts(status);
CREATE INDEX IF NOT EXISTS idx_icu_indicator_shifts_unit ON public.icu_indicator_shifts(unit_id);

-- 4. Trilha de Auditoria Imutável
CREATE TABLE IF NOT EXISTS public.icu_indicator_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shift_id UUID REFERENCES public.icu_indicator_shifts(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  actor_id UUID NOT NULL,
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  previous_status TEXT,
  new_status TEXT,
  details TEXT NOT NULL,
  justification TEXT,
  snapshot_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_icu_indicator_audit_shift ON public.icu_indicator_audit_logs(shift_id, created_at DESC);

-- 5. Políticas RLS
ALTER TABLE public.icu_care_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.icu_indicator_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.icu_indicator_shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.icu_indicator_audit_logs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'icu_care_units' AND policyname = 'Allow all authenticated icu_care_units') THEN
    CREATE POLICY "Allow all authenticated icu_care_units" ON public.icu_care_units FOR ALL USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'icu_indicator_permissions' AND policyname = 'Allow all authenticated icu_indicator_permissions') THEN
    CREATE POLICY "Allow all authenticated icu_indicator_permissions" ON public.icu_indicator_permissions FOR ALL USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'icu_indicator_shifts' AND policyname = 'Allow all authenticated icu_indicator_shifts') THEN
    CREATE POLICY "Allow all authenticated icu_indicator_shifts" ON public.icu_indicator_shifts FOR ALL USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'icu_indicator_audit_logs' AND policyname = 'Allow all authenticated icu_indicator_audit_logs') THEN
    CREATE POLICY "Allow all authenticated icu_indicator_audit_logs" ON public.icu_indicator_audit_logs FOR ALL USING (true) WITH CHECK (true);
  END IF;
END $$;
