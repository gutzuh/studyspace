"use client";

import { useEffect, useMemo, useState } from "react";

import { ADDON_CATALOG, type AddonId, type AddonState } from "@/lib/addons";
import type { LayoutConfig, LayoutSlot, WidgetId } from "@/lib/layout";
import { APP_THEMES, type AppThemeId } from "@/lib/themes";

type Props = {
  open: boolean;
  onClose: () => void;
  theme: AppThemeId;
  onThemeChange: (theme: AppThemeId) => void;
  deepWork: boolean;
  onToggleDeepWork: () => void;
  addonState: AddonState;
  onToggleAddon: (id: AddonId) => void;
  layoutConfig?: LayoutConfig;
  onToggleWidgetVisibility?: (id: WidgetId) => void;
  onChangeWidgetSlot?: (id: WidgetId, slot: LayoutSlot) => void;
  onMoveWidget?: (id: WidgetId, direction: "up" | "down") => void;
  onDropWidget?: (draggedId: WidgetId, targetId: WidgetId | null, targetSlot: LayoutSlot) => void;
};

type SettingsPageId = "appearance" | "integrations" | "addons";

type StoredKeyMeta = {
  provider: string;
  maskedKey: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  lastUsedAt?: string;
};

const SETTINGS_PAGES: Array<{ id: SettingsPageId; label: string; subtitle: string }> = [
  {
    id: "appearance",
    label: "Aparencia",
    subtitle: "Tema e modo de foco.",
  },
  {
    id: "integrations",
    label: "Integracoes",
    subtitle: "Conecte API keys e provedores.",
  },
  {
    id: "addons",
    label: "Addons",
    subtitle: "Ative recursos extras no workspace.",
  },
];

const SETTINGS_USER_ID_KEY = "studyspace-user-id";

export function SettingsModal({
  open,
  onClose,
  theme,
  onThemeChange,
  deepWork,
  onToggleDeepWork,
  addonState,
  onToggleAddon,
}: Props) {
  const [activePage, setActivePage] = useState<SettingsPageId>("appearance");

  const [userId, setUserId] = useState("");
  const [openRouterKey, setOpenRouterKey] = useState("");
  const [keyList, setKeyList] = useState<StoredKeyMeta[]>([]);
  const [keysLoading, setKeysLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const activePageInfo = useMemo(
    () => SETTINGS_PAGES.find((page) => page.id === activePage) || SETTINGS_PAGES[0],
    [activePage],
  );

  useEffect(() => {
    if (!open || typeof window === "undefined") {
      return;
    }

    const persistedUserId = window.localStorage.getItem(SETTINGS_USER_ID_KEY);
    if (persistedUserId) {
      setUserId(persistedUserId);
    }
  }, [open]);

  function buildAuthHeaders(): HeadersInit | null {
    const trimmed = userId.trim();
    if (!trimmed) {
      setFeedback("Defina o ID do usuario para gerenciar as chaves.");
      return null;
    }

    return {
      Authorization: `Bearer ${trimmed}`,
      "Content-Type": "application/json",
    };
  }

  async function refreshKeys() {
    const headers = buildAuthHeaders();
    if (!headers) {
      return;
    }

    setKeysLoading(true);
    setFeedback(null);

    try {
      const response = await fetch("/api/keys", {
        method: "GET",
        headers,
      });

      const data = (await response.json()) as { keys?: StoredKeyMeta[]; error?: string };
      if (!response.ok) {
        setFeedback(data.error || "Nao foi possivel carregar as chaves.");
        return;
      }

      setKeyList(Array.isArray(data.keys) ? data.keys : []);
      setFeedback("Chaves carregadas com sucesso.");
    } catch {
      setFeedback("Falha de rede ao consultar as chaves.");
    } finally {
      setKeysLoading(false);
    }
  }

  async function saveOpenRouterKey() {
    const headers = buildAuthHeaders();
    if (!headers) {
      return;
    }

    const trimmedKey = openRouterKey.trim();
    if (!trimmedKey) {
      setFeedback("Preencha a chave OpenRouter antes de salvar.");
      return;
    }

    setActionLoading(true);
    setFeedback(null);

    try {
      const response = await fetch("/api/keys", {
        method: "PUT",
        headers,
        body: JSON.stringify({ provider: "openrouter", apiKey: trimmedKey }),
      });

      const data = (await response.json()) as { keys?: StoredKeyMeta[]; error?: string };
      if (!response.ok) {
        setFeedback(data.error || "Nao foi possivel salvar a chave.");
        return;
      }

      setKeyList(Array.isArray(data.keys) ? data.keys : []);
      setOpenRouterKey("");
      setFeedback("API key salva com sucesso.");
    } catch {
      setFeedback("Falha de rede ao salvar a chave.");
    } finally {
      setActionLoading(false);
    }
  }

  async function removeOpenRouterKey() {
    const headers = buildAuthHeaders();
    if (!headers) {
      return;
    }

    setActionLoading(true);
    setFeedback(null);

    try {
      const response = await fetch("/api/keys", {
        method: "DELETE",
        headers,
        body: JSON.stringify({ provider: "openrouter" }),
      });

      const data = (await response.json()) as { keys?: StoredKeyMeta[]; error?: string };
      if (!response.ok) {
        setFeedback(data.error || "Nao foi possivel remover a chave.");
        return;
      }

      setKeyList(Array.isArray(data.keys) ? data.keys : []);
      setFeedback("API key removida com sucesso.");
    } catch {
      setFeedback("Falha de rede ao remover a chave.");
    } finally {
      setActionLoading(false);
    }
  }

  function persistUserId(value: string) {
    const trimmed = value.trim();
    setUserId(value);

    if (typeof window !== "undefined") {
      if (trimmed) {
        window.localStorage.setItem(SETTINGS_USER_ID_KEY, trimmed);
      } else {
        window.localStorage.removeItem(SETTINGS_USER_ID_KEY);
      }
    }
  }

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="panel max-h-[90vh] w-full max-w-5xl overflow-y-auto p-5 lg:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold tracking-tight">Configuracoes do Workspace</h2>
            <p className="text-xs text-[var(--text-soft)]">
              Navegue por paginas para gerenciar aparencia, integracoes e addons.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost rounded-md px-3 py-1 text-xs"
          >
            Fechar
          </button>
        </div>

        <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
          <aside className="surface rounded-lg p-2">
            <nav className="space-y-1">
              {SETTINGS_PAGES.map((page) => (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => {
                    setActivePage(page.id);
                    setFeedback(null);
                  }}
                  className={`w-full rounded-md px-3 py-2 text-left transition ${
                    activePage === page.id
                      ? "bg-[var(--panel)] text-[var(--foreground)]"
                      : "text-[var(--text-soft)] hover:bg-[var(--surface)]"
                  }`}
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.12em]">{page.label}</p>
                  <p className="mt-0.5 text-[11px] opacity-80">{page.subtitle}</p>
                </button>
              ))}
            </nav>
          </aside>

          <section className="surface rounded-lg p-4">
            <div className="mb-3 border-b border-[var(--surface-border)] pb-3">
              <h3 className="text-sm font-semibold">{activePageInfo.label}</h3>
              <p className="text-xs text-[var(--text-soft)]">{activePageInfo.subtitle}</p>
            </div>

            {activePage === "appearance" && (
              <div className="space-y-3">
                <div className="rounded-md border border-[var(--surface-border)] p-3">
                  <p className="mb-2 text-xs font-semibold">Tema do workspace</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {APP_THEMES.map((themeOption) => (
                      <button
                        key={themeOption.id}
                        type="button"
                        onClick={() => onThemeChange(themeOption.id)}
                        className={`flex items-center justify-between rounded-md border px-3 py-2 text-left transition ${
                          theme === themeOption.id
                            ? "border-[var(--brand)] bg-[var(--surface)]"
                            : "border-[var(--surface-border)] hover:border-[var(--brand)]/50"
                        }`}
                      >
                        <span className="text-xs font-semibold">{themeOption.label}</span>
                        <span
                          className="h-3 w-3 rounded-full border border-black/10"
                          style={{ backgroundColor: themeOption.color }}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-md border border-[var(--surface-border)] p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold">Modo foco</p>
                      <p className="text-[11px] text-[var(--text-soft)]">
                        Esconde as barras laterais e deixa so o editor.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onToggleDeepWork}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                        deepWork
                          ? "border border-emerald-300/30 bg-emerald-500/20 text-emerald-200"
                          : "border border-[var(--surface-border)] bg-[var(--surface)] text-[var(--text-soft)]"
                      }`}
                    >
                      {deepWork ? "Ativo" : "Desativado"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activePage === "integrations" && (
              <div className="space-y-3">
                <div className="rounded-md border border-[var(--surface-border)] p-3">
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-soft)]">
                    ID do usuario
                  </label>
                  <input
                    value={userId}
                    onChange={(event) => persistUserId(event.target.value)}
                    placeholder="ex: gabriel"
                    className="input-surface h-9 w-full text-sm"
                  />
                  <p className="mt-1 text-[11px] text-[var(--text-soft)]">
                    O backend usa esse ID para isolar suas chaves e consumo.
                  </p>
                </div>

                <div className="rounded-md border border-[var(--surface-border)] p-3">
                  <p className="mb-2 text-xs font-semibold">OpenRouter API Key</p>
                  <input
                    type="password"
                    value={openRouterKey}
                    onChange={(event) => setOpenRouterKey(event.target.value)}
                    placeholder="or-v1-..."
                    className="input-surface h-9 w-full text-sm"
                  />
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={saveOpenRouterKey}
                      disabled={actionLoading}
                      className="btn-ghost rounded-md px-3 py-1.5 text-xs"
                    >
                      {actionLoading ? "Salvando..." : "Salvar chave"}
                    </button>
                    <button
                      type="button"
                      onClick={refreshKeys}
                      disabled={keysLoading}
                      className="btn-ghost rounded-md px-3 py-1.5 text-xs"
                    >
                      {keysLoading ? "Carregando..." : "Atualizar lista"}
                    </button>
                    <button
                      type="button"
                      onClick={removeOpenRouterKey}
                      disabled={actionLoading}
                      className="btn-ghost rounded-md px-3 py-1.5 text-xs text-rose-300"
                    >
                      Remover chave
                    </button>
                  </div>
                </div>

                <div className="rounded-md border border-[var(--surface-border)] p-3">
                  <p className="mb-2 text-xs font-semibold">Chaves salvas</p>
                  {keyList.length === 0 ? (
                    <p className="text-[11px] text-[var(--text-soft)]">Nenhuma chave registrada.</p>
                  ) : (
                    <ul className="space-y-2">
                      {keyList.map((entry) => (
                        <li
                          key={entry.provider}
                          className="flex items-center justify-between rounded-md border border-[var(--surface-border)] px-2 py-1.5"
                        >
                          <div>
                            <p className="text-xs font-semibold">{entry.provider}</p>
                            <p className="text-[11px] text-[var(--text-soft)]">{entry.maskedKey}</p>
                          </div>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              entry.active
                                ? "border border-emerald-300/30 bg-emerald-500/20 text-emerald-200"
                                : "border border-[var(--surface-border)] bg-[var(--surface)] text-[var(--text-soft)]"
                            }`}
                          >
                            {entry.active ? "Ativa" : "Inativa"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {feedback && <p className="text-[11px] text-[var(--text-soft)]">{feedback}</p>}
              </div>
            )}

            {activePage === "addons" && (
              <ul className="space-y-2">
                {ADDON_CATALOG.map((addon) => {
                  const enabled = addonState[addon.id];

                  return (
                    <li key={addon.id} className="rounded-md border border-[var(--surface-border)] p-2">
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[var(--foreground)]">{addon.name}</p>
                        <button
                          type="button"
                          onClick={() => onToggleAddon(addon.id)}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            enabled
                              ? "border border-emerald-300/30 bg-emerald-500/20 text-emerald-200"
                              : "border border-[var(--surface-border)] bg-[var(--surface)] text-[var(--text-soft)]"
                          }`}
                        >
                          {enabled ? "Ligado" : "Desligado"}
                        </button>
                      </div>
                      <p className="text-[11px] text-[var(--text-soft)]">{addon.description}</p>
                    </li>
                  );
                })}
              </ul>
            )}

          </section>
        </div>
      </div>
    </div>
  );
}
