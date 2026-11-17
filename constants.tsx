import { ResourceItem } from './types';

export const METAS_MOTORAS = [
  'Manter ADM funcional',
  'Estimular sedestação ativa',
  'Fortalecimento muscular global',
  'Treino de Ortostatismo',
  'Marcha estacionária/assistida',
  'Transferência leito/poltrona',
  'Minimizar perdas de massa magra'
];

export const METAS_RESPIRATORIAS = [
  'Higiene brônquica/Clearance',
  'Otimizar reexpansão pulmonar',
  'Progressão de desmame ventilatório',
  'Manutenção de vias aéreas',
  'Sucesso no TRE',
  'Proteção alveolar (Vent. Gentil)',
  'Prevenção de PAV'
];

export const CONDUTAS_MOTORAS = [
  'Alongamento passivo/ativo',
  'Exercícios metabólicos',
  'Cinesioterapia motora',
  'Uso de cicloergômetro',
  'Posicionamento terapêutico',
  'Treino de equilíbrio de tronco'
];

export const CONDUTAS_RESPIRATORIAS = [
  'Manobra de higiene brônquica',
  'Ajuste de parâmetros em VM',
  'VNI (CPAP/BiPAP)',
  'Cough Assist / In-Exsufflator',
  'Aspirado Traqueal',
  'Manejo de TQT'
];

export const MAIN_TOOLS: ResourceItem[] = [
  {
    title: "Admissões",
    icon: "fas fa-procedures",
    url: "#",
    category: "todos",
    description: "Novos pacientes na unidade",
    theme: "green"
  },
  {
    title: "Monitorizações",
    icon: "fas fa-wave-square",
    url: "#",
    category: "todos",
    description: "Fichas de monitorização",
    theme: "green"
  },
  {
    title: "Indicadores Assistenciais",
    icon: "fas fa-chart-line",
    url: "#",
    category: "todos",
    description: "Fisioterapia UTI — Coleta e gestão diária",
    theme: "blue"
  },
  {
    title: "Controle de UTI",
    icon: "fas fa-list-ol",
    url: "https://docs.google.com/forms/d/e/1FAIpQLScZ-zbn6fA35I5rVpTVui6xS450Im3o3fOQRRfABREwIUe7GA/viewform?usp=sharing&ouid=113951154173052501199",
    category: "todos",
    description: "Indicadores e controle diário",
    theme: "blue"
  },
  {
    title: "Escala",
    icon: "fas fa-calendar-day",
    url: "#",
    category: "todos",
    description: "Escala médica e técnica",
    theme: "purple"
  },
  {
    title: "Pendências",
    icon: "fas fa-tasks",
    url: "#",
    category: "todos",
    description: "Gestão de tarefas da equipe",
    theme: "yellow"
  },
  {
    title: "Drive Equipe",
    icon: "fab fa-google-drive",
    url: "https://drive.google.com/drive/my-drive",
    category: "todos",
    description: "Arquivos compartilhados",
    theme: "blue"
  },
  {
    title: "Notificações",
    icon: "fas fa-exclamation-circle",
    url: "https://docs.google.com/forms/d/e/1FAIpQLSdz4eayobATZ9ruMiNeXLp8Zfh6l2tVu3nPJb81SrtW5bZ8OA/viewform",
    category: "todos",
    description: "Relatar intercorrências",
    theme: "pink"
  },
  {
    title: "Eventos Adv.",
    icon: "fas fa-shield-alt",
    url: "#",
    category: "todos",
    description: "Segurança do paciente",
    theme: "yellow"
  },
];

export const PROTOCOLS: ResourceItem[] = [
  {
    title: "Simulador de VM",
    icon: "fas fa-lungs",
    url: "#",
    category: "todos",
    description: "Simulador Gráfico de VM",
    theme: "blue"
  },
  {
    title: "Protocolos",
    icon: "fas fa-file-medical",
    url: "#",
    category: "todos",
    description: "Diretrizes Clínicas",
    theme: "green"
  },
  {
    title: "Calc. VM",
    icon: "fas fa-calculator",
    url: "#",
    category: "todos",
    description: "Cálculos ventilatórios",
    theme: "blue"
  },
  {
    title: "Estudos",
    icon: "fas fa-graduation-cap",
    url: "#",
    category: "todos",
    description: "Evidências e artigos",
    theme: "purple"
  },
  {
    title: "Bundle PAV",
    icon: "fas fa-check-double",
    url: "https://docs.google.com/forms/d/e/1FAIpQLSdXN4PgbH2mThlrTS7Jx4mwuyAjC8-FxN7up6l8EnhSgscIyQ/viewform?pli=1",
    category: "todos",
    description: "Checklist de prevenção",
    theme: "pink"
  },
];

export const QUICK_LINKS: ResourceItem[] = [
  {
    title: "Radiologia",
    icon: "fas fa-x-ray",
    url: "https://laudos.mobilemed.com.br/login",
    category: "todos",
    description: "Exames de imagem",
    theme: "green"
  },
  {
    title: "HACOR",
    icon: "fas fa-lungs",
    url: "#",
    category: "todos",
    description: "Escala preditiva VNI",
    theme: "purple"
  },
  {
    title: "Laboratório",
    icon: "fas fa-microscope",
    url: "https://neolabdiagnostico.com.br/",
    category: "todos",
    description: "Resultados laboratoriais",
    theme: "blue"
  },
];

export const EVOLUTION_LINKS: ResourceItem[] = [
  {
    title: "Evolução",
    icon: "fas fa-file-medical-alt",
    url: "#",
    category: "rotina",
    description: "Registro de evolução diária (Postos 1 a 6)",
    theme: "green"
  }
];

export const ATTENDANCE_LINKS: ResourceItem[] = [];

export const STATION_LINKS = [
  { name: "Posto 1", url: "#" },
  { name: "Posto 2", url: "#" },
  { name: "Posto 3", url: "#" },
  { name: "Posto 4", url: "#" },
  { name: "Posto 5", url: "#" },
  { name: "Posto 6", url: "#" },
];