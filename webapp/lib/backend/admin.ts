import { getBackendState } from "@/lib/backend/state";

export type AdminOverview = {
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

export function buildAdminOverview(): AdminOverview {
  const state = getBackendState();

  let totalKeys = 0;
  state.userKeys.forEach((providerMap) => {
    totalKeys += providerMap.size;
  });

  let totalAddonInstalls = 0;
  let enabledAddonInstalls = 0;
  state.userAddons.forEach((addonMap) => {
    totalAddonInstalls += addonMap.size;
    addonMap.forEach((install) => {
      if (install.enabled) {
        enabledAddonInstalls += 1;
      }
    });
  });

  const usageErrors = state.usageEvents.filter((event) => event.status === "error").length;
  const usageTokens = state.usageEvents.reduce((acc, event) => acc + event.totalTokens, 0);
  const avgLatencyMs =
    state.usageEvents.length > 0
      ? Math.round(
          state.usageEvents.reduce((acc, event) => acc + event.latencyMs, 0) /
            state.usageEvents.length,
        )
      : 0;

  const usersMap = new Map<string, { requests: number; errors: number; tokens: number }>();
  state.usageEvents.forEach((event) => {
    const current = usersMap.get(event.userId) || { requests: 0, errors: 0, tokens: 0 };
    current.requests += 1;
    current.tokens += event.totalTokens;
    if (event.status === "error") {
      current.errors += 1;
    }
    usersMap.set(event.userId, current);
  });

  const topUsersByRequests = Array.from(usersMap.entries())
    .map(([userId, stats]) => ({ userId, ...stats }))
    .sort((a, b) => b.requests - a.requests)
    .slice(0, 10);

  const latestUsageEvents = [...state.usageEvents]
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, 25)
    .map((event) => ({
      id: event.id,
      userId: event.userId,
      status: event.status,
      source: event.source,
      model: event.model,
      totalTokens: event.totalTokens,
      latencyMs: event.latencyMs,
      createdAt: event.createdAt,
    }));

  return {
    generatedAt: new Date().toISOString(),
    totals: {
      usersWithKeys: state.userKeys.size,
      usersWithAddons: state.userAddons.size,
      totalKeys,
      totalAddonInstalls,
      enabledAddonInstalls,
      usageEvents: state.usageEvents.length,
      usageErrors,
      usageTokens,
      avgLatencyMs,
    },
    topUsersByRequests,
    latestUsageEvents,
  };
}

export function isAdminRequest(request: Request): boolean {
  const expectedToken = process.env.ADMIN_DASHBOARD_TOKEN?.trim();
  if (!expectedToken) {
    return false;
  }

  const received = request.headers.get("x-admin-token")?.trim();
  if (!received) {
    return false;
  }

  return received === expectedToken;
}
