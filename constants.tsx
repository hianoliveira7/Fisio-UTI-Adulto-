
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
    title: "Censo Diário",
    icon: "fas fa-clipboard-check",
    url: "https://docs.google.com/forms/d/e/1FAIpQLSeQlqZqFsLoksYc_xE9Zaa0s2eMVyf6axR8UTuiz6ssbFRw1g/viewform?hr_submission=ChkIj7SU9f0TEhAIzPDO8rAYEgcIxOiR8t0SEAE",
    category: "todos",
    description: "Registro oficial de pacientes",
    theme: "blue"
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
    url: "#",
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
    url: "#",
    category: "todos",
    description: "Checklist de prevenção",
    theme: "pink"
  },
];

export const QUICK_LINKS: ResourceItem[] = [
  {
    title: "Sistema IS",
    icon: "fas fa-desktop",
    url: "https://app.redeis.com.br/neo/IS/#/",
    category: "todos",
    description: "Prontuário eletrônico",
    theme: "blue"
  },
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
    description: "Registro de evolução diária (Postos 1 a 5)",
    theme: "green"
  }
];

export const ATTENDANCE_LINKS: ResourceItem[] = [
  {
    title: "Controle UTI",
    icon: "fas fa-list-ol",
    url: "#",
    category: "controle",
    description: "Checklist Assistencial",
    theme: "blue"
  }
];

export const STATION_LINKS = [
  { name: "Posto 1", url: "#" },
  { name: "Posto 2", url: "#" },
  { name: "Posto 3", url: "#" },
  { name: "Posto 4", url: "#" },
  { name: "Posto 5", url: "#" },
];
