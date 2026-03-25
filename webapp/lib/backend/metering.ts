import { randomUUID } from "node:crypto";

import { getBackendState } from "@/lib/backend/state";
import type { UsageEvent } from "@/lib/backend/types";

type UsageInput = {
  userId: string;
  source: "chat" | "addon";
  model: string;
  status: "success" | "error";
  latencyMs: number;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
};

export function recordUsage(input: UsageInput): UsageEvent {
  const promptTokens = input.promptTokens || 0;
  const completionTokens = input.completionTokens || 0;
  const totalTokens = input.totalTokens || promptTokens + completionTokens;

  const event: UsageEvent = {
    id: randomUUID(),
    userId: input.userId,
    source: input.source,
    model: input.model,
    totalTokens,
    promptTokens,
    completionTokens,
    latencyMs: input.latencyMs,
    status: input.status,
    createdAt: new Date().toISOString(),
  };

  const state = getBackendState();
  state.usageEvents.push(event);

  // Keep memory bounded in dev/runtime process.
  if (state.usageEvents.length > 5000) {
    state.usageEvents.splice(0, state.usageEvents.length - 5000);
  }

  return event;
}

export function getUserUsageSummary(userId: string) {
  const state = getBackendState();
  const events = state.usageEvents.filter((event) => event.userId === userId);

  const totals = events.reduce(
    (acc, event) => {
      acc.requests += 1;
      acc.tokens += event.totalTokens;
      acc.promptTokens += event.promptTokens;
      acc.completionTokens += event.completionTokens;
      if (event.status === "error") {
        acc.errors += 1;
      }
      return acc;
    },
    {
      requests: 0,
      tokens: 0,
      promptTokens: 0,
      completionTokens: 0,
      errors: 0,
    },
  );

  return {
    totals,
    latestEvents: events.slice(-20).reverse(),
  };
}
