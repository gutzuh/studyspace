export type ProviderId = "openrouter";

export type UserProviderKeyRecord = {
  provider: ProviderId;
  encryptedKey: string;
  iv: string;
  authTag: string;
  last4: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  lastUsedAt?: string;
};

export type UserProviderKeyMeta = {
  provider: ProviderId;
  maskedKey: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  lastUsedAt?: string;
};

export type AddonManifest = {
  id: string;
  slug: string;
  name: string;
  description: string;
  version: string;
  capabilities: string[];
};

export type UserAddonInstall = {
  addonId: string;
  enabled: boolean;
  installedAt: string;
  updatedAt: string;
};

export type UsageEvent = {
  id: string;
  userId: string;
  source: "chat" | "addon";
  model: string;
  totalTokens: number;
  promptTokens: number;
  completionTokens: number;
  latencyMs: number;
  status: "success" | "error";
  createdAt: string;
};
