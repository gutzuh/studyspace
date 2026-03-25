"use client";

type Props = {
  onOpenSettings: () => void;
  layoutEditMode: boolean;
  onToggleLayoutEdit: () => void;
};

export function AppHeader({ onOpenSettings, layoutEditMode, onToggleLayoutEdit }: Props) {
  return (
    <header className="surface mb-2 flex h-11 items-center justify-between px-3">
      <div className="flex items-center gap-2">
        <div className="h-2 w-2 rounded-full bg-[var(--brand)]" />
        <h1 className="text-sm font-semibold tracking-tight text-[var(--foreground)]">StudySpace</h1>
        <span className="mono text-[10px] text-[var(--text-soft)]">Vault</span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleLayoutEdit}
          className={`btn-ghost flex h-7 items-center rounded-md border px-2.5 text-[10px] font-semibold uppercase tracking-wider ${
            layoutEditMode
              ? "border-[var(--brand)] bg-[var(--surface)] text-[var(--foreground)]"
              : "border-[var(--surface-border)]"
          }`}
        >
          {layoutEditMode ? "Editando Interface" : "Editar Interface"}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="btn-ghost flex h-7 items-center rounded-md border border-[var(--surface-border)] px-2.5 text-[10px] font-semibold uppercase tracking-wider"
        >
          Configuracoes
        </button>
      </div>
    </header>
  );
}
