import type {
  AddonManifest,
  UsageEvent,
  UserAddonInstall,
  UserProviderKeyRecord,
} from "@/lib/backend/types";

type RateLimitBucket = {
  count: number;
  windowStart: number;
};

type BackendState = {
  userKeys: Map<string, Map<string, UserProviderKeyRecord>>;
  userAddons: Map<string, Map<string, UserAddonInstall>>;
  usageEvents: UsageEvent[];
  rateLimitBuckets: Map<string, RateLimitBucket>;
  addonCatalog: AddonManifest[];
};

const DEFAULT_ADDON_CATALOG: AddonManifest[] = [
  {
    id: "addon-summary-pro",
    slug: "summary-pro",
    name: "Summary Pro",
    description: "Resumo com estrutura academica e pontos de revisao.",
    version: "1.0.0",
    capabilities: ["ai:beforeRequest", "ai:afterResponse"],
  },
  {
    id: "addon-flashcards-kit",
    slug: "flashcards-kit",
    name: "Flashcards Kit",
    description: "Gera lotes de flashcards com dificuldade progressiva.",
    version: "1.0.0",
    capabilities: ["ai:afterResponse", "markdown:afterWrite"],
  },
  {
    id: "addon-schedule-planner",
    slug: "schedule-planner",
    name: "Schedule Planner",
    description: "Sugere cronogramas semanais com base nas tarefas.",
    version: "1.0.0",
    capabilities: ["task:onCreate", "schedule:onGenerate"],
  },
  {
    id: "addon-notion-companion",
    slug: "notion-companion",
    name: "Notion Companion",
    description: "Exporta conteudo para fluxo de notas e documentacao no Notion.",
    version: "1.0.0",
    capabilities: ["markdown:export", "integration:notion"],
  },
  {
    id: "addon-obsidian-toolkit",
    slug: "obsidian-toolkit",
    name: "Obsidian Toolkit",
    description: "Recursos de wikilinks e notas diarias inspirados no Obsidian.",
    version: "1.0.0",
    capabilities: ["markdown:afterWrite", "editor:helpers"],
  },
  {
    id: "addon-anki-export",
    slug: "anki-export",
    name: "Anki Export",
    description: "Gera arquivo TSV de flashcards para importacao no Anki.",
    version: "1.0.0",
    capabilities: ["markdown:export", "study:flashcards"],
  },
];

declare global {
  var __studyspaceBackendState: BackendState | undefined;
}

export function getBackendState(): BackendState {
  if (!globalThis.__studyspaceBackendState) {
    globalThis.__studyspaceBackendState = {
      userKeys: new Map(),
      userAddons: new Map(),
      usageEvents: [],
      rateLimitBuckets: new Map(),
      addonCatalog: DEFAULT_ADDON_CATALOG,
    };
  }

  return globalThis.__studyspaceBackendState;
}
