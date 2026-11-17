import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export interface IndicatorsStoreData {
  units: any[];
  shifts: any[];
  auditLogs: any[];
  permissions: Record<string, any>;
}

const DEFAULT_UNITS = [
  {
    id: 'uti-adulto-geral',
    name: 'Unidade de Terapia Intensiva',
    bed_count: 60,
    census_reference_shift: 'Manhã',
    census_reference_hour: '08:00',
    census_consolidation_mode: 'daily_mean',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

const resolveStoreFilePath = (): string => {
  const localDir = path.join(process.cwd(), '.data');
  try {
    if (!fs.existsSync(localDir)) {
      fs.mkdirSync(localDir, { recursive: true });
    }
    const testPath = path.join(localDir, 'care_indicators_store.json');
    if (!fs.existsSync(testPath)) {
      fs.writeFileSync(
        testPath,
        JSON.stringify({ units: DEFAULT_UNITS, shifts: [], auditLogs: [], permissions: {} }, null, 2),
        'utf-8'
      );
    }
    return testPath;
  } catch {
    const tmpPath = path.join('/tmp', 'care_indicators_store.json');
    if (!fs.existsSync(tmpPath)) {
      fs.writeFileSync(
        tmpPath,
        JSON.stringify({ units: DEFAULT_UNITS, shifts: [], auditLogs: [], permissions: {} }, null, 2),
        'utf-8'
      );
    }
    return tmpPath;
  }
};

export const readStore = (): IndicatorsStoreData => {
  const filePath = resolveStoreFilePath();
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      units: Array.isArray(parsed.units) && parsed.units.length > 0 ? parsed.units : DEFAULT_UNITS,
      shifts: Array.isArray(parsed.shifts) ? parsed.shifts : [],
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
      permissions: parsed.permissions && typeof parsed.permissions === 'object' ? parsed.permissions : {},
    };
  } catch {
    return {
      units: DEFAULT_UNITS,
      shifts: [],
      auditLogs: [],
      permissions: {},
    };
  }
};

export const writeStore = (data: IndicatorsStoreData): void => {
  const filePath = resolveStoreFilePath();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
};

export const generateUuid = (): string => crypto.randomUUID();
