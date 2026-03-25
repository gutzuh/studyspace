export type TaskPriority = "baixa" | "media" | "alta";

export type StudyTask = {
  id: string;
  title: string;
  dueDate: string;
  category: string;
  priority: TaskPriority;
  completed: boolean;
};

export type ScheduleEvent = {
  id: string;
  title: string;
  date: string;
  time: string;
  type: "aula" | "prova" | "entrega";
};

export type StudyFile = {
  id: string;
  name: string;
  content: string;
  createdAt: string;
  updatedAt: string;
};

export type StudyFolder = {
  id: string;
  name: string;
  files: StudyFile[];
};

export type StudyWorkspace = {
  id: string;
  name: string;
  folders: StudyFolder[];
};

export type StudyWorkspaceGroup = {
  id: string;
  name: string;
  workspaces: StudyWorkspace[];
};

export type StudySelection = {
  groupId: string;
  workspaceId: string;
  folderId: string;
  fileId: string;
};

export type CloudWorkspaceState = {
  groups: StudyWorkspaceGroup[];
  events: ScheduleEvent[];
  selected: StudySelection;
  updatedAt: string;
};

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};