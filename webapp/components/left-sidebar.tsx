"use client";

import { type Dispatch, useMemo, useState } from "react";
import { ADDON_CATALOG, type AddonState } from "@/lib/addons";
import type { StudySelection, StudyWorkspaceGroup } from "@/types/study";

type Props = {
  addonState: AddonState;
  groups: StudyWorkspaceGroup[];
  selected: StudySelection;
  onSelectFile: (next: StudySelection) => void;
  onCreateGroup: () => void;
  onCreateWorkspace: () => void;
  onCreateFolder: () => void;
  onCreateFile: () => void;
};

export function LeftSidebar({
  addonState,
  groups,
  selected,
  onSelectFile,
  onCreateGroup,
  onCreateWorkspace,
  onCreateFolder,
  onCreateFile,
}: Props) {
  const activeAddons = ADDON_CATALOG.filter((addon) => addonState[addon.id]);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => new Set([selected.groupId]));
  const [expandedWorkspaces, setExpandedWorkspaces] = useState<Set<string>>(
    () => new Set([selected.workspaceId]),
  );
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(() => new Set([selected.folderId]));

  const selectedPath = useMemo(
    () => ({
      group: selected.groupId,
      workspace: selected.workspaceId,
      folder: selected.folderId,
      file: selected.fileId,
    }),
    [selected],
  );

  const totalFiles = groups.reduce(
    (accumulator, group) =>
      accumulator +
      group.workspaces.reduce(
        (workspaceTotal, workspace) =>
          workspaceTotal + workspace.folders.reduce((folderTotal, folder) => folderTotal + folder.files.length, 0),
        0,
      ),
    0,
  );

  function toggleSetItem(
    setter: Dispatch<React.SetStateAction<Set<string>>>,
    id: string,
  ) {
    setter((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  return (
    <aside className="obsidian-left panel p-2.5">
      <div className="mb-3 flex items-center justify-between">
        <p className="mono text-[11px] uppercase tracking-widest text-[var(--text-soft)]">Arquivos</p>
        <div className="flex gap-1">
          <button type="button" onClick={onCreateFolder} className="btn-ghost rounded-md px-2 py-1 text-[10px]">
            + Pasta
          </button>
          <button type="button" onClick={onCreateFile} className="btn-ghost rounded-md px-2 py-1 text-[10px]">
            + Arquivo
          </button>
        </div>
      </div>

      <div className="surface mb-2 rounded-md p-2">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-semibold text-[var(--foreground)]">Explorer</p>
          <span className="mono text-[10px] text-[var(--text-soft)]">{totalFiles} arquivo(s)</span>
        </div>

        <div className="mb-2 flex gap-1">
          <button type="button" onClick={onCreateGroup} className="btn-ghost rounded-md px-2 py-1 text-[10px]">
            + Grupo
          </button>
          <button
            type="button"
            onClick={onCreateWorkspace}
            className="btn-ghost rounded-md px-2 py-1 text-[10px]"
          >
            + Workspace
          </button>
        </div>

        <ul className="space-y-0.5 text-xs">
          {groups.map((group) => {
            const groupOpen = expandedGroups.has(group.id);

            return (
              <li key={group.id}>
                <button
                  type="button"
                  onClick={() => toggleSetItem(setExpandedGroups, group.id)}
                  className="flex w-full items-center gap-1 rounded px-1.5 py-1 text-left text-[var(--text-soft)] hover:bg-[var(--surface)]"
                >
                  <span className="w-3 text-[10px]">{groupOpen ? "▾" : "▸"}</span>
                  <span className="font-medium">{group.name}</span>
                </button>

                {groupOpen && (
                  <ul className="pl-3">
                    {group.workspaces.map((workspace) => {
                      const workspaceOpen = expandedWorkspaces.has(workspace.id);

                      return (
                        <li key={workspace.id}>
                          <button
                            type="button"
                            onClick={() => toggleSetItem(setExpandedWorkspaces, workspace.id)}
                            className="flex w-full items-center gap-1 rounded px-1.5 py-1 text-left text-[var(--text-soft)] hover:bg-[var(--surface)]"
                          >
                            <span className="w-3 text-[10px]">{workspaceOpen ? "▾" : "▸"}</span>
                            <span>{workspace.name}</span>
                          </button>

                          {workspaceOpen && (
                            <ul className="pl-3">
                              {workspace.folders.map((folder) => {
                                const folderOpen = expandedFolders.has(folder.id);

                                return (
                                  <li key={folder.id}>
                                    <button
                                      type="button"
                                      onClick={() => toggleSetItem(setExpandedFolders, folder.id)}
                                      className="flex w-full items-center gap-1 rounded px-1.5 py-1 text-left text-[var(--text-soft)] hover:bg-[var(--surface)]"
                                    >
                                      <span className="w-3 text-[10px]">{folderOpen ? "▾" : "▸"}</span>
                                      <span>{folder.name}</span>
                                    </button>

                                    {folderOpen && (
                                      <ul className="pl-4">
                                        {folder.files.map((file) => {
                                          const isSelected =
                                            selectedPath.group === group.id &&
                                            selectedPath.workspace === workspace.id &&
                                            selectedPath.folder === folder.id &&
                                            selectedPath.file === file.id;

                                          return (
                                            <li key={file.id}>
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  onSelectFile({
                                                    groupId: group.id,
                                                    workspaceId: workspace.id,
                                                    folderId: folder.id,
                                                    fileId: file.id,
                                                  })
                                                }
                                                className={`w-full rounded px-1.5 py-1 text-left ${
                                                  isSelected
                                                    ? "bg-[var(--surface-border)] text-[var(--foreground)]"
                                                    : "text-[var(--text-soft)] hover:bg-[var(--surface)]"
                                                }`}
                                              >
                                                {file.name}
                                              </button>
                                            </li>
                                          );
                                        })}
                                      </ul>
                                    )}
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="surface mt-2 rounded-md p-2">
        <p className="mb-2 text-xs font-semibold text-[var(--foreground)]">Addons ativos</p>
        <ul className="space-y-1.5">
          {activeAddons.map((addon) => (
            <li key={addon.id} className="flex items-center justify-between gap-2 text-xs">
              <span className="text-[var(--text-soft)]">{addon.name}</span>
              <span className="mono rounded-full border border-[var(--surface-border)] px-2 py-0.5 text-[10px] text-[var(--text-soft)]">
                {addon.badge}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}