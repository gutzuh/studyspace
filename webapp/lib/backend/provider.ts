import type { ProviderId } from "@/lib/backend/types";

export function normalizeProvider(input: string | null | undefined): ProviderId | null {
  if (!input) {
    return "openrouter";
  }

  const normalized = input.trim().toLowerCase();
  if (normalized === "openrouter") {
    return "openrouter";
  }

  return null;
}
