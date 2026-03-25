export type AddonId =
  | "liveSync"
  | "studyPets"
  | "platformBridge"
  | "focusSprint"
  | "smartSnapshots"
  | "quickTemplates"
  | "sessionInsights"
  | "notionCompanion"
  | "obsidianToolkit"
  | "ankiExport";

export type AddonState = Record<AddonId, boolean>;

export const ADDON_IDS: AddonId[] = [
  "liveSync",
  "studyPets",
  "platformBridge",
  "focusSprint",
  "smartSnapshots",
  "quickTemplates",
  "sessionInsights",
  "notionCompanion",
  "obsidianToolkit",
  "ankiExport",
];

export const ADDON_CATALOG: Array<{
  id: AddonId;
  name: string;
  description: string;
  badge: string;
}> = [
  {
    id: "liveSync",
    name: "Edicao simultanea",
    description: "Sincroniza o documento em tempo real entre abas da mesma sessao.",
    badge: "COLLAB",
  },
  {
    id: "studyPets",
    name: "Pets de estudo",
    description: "Pet virtual que evolui com sua producao de palavras.",
    badge: "FUN",
  },
  {
    id: "platformBridge",
    name: "Bridge de plataformas",
    description: "Atalhos para Notion, Classroom, Coursera e Khan Academy.",
    badge: "SYNC",
  },
  {
    id: "focusSprint",
    name: "Focus Sprint",
    description: "Temporizador pomodoro para sprints de foco.",
    badge: "TIME",
  },
  {
    id: "smartSnapshots",
    name: "Smart Snapshots",
    description: "Salva versoes locais do documento para restauracao rapida.",
    badge: "SAFE",
  },
  {
    id: "quickTemplates",
    name: "Quick Templates",
    description: "Insere modelos de anotacao para aula, revisao e checklist.",
    badge: "WRITE",
  },
  {
    id: "sessionInsights",
    name: "Session Insights",
    description: "Mostra ritmo de escrita e produtividade da sessao em tempo real.",
    badge: "DATA",
  },
  {
    id: "notionCompanion",
    name: "Notion Companion",
    description: "Copia markdown para o clipboard e abre nova pagina no Notion.",
    badge: "NOTION",
  },
  {
    id: "obsidianToolkit",
    name: "Obsidian Toolkit",
    description: "Atalhos de wikilink e template daily note no estilo Obsidian.",
    badge: "OBSIDIAN",
  },
  {
    id: "ankiExport",
    name: "Anki Export",
    description: "Exporta pares Q/A em TSV para importacao no Anki.",
    badge: "ANKI",
  },
];

export const DEFAULT_ADDON_STATE: AddonState = {
  liveSync: true,
  studyPets: true,
  platformBridge: true,
  focusSprint: true,
  smartSnapshots: true,
  quickTemplates: true,
  sessionInsights: true,
  notionCompanion: true,
  obsidianToolkit: true,
  ankiExport: true,
};
