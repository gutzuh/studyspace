import { promises as fs } from "node:fs";
import path from "node:path";
import type { CloudWorkspaceState } from "@/types/study";

const STORAGE_FILE = process.env.STUDYSPACE_WORKSPACES_FILE || "workspaces.json";

const DEFAULT_CONTENT = `# Nova nota\n\nOrganize este arquivo dentro do seu grupo de trabalho.\n`;

let writeChain: Promise<void> = Promise.resolve();

type WorkspaceDatabase = Record<string, CloudWorkspaceState>;

function nowIso() {
  return new Date().toISOString();
}

function generateId(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`;
}

function buildDefaultState(): CloudWorkspaceState {
  const createdAt = nowIso();
  const groupId = generateId("group");
  const workspaceId = generateId("workspace");
  const folderId = generateId("folder");
  const fileId = generateId("file");

  return {
    groups: [
      {
        id: groupId,
        name: "Grupo Principal",
        workspaces: [
          {
            id: workspaceId,
            name: "Workspace Geral",
            folders: [
              {
                id: folderId,
                name: "Notas",
                files: [
                  {
                    id: fileId,
                    name: "boas-vindas.md",
                    content: DEFAULT_CONTENT,
                    createdAt,
                    updatedAt: createdAt,
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
    events: [
      {
        id: generateId("event"),
        title: "Revisao semanal",
        date: new Date(Date.now() + 86_400_000).toISOString().slice(0, 10),
        time: "19:00",
        type: "aula",
      },
    ],
    selected: {
      groupId,
      workspaceId,
      folderId,
      fileId,
    },
    updatedAt: createdAt,
  };
}

function isValidDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isValidTime(value: string): boolean {
  return /^\d{2}:\d{2}$/.test(value);
}

function normalizeState(state: CloudWorkspaceState): CloudWorkspaceState {
  const fallback = buildDefaultState();
  const now = nowIso();

  const groups = Array.isArray(state.groups)
    ? state.groups
        .map((group) => ({
          id: group.id || generateId("group"),
          name: (group.name || "Grupo").slice(0, 80),
          workspaces: Array.isArray(group.workspaces)
            ? group.workspaces.map((workspace) => ({
                id: workspace.id || generateId("workspace"),
                name: (workspace.name || "Workspace").slice(0, 80),
                folders: Array.isArray(workspace.folders)
                  ? workspace.folders.map((folder) => ({
                      id: folder.id || generateId("folder"),
                      name: (folder.name || "Pasta").slice(0, 80),
                      files: Array.isArray(folder.files)
                        ? folder.files.map((file) => ({
                            id: file.id || generateId("file"),
                            name: (file.name || "nota.md").slice(0, 120),
                            content: typeof file.content === "string" ? file.content : "",
                            createdAt: file.createdAt || now,
                            updatedAt: file.updatedAt || now,
                          }))
                        : [],
                    }))
                  : [],
              }))
            : [],
        }))
        .filter((group) => group.workspaces.length > 0)
    : [];

  if (groups.length === 0) {
    return fallback;
  }

  for (const group of groups) {
    for (const workspace of group.workspaces) {
      if (workspace.folders.length === 0) {
        workspace.folders.push({
          id: generateId("folder"),
          name: "Notas",
          files: [],
        });
      }

      for (const folder of workspace.folders) {
        if (folder.files.length === 0) {
          folder.files.push({
            id: generateId("file"),
            name: "nova-nota.md",
            content: "",
            createdAt: now,
            updatedAt: now,
          });
        }
      }
    }
  }

  const firstGroup = groups[0];
  const firstWorkspace = firstGroup.workspaces[0];
  const firstFolder = firstWorkspace.folders[0];
  const firstFile = firstFolder.files[0];

  const selected = state.selected || {
    groupId: firstGroup.id,
    workspaceId: firstWorkspace.id,
    folderId: firstFolder.id,
    fileId: firstFile.id,
  };

  const hasSelectedFile = groups.some((group) =>
    group.id === selected.groupId &&
    group.workspaces.some((workspace) =>
      workspace.id === selected.workspaceId &&
      workspace.folders.some(
        (folder) => folder.id === selected.folderId && folder.files.some((file) => file.id === selected.fileId),
      ),
    ),
  );

  const safeSelected = hasSelectedFile
    ? selected
    : {
        groupId: firstGroup.id,
        workspaceId: firstWorkspace.id,
        folderId: firstFolder.id,
        fileId: firstFile.id,
      };

  const events = Array.isArray(state.events)
    ? state.events
        .map((event) => ({
          id: event.id || generateId("event"),
          title: (event.title || "Evento").slice(0, 120),
          date: isValidDate(event.date) ? event.date : new Date().toISOString().slice(0, 10),
          time: isValidTime(event.time) ? event.time : "09:00",
          type: event.type === "aula" || event.type === "entrega" || event.type === "prova" ? event.type : "aula",
        }))
        .slice(0, 400)
    : [];

  return {
    groups,
    events,
    selected: safeSelected,
    updatedAt: now,
  };
}

async function ensureStorageFile() {
  const dir = path.join(process.cwd(), ".studyspace-data");
  await fs.mkdir(dir, { recursive: true });

  const filePath = path.join(dir, STORAGE_FILE);
  try {
    await fs.access(filePath);
  } catch {
    await fs.writeFile(filePath, JSON.stringify({}, null, 2), "utf-8");
  }

  return filePath;
}

async function readDatabase(): Promise<WorkspaceDatabase> {
  const filePath = await ensureStorageFile();
  const raw = await fs.readFile(filePath, "utf-8");

  try {
    const parsed = JSON.parse(raw) as WorkspaceDatabase;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

async function writeDatabase(next: WorkspaceDatabase) {
  const filePath = await ensureStorageFile();
  await fs.writeFile(filePath, JSON.stringify(next, null, 2), "utf-8");
}

export async function getUserWorkspaceState(userId: string): Promise<CloudWorkspaceState> {
  const db = await readDatabase();
  const current = db[userId];

  if (!current) {
    const created = buildDefaultState();
    db[userId] = created;
    await writeDatabase(db);
    return created;
  }

  const normalized = normalizeState(current);
  if (JSON.stringify(normalized) !== JSON.stringify(current)) {
    db[userId] = normalized;
    await writeDatabase(db);
  }

  return normalized;
}

export async function saveUserWorkspaceState(userId: string, nextState: CloudWorkspaceState): Promise<CloudWorkspaceState> {
  const normalized = normalizeState(nextState);

  writeChain = writeChain.then(async () => {
    const db = await readDatabase();
    db[userId] = normalized;
    await writeDatabase(db);
  });

  await writeChain;
  return normalized;
}
