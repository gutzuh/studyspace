"use client";

import { useState } from "react";

type AdminOverview = {
  generatedAt: string;
  totals: {
    usersWithKeys: number;
    usersWithAddons: number;
    totalKeys: number;
    totalAddonInstalls: number;
    enabledAddonInstalls: number;
    usageEvents: number;
    usageErrors: number;
    usageTokens: number;
    avgLatencyMs: number;
  };
  topUsersByRequests: Array<{
    userId: string;
    requests: number;
    errors: number;
    tokens: number;
  }>;
  latestUsageEvents: Array<{
    id: string;
    userId: string;
    status: "success" | "error";
    source: "chat" | "addon";
    model: string;
    totalTokens: number;
    latencyMs: number;
    createdAt: string;
  }>;
};

const ADMIN_TOKEN_STORAGE = "studyspace-admin-token";

export default function AdminPage() {
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [overview, setOverview] = useState<AdminOverview | null>(null);

  function loadSavedToken() {
    if (typeof window === "undefined") {
      return;
    }

    const saved = window.localStorage.getItem(ADMIN_TOKEN_STORAGE);
    if (saved) {
      setToken(saved);
    }
  }

  function persistToken(value: string) {
    setToken(value);

    if (typeof window !== "undefined") {
      if (value.trim()) {
        window.localStorage.setItem(ADMIN_TOKEN_STORAGE, value.trim());
      } else {
        window.localStorage.removeItem(ADMIN_TOKEN_STORAGE);
      }
    }
  }

  async function fetchOverview() {
    const trimmed = token.trim();
    if (!trimmed) {
      setError("Informe o token de admin antes de carregar o painel.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/admin/overview", {
        headers: {
          "x-admin-token": trimmed,
        },
      });

      const data = (await response.json()) as AdminOverview | { error?: string };

      if (!response.ok) {
        setOverview(null);
        setError((data as { error?: string }).error || "Falha ao carregar overview.");
        return;
      }

      setOverview(data as AdminOverview);
    } catch {
      setOverview(null);
      setError("Erro de rede ao consultar o painel admin.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[var(--background)] p-6 text-[var(--foreground)]">
      <div className="mx-auto max-w-6xl space-y-4">
        <header className="surface rounded-lg p-4">
          <h1 className="text-xl font-bold">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-[var(--text-soft)]">
            Visao global de uso, chaves e instalacoes de addons.
          </p>
        </header>

        <section className="surface rounded-lg p-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-soft)]">
            Seguranca
          </p>
          <div className="flex flex-col gap-2 md:flex-row">
            <input
              type="password"
              value={token}
              onChange={(event) => persistToken(event.target.value)}
              placeholder="ADMIN_DASHBOARD_TOKEN"
              className="input-surface h-10 w-full"
            />
            <button
              type="button"
              onClick={loadSavedToken}
              className="btn-ghost rounded-md px-3 py-2 text-xs"
            >
              Usar salvo
            </button>
            <button
              type="button"
              onClick={fetchOverview}
              className="btn-ghost rounded-md px-3 py-2 text-xs"
              disabled={loading}
            >
              {loading ? "Carregando..." : "Carregar painel"}
            </button>
          </div>
          {error && <p className="mt-2 text-sm text-rose-300">{error}</p>}
        </section>

        {overview && (
          <>
            <section className="grid gap-3 md:grid-cols-3">
              <Card title="Usuarios com keys" value={overview.totals.usersWithKeys} />
              <Card title="Total de keys" value={overview.totals.totalKeys} />
              <Card title="Usuarios com addons" value={overview.totals.usersWithAddons} />
              <Card title="Instalacoes de addons" value={overview.totals.totalAddonInstalls} />
              <Card title="Addons ativos" value={overview.totals.enabledAddonInstalls} />
              <Card title="Eventos de uso" value={overview.totals.usageEvents} />
              <Card title="Erros de uso" value={overview.totals.usageErrors} />
              <Card title="Tokens totais" value={overview.totals.usageTokens} />
              <Card title="Latencia media (ms)" value={overview.totals.avgLatencyMs} />
            </section>

            <section className="surface rounded-lg p-4">
              <h2 className="mb-3 text-sm font-semibold">Top usuarios por requests</h2>
              {overview.topUsersByRequests.length === 0 ? (
                <p className="text-sm text-[var(--text-soft)]">Nenhum usuario com requests ainda.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="text-[var(--text-soft)]">
                        <th className="py-2 pr-3">Usuario</th>
                        <th className="py-2 pr-3">Requests</th>
                        <th className="py-2 pr-3">Erros</th>
                        <th className="py-2 pr-3">Tokens</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overview.topUsersByRequests.map((item) => (
                        <tr key={item.userId} className="border-t border-[var(--surface-border)]">
                          <td className="py-2 pr-3">{item.userId}</td>
                          <td className="py-2 pr-3">{item.requests}</td>
                          <td className="py-2 pr-3">{item.errors}</td>
                          <td className="py-2 pr-3">{item.tokens}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="surface rounded-lg p-4">
              <h2 className="mb-3 text-sm font-semibold">Eventos recentes</h2>
              {overview.latestUsageEvents.length === 0 ? (
                <p className="text-sm text-[var(--text-soft)]">Sem eventos por enquanto.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="text-[var(--text-soft)]">
                        <th className="py-2 pr-3">Quando</th>
                        <th className="py-2 pr-3">Usuario</th>
                        <th className="py-2 pr-3">Fonte</th>
                        <th className="py-2 pr-3">Modelo</th>
                        <th className="py-2 pr-3">Status</th>
                        <th className="py-2 pr-3">Tokens</th>
                        <th className="py-2 pr-3">Latencia</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overview.latestUsageEvents.map((item) => (
                        <tr key={item.id} className="border-t border-[var(--surface-border)]">
                          <td className="py-2 pr-3">{new Date(item.createdAt).toLocaleString("pt-BR")}</td>
                          <td className="py-2 pr-3">{item.userId}</td>
                          <td className="py-2 pr-3">{item.source}</td>
                          <td className="py-2 pr-3">{item.model}</td>
                          <td className="py-2 pr-3">{item.status}</td>
                          <td className="py-2 pr-3">{item.totalTokens}</td>
                          <td className="py-2 pr-3">{item.latencyMs} ms</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}

function Card({ title, value }: { title: string; value: number }) {
  return (
    <article className="surface rounded-lg p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-soft)]">
        {title}
      </p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
    </article>
  );
}
