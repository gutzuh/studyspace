"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AppHeader } from "@/components/app-header";
import { LeftSidebar } from "@/components/left-sidebar";
import { MarkdownWorkspace } from "@/components/markdown-workspace";
import { RightSidebar } from "@/components/right-sidebar";
import { SettingsModal } from "../components/settings-modal";
import { ADDON_IDS, DEFAULT_ADDON_STATE, type AddonId } from "@/lib/addons";
import {
  DEFAULT_LAYOUT_CONFIG,
  type LayoutConfig,
  type LayoutSlot,
  type WidgetId,
  WIDGET_IDS,
} from "@/lib/layout";
import { DEFAULT_THEME, type AppThemeId } from "@/lib/themes";
import type { CloudWorkspaceState, ScheduleEvent, StudySelection, StudyWorkspaceGroup } from "@/types/study";

const SETTINGS_STORAGE_KEY = "studyspace-settings-v1";
const SETTINGS_USER_ID_KEY = "studyspace-user-id";

const INITIAL_GROUPS: StudyWorkspaceGroup[] = [
  {
    id: "group-default",
    name: "Meu Grupo",
    workspaces: [
      {
        id: "workspace-default",
        name: "Workspace Principal",
        folders: [
          {
            id: "folder-default",
            name: "Anotacoes",
            files: [
              {
                id: "file-default",
                name: "inicio.md",
                content: "# Inicio\n\nBem-vindo ao Studyspace.",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              },
            ],
          },
        ],
      },
    ],
  },
];

const INITIAL_SELECTION: StudySelection = {
  groupId: "group-default",
  workspaceId: "workspace-default",
  folderId: "folder-default",
  fileId: "file-default",
};

function generateId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function inferEventType(title: string): ScheduleEvent["type"] {
  const lowered = title.toLowerCase();
  if (lowered.includes("prova") || lowered.includes("exam")) {
    return "prova";
  }
  if (lowered.includes("entrega") || lowered.includes("deadline") || lowered.includes("prazo")) {
    return "entrega";
  }
  return "aula";
}

function extractEventsFromText(content: string, fileId: string, fileName: string): ScheduleEvent[] {
  const lines = content.split("\n").map((line) => line.trim()).filter(Boolean);
  const events: ScheduleEvent[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].replace(/^[-*]\s*(\[[ xX]\]\s*)?/, "");

    const isoWithSeparator = line.match(/(\d{4}-\d{2}-\d{2})(?:\s+(\d{2}:\d{2}))?\s*[-:–—]\s*(.+)$/);
    if (isoWithSeparator) {
      const [, date, time, rawTitle] = isoWithSeparator;
      const title = rawTitle.trim();
      if (title.length >= 3) {
        events.push({
          id: `fileevt-${fileId}-${index}`,
          date,
          time: time || "09:00",
          title: `${title} (${fileName})`,
          type: inferEventType(title),
        });
      }
      continue;
    }

    const brWithSeparator = line.match(/(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}:\d{2}))?\s*[-:–—]\s*(.+)$/);
    if (brWithSeparator) {
      const [, dd, mm, yyyy, time, rawTitle] = brWithSeparator;
      const title = rawTitle.trim();
      if (title.length >= 3) {
        events.push({
          id: `fileevt-${fileId}-${index}`,
          date: `${yyyy}-${mm}-${dd}`,
          time: time || "09:00",
          title: `${title} (${fileName})`,
          type: inferEventType(title),
        });
      }
    }
  }

  return events;
}

function getStoredSettings(): {
  addonState: typeof DEFAULT_ADDON_STATE;
  layoutConfig: LayoutConfig;
} {
  if (typeof window === "undefined") {
    return {
      addonState: DEFAULT_ADDON_STATE,
      layoutConfig: DEFAULT_LAYOUT_CONFIG,
    };
  }

  try {
    const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!saved) {
      return {
        addonState: DEFAULT_ADDON_STATE,
        layoutConfig: DEFAULT_LAYOUT_CONFIG,
      };
    }

    const parsed = JSON.parse(saved) as {
      addonState?: typeof DEFAULT_ADDON_STATE;
      layoutConfig?: LayoutConfig;
    };

    const normalizedAddons = ADDON_IDS.reduce((accumulator, id) => {
      accumulator[id] = parsed.addonState?.[id] ?? DEFAULT_ADDON_STATE[id];
      return accumulator;
    }, {} as typeof DEFAULT_ADDON_STATE);

    const normalizedLayout = WIDGET_IDS.reduce((accumulator, id) => {
      accumulator[id] = {
        ...DEFAULT_LAYOUT_CONFIG[id],
        ...(parsed.layoutConfig?.[id] || {}),
      };
      return accumulator;
    }, {} as LayoutConfig);

    return {
      addonState: normalizedAddons,
      layoutConfig: normalizedLayout,
    };
  } catch {
    return {
      addonState: DEFAULT_ADDON_STATE,
      layoutConfig: DEFAULT_LAYOUT_CONFIG,
    };
  }
}

export default function HomePage() {
  const stored = useMemo(() => getStoredSettings(), []);
  const [deepWork, setDeepWork] = useState(false);
  const [theme, setTheme] = useState<AppThemeId>(DEFAULT_THEME);
  const [addonState, setAddonState] = useState(stored.addonState);
  const [wordCount, setWordCount] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [layoutConfig, setLayoutConfig] = useState<LayoutConfig>(stored.layoutConfig);
  const [layoutEditMode, setLayoutEditMode] = useState(false);
  const [draggedWidgetId, setDraggedWidgetId] = useState<WidgetId | null>(null);
  const [groups, setGroups] = useState<StudyWorkspaceGroup[]>(INITIAL_GROUPS);
  const [selected, setSelected] = useState<StudySelection>(INITIAL_SELECTION);
  const [events, setEvents] = useState<ScheduleEvent[]>([]);
  const [userId, setUserId] = useState("guest-studyspace");
  const [cloudReady, setCloudReady] = useState(false);
  const [cloudFeedback, setCloudFeedback] = useState("");
  const syncTimerRef = useRef<number | null>(null);

  const activeFile = useMemo(() => {
    const group = groups.find((item) => item.id === selected.groupId);
    const workspace = group?.workspaces.find((item) => item.id === selected.workspaceId);
    const folder = workspace?.folders.find((item) => item.id === selected.folderId);
    return folder?.files.find((item) => item.id === selected.fileId) || null;
  }, [groups, selected]);

  const fileDetectedEvents = useMemo(() => {
    const detected: ScheduleEvent[] = [];

    for (const group of groups) {
      for (const workspace of group.workspaces) {
        for (const folder of workspace.folders) {
          for (const file of folder.files) {
            if (!file.content.trim()) {
              continue;
            }
            detected.push(...extractEventsFromText(file.content, file.id, file.name));
          }
        }
      }
    }

    return detected;
  }, [groups]);

  const calendarEvents = useMemo(() => {
    const merged = [...events, ...fileDetectedEvents];
    const seen = new Set<string>();

    return merged.filter((event) => {
      const key = `${event.date}|${event.time}|${event.title}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }, [events, fileDetectedEvents]);

  useEffect(() => {
    const savedUserId = window.localStorage.getItem(SETTINGS_USER_ID_KEY);
    if (savedUserId) {
      setUserId(savedUserId);
      return;
    }

    const generated = `guest-${crypto.randomUUID().slice(0, 8)}`;
    window.localStorage.setItem(SETTINGS_USER_ID_KEY, generated);
    setUserId(generated);
  }, []);

  useEffect(() => {
    if (!userId) return;

    let mounted = true;

    async function loadCloudState() {
      try {
        const response = await fetch("/api/workspaces", {
          method: "GET",
          headers: {
            Authorization: `Bearer ${userId}`,
          },
        });

        const data = (await response.json()) as { state?: CloudWorkspaceState; error?: string };
        if (!response.ok || !data.state) {
          throw new Error(data.error || "Falha ao carregar dados da nuvem.");
        }

        if (!mounted) return;

        setGroups(data.state.groups);
        setSelected(data.state.selected);
        setEvents(data.state.events);
        setCloudFeedback("Dados carregados da nuvem.");
        setCloudReady(true);
      } catch {
        if (mounted) {
          setCloudFeedback("Sem conexao com a nuvem. Usando estado local.");
          setCloudReady(true);
        }
      }
    }

    void loadCloudState();

    return () => {
      mounted = false;
    };
  }, [userId]);

  useEffect(() => {
    if (!userId || !cloudReady) return;

    if (syncTimerRef.current) {
      window.clearTimeout(syncTimerRef.current);
    }

    const nextState: CloudWorkspaceState = {
      groups,
      selected,
      events,
      updatedAt: new Date().toISOString(),
    };

    syncTimerRef.current = window.setTimeout(async () => {
      try {
        const response = await fetch("/api/workspaces", {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${userId}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ state: nextState }),
        });

        if (!response.ok) {
          setCloudFeedback("Falha ao salvar na nuvem. Tentando novamente nos proximos updates.");
          return;
        }

        setCloudFeedback("Sincronizado na nuvem.");
      } catch {
        setCloudFeedback("Erro de rede ao sincronizar com a nuvem.");
      }
    }, 600);

    return () => {
      if (syncTimerRef.current) {
        window.clearTimeout(syncTimerRef.current);
      }
    };
  }, [cloudReady, events, groups, selected, userId]);

  useEffect(() => {
    localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({
        addonState,
        layoutConfig,
      }),
    );
  }, [addonState, layoutConfig]);

  function toggleAddon(id: AddonId) {
    setAddonState((current) => ({ ...current, [id]: !current[id] }));
  }

  function toggleWidgetVisibility(id: WidgetId) {
    setLayoutConfig((current) => ({
      ...current,
      [id]: { ...current[id], visible: !current[id].visible },
    }));
  }

  function dropWidget(draggedId: WidgetId, targetId: WidgetId | null, targetSlot: LayoutSlot) {
    setLayoutConfig((current) => {
      const dragged = current[draggedId];
      if (!dragged) return current;

      const next: LayoutConfig = {
        ...current,
        [draggedId]: { ...dragged, slot: targetSlot },
      };

      const targetSlotIds = WIDGET_IDS
        .filter((id) => id !== draggedId && next[id].slot === targetSlot)
        .sort((a, b) => next[a].order - next[b].order);

      let insertIndex = targetSlotIds.length;
      if (targetId) {
        const index = targetSlotIds.indexOf(targetId);
        if (index >= 0) {
          insertIndex = index;
        }
      }

      const reorderedTarget = [
        ...targetSlotIds.slice(0, insertIndex),
        draggedId,
        ...targetSlotIds.slice(insertIndex),
      ];

      reorderedTarget.forEach((id, index) => {
        next[id] = { ...next[id], order: index + 1 };
      });

      if (dragged.slot !== targetSlot) {
        const originIds = WIDGET_IDS
          .filter((id) => next[id].slot === dragged.slot)
          .sort((a, b) => next[a].order - next[b].order);

        originIds.forEach((id, index) => {
          next[id] = { ...next[id], order: index + 1 };
        });
      }

      return next;
    });
  }

  const orderedWidgets = useMemo(
    () => WIDGET_IDS.sort((a, b) => layoutConfig[a].order - layoutConfig[b].order),
    [layoutConfig],
  );

  function renderWidget(widgetId: WidgetId) {
    if (widgetId === "leftSidebar") {
      return (
        <LeftSidebar
          key={widgetId}
          addonState={addonState}
          groups={groups}
          selected={selected}
          onSelectFile={setSelected}
          onCreateGroup={() => {
            const nextGroupId = generateId("group");
            const nextWorkspaceId = generateId("workspace");
            const nextFolderId = generateId("folder");
            const nextFileId = generateId("file");
            const now = new Date().toISOString();

            setGroups((current) => [
              ...current,
              {
                id: nextGroupId,
                name: `Grupo ${current.length + 1}`,
                workspaces: [
                  {
                    id: nextWorkspaceId,
                    name: "Workspace",
                    folders: [
                      {
                        id: nextFolderId,
                        name: "Nova Pasta",
                        files: [
                          {
                            id: nextFileId,
                            name: "novo-arquivo.md",
                            content: "",
                            createdAt: now,
                            updatedAt: now,
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ]);

            setSelected({
              groupId: nextGroupId,
              workspaceId: nextWorkspaceId,
              folderId: nextFolderId,
              fileId: nextFileId,
            });
          }}
          onCreateWorkspace={() => {
            const group = groups.find((item) => item.id === selected.groupId) || groups[0];
            if (!group) return;

            const nextWorkspaceId = generateId("workspace");
            const nextFolderId = generateId("folder");
            const nextFileId = generateId("file");
            const now = new Date().toISOString();

            setGroups((current) =>
              current.map((item) =>
                item.id !== group.id
                  ? item
                  : {
                      ...item,
                      workspaces: [
                        ...item.workspaces,
                        {
                          id: nextWorkspaceId,
                          name: `Workspace ${item.workspaces.length + 1}`,
                          folders: [
                            {
                              id: nextFolderId,
                              name: "Nova Pasta",
                              files: [
                                {
                                  id: nextFileId,
                                  name: "novo-arquivo.md",
                                  content: "",
                                  createdAt: now,
                                  updatedAt: now,
                                },
                              ],
                            },
                          ],
                        },
                      ],
                    },
              ),
            );

            setSelected({
              groupId: group.id,
              workspaceId: nextWorkspaceId,
              folderId: nextFolderId,
              fileId: nextFileId,
            });
          }}
          onCreateFolder={() => {
            const group = groups.find((item) => item.id === selected.groupId) || groups[0];
            const workspace =
              group?.workspaces.find((item) => item.id === selected.workspaceId) ||
              group?.workspaces[0];
            if (!group || !workspace) return;

            const nextFolderId = generateId("folder");
            const nextFileId = generateId("file");
            const now = new Date().toISOString();

            setGroups((current) =>
              current.map((groupItem) =>
                groupItem.id !== group.id
                  ? groupItem
                  : {
                      ...groupItem,
                      workspaces: groupItem.workspaces.map((workspaceItem) =>
                        workspaceItem.id !== workspace.id
                          ? workspaceItem
                          : {
                              ...workspaceItem,
                              folders: [
                                ...workspaceItem.folders,
                                {
                                  id: nextFolderId,
                                  name: `Pasta ${workspaceItem.folders.length + 1}`,
                                  files: [
                                    {
                                      id: nextFileId,
                                      name: "novo-arquivo.md",
                                      content: "",
                                      createdAt: now,
                                      updatedAt: now,
                                    },
                                  ],
                                },
                              ],
                            },
                      ),
                    },
              ),
            );

            setSelected({
              groupId: group.id,
              workspaceId: workspace.id,
              folderId: nextFolderId,
              fileId: nextFileId,
            });
          }}
          onCreateFile={() => {
            const group = groups.find((item) => item.id === selected.groupId) || groups[0];
            const workspace =
              group?.workspaces.find((item) => item.id === selected.workspaceId) ||
              group?.workspaces[0];
            const folder =
              workspace?.folders.find((item) => item.id === selected.folderId) ||
              workspace?.folders[0];
            if (!group || !workspace || !folder) return;

            const nextFileId = generateId("file");
            const now = new Date().toISOString();

            setGroups((current) =>
              current.map((groupItem) =>
                groupItem.id !== group.id
                  ? groupItem
                  : {
                      ...groupItem,
                      workspaces: groupItem.workspaces.map((workspaceItem) =>
                        workspaceItem.id !== workspace.id
                          ? workspaceItem
                          : {
                              ...workspaceItem,
                              folders: workspaceItem.folders.map((folderItem) =>
                                folderItem.id !== folder.id
                                  ? folderItem
                                  : {
                                      ...folderItem,
                                      files: [
                                        ...folderItem.files,
                                        {
                                          id: nextFileId,
                                          name: `arquivo-${folderItem.files.length + 1}.md`,
                                          content: "",
                                          createdAt: now,
                                          updatedAt: now,
                                        },
                                      ],
                                    },
                              ),
                            },
                      ),
                    },
              ),
            );

            setSelected({
              groupId: group.id,
              workspaceId: workspace.id,
              folderId: folder.id,
              fileId: nextFileId,
            });
          }}
        />
      );
    }

    return (
      <RightSidebar
        key={widgetId}
        addonState={addonState}
        wordCount={wordCount}
        events={calendarEvents}
        onCreateEvent={(event) => {
          setEvents((current) => [
            ...current,
            {
              ...event,
              id: generateId("event"),
            },
          ]);
        }}
      />
    );
  }

  const leftWidgetIds = orderedWidgets.filter(
    (id) => layoutConfig[id].slot === "left" && (layoutEditMode || layoutConfig[id].visible),
  );
  const rightWidgetIds = orderedWidgets.filter(
    (id) => layoutConfig[id].slot === "right" && (layoutEditMode || layoutConfig[id].visible),
  );
  const bottomWidgetIds = orderedWidgets.filter(
    (id) => layoutConfig[id].slot === "bottom" && (layoutEditMode || layoutConfig[id].visible),
  );

  function renderEditableWidget(widgetId: WidgetId) {
    const visible = layoutConfig[widgetId].visible;

    return (
      <article
        key={widgetId}
        draggable={layoutEditMode}
        onDragStart={() => setDraggedWidgetId(widgetId)}
        onDragEnd={() => setDraggedWidgetId(null)}
        onDragOver={(event) => {
          if (layoutEditMode) {
            event.preventDefault();
          }
        }}
        onDrop={() => {
          if (layoutEditMode && draggedWidgetId) {
            dropWidget(draggedWidgetId, widgetId, layoutConfig[widgetId].slot);
          }
          setDraggedWidgetId(null);
        }}
        className={layoutEditMode ? "rounded-lg border border-dashed border-[var(--surface-border)] p-1" : ""}
      >
        {layoutEditMode && (
          <div className="mb-1 flex items-center justify-between rounded-md border border-[var(--surface-border)] bg-[var(--surface)] px-2 py-1">
            <span className="text-[11px] font-semibold text-[var(--text-soft)]">
              {widgetId === "leftSidebar" ? "Painel Workspace" : "Painel Utilitarios"}
            </span>
            <button
              type="button"
              onClick={() => toggleWidgetVisibility(widgetId)}
              className="btn-ghost rounded-md px-2 py-0.5 text-[10px]"
            >
              {visible ? "Visivel" : "Oculto"}
            </button>
          </div>
        )}
        {visible || layoutEditMode ? renderWidget(widgetId) : null}
      </article>
    );
  }

  function renderSlot(
    slot: LayoutSlot,
    widgetIds: WidgetId[],
    className: string,
    label: string,
  ) {
    return (
      <div
        className={className}
        onDragOver={(event) => {
          if (layoutEditMode) {
            event.preventDefault();
          }
        }}
        onDrop={() => {
          if (layoutEditMode && draggedWidgetId) {
            dropWidget(draggedWidgetId, null, slot);
          }
          setDraggedWidgetId(null);
        }}
      >
        {layoutEditMode && (
          <div className="mb-2 rounded-md border border-dashed border-[var(--surface-border)] px-2 py-1 text-[10px] uppercase tracking-widest text-[var(--text-soft)]">
            {label}
          </div>
        )}
        {widgetIds.map((widgetId) => renderEditableWidget(widgetId))}
      </div>
    );
  }

  return (
    <div
      data-theme={theme}
      className={`app-shell min-h-screen bg-[var(--background)] transition-colors duration-300`}
    >
      <div className="flex w-full flex-1 flex-col">
        <AppHeader
          onOpenSettings={() => setSettingsOpen(true)}
          layoutEditMode={layoutEditMode}
          onToggleLayoutEdit={() => {
            setLayoutEditMode((current) => {
              const next = !current;
              if (next) {
                setDeepWork(false);
              }
              return next;
            });
          }}
        />

        <main className={deepWork ? "flex flex-1 flex-col" : "obsidian-layout"}>
          {!deepWork && (
            <aside className="surface flex flex-col items-center gap-1 p-1.5">
              {[
                { key: "files", label: "F" },
                { key: "search", label: "S" },
                { key: "graph", label: "G" },
                { key: "tags", label: "#" },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className="btn-ghost flex h-7 w-7 items-center justify-center rounded-md text-[11px]"
                  title={item.key}
                >
                  {item.label}
                </button>
              ))}
            </aside>
          )}
          {!deepWork && renderSlot("left", leftWidgetIds, "flex flex-col gap-3", "Coluna esquerda")}
          <MarkdownWorkspace
            deepWork={deepWork}
            addonState={addonState}
            onWordCountChange={setWordCount}
            activeFileId={activeFile?.id || ""}
            activeFileName={activeFile?.name || "nota.md"}
            initialMarkdown={activeFile?.content || ""}
            onMarkdownChange={(next) => {
              if (!activeFile) {
                return;
              }

              setGroups((current) =>
                current.map((group) => ({
                  ...group,
                  workspaces: group.workspaces.map((workspace) => ({
                    ...workspace,
                    folders: workspace.folders.map((folder) => ({
                      ...folder,
                      files: folder.files.map((file) =>
                        file.id === activeFile.id
                          ? { ...file, content: next, updatedAt: new Date().toISOString() }
                          : file,
                      ),
                    })),
                  })),
                })),
              );
            }}
            userId={userId}
          />
          {!deepWork && renderSlot("right", rightWidgetIds, "flex flex-col gap-3", "Coluna direita")}
        </main>

        {!deepWork && (layoutEditMode || bottomWidgetIds.length > 0) && (
          <section className="mt-6">{renderSlot("bottom", bottomWidgetIds, "flex flex-col gap-3", "Area inferior")}</section>
        )}

        <SettingsModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          theme={theme}
          onThemeChange={setTheme}
          deepWork={deepWork}
          onToggleDeepWork={() => setDeepWork((current) => !current)}
          addonState={addonState}
          onToggleAddon={toggleAddon}
        />

        {cloudFeedback && (
          <p className="mt-3 text-center text-[11px] text-[var(--text-soft)]">
            {cloudFeedback} • usuario {userId}
          </p>
        )}

        <footer className="mt-2 px-2 py-1 text-[11px] text-[var(--text-soft)]">
          Status: online
        </footer>
      </div>
    </div>
  );
}
