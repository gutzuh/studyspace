import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

import { getBackendState } from "@/lib/backend/state";
import type {
  ProviderId,
  UserProviderKeyMeta,
  UserProviderKeyRecord,
} from "@/lib/backend/types";

const CIPHER_ALGO = "aes-256-gcm";
const MASTER_KEY_FALLBACK = "studyspace-dev-master-key-change-me";

function buildKeyBuffer(): Buffer {
  const secret = process.env.BACKEND_MASTER_KEY || MASTER_KEY_FALLBACK;
  return createHash("sha256").update(secret).digest();
}

function maskKey(key: string): string {
  const cleaned = key.trim();
  const last4 = cleaned.slice(-4).padStart(4, "*");
  return `****${last4}`;
}

function encrypt(plainText: string): { encryptedKey: string; iv: string; authTag: string } {
  const iv = randomBytes(12);
  const cipher = createCipheriv(CIPHER_ALGO, buildKeyBuffer(), iv);
  const encrypted = Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    encryptedKey: encrypted.toString("base64"),
    iv: iv.toString("base64"),
    authTag: authTag.toString("base64"),
  };
}

function decrypt(record: UserProviderKeyRecord): string {
  const decipher = createDecipheriv(
    CIPHER_ALGO,
    buildKeyBuffer(),
    Buffer.from(record.iv, "base64"),
  );
  decipher.setAuthTag(Buffer.from(record.authTag, "base64"));

  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(record.encryptedKey, "base64")),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
}

function getUserMap(userId: string): Map<string, UserProviderKeyRecord> {
  const state = getBackendState();
  const current = state.userKeys.get(userId);

  if (current) {
    return current;
  }

  const created = new Map<string, UserProviderKeyRecord>();
  state.userKeys.set(userId, created);
  return created;
}

function sanitizeApiKey(apiKey: string): string {
  return apiKey.trim();
}

export function isValidProviderApiKey(provider: ProviderId, apiKey: string): boolean {
  const cleaned = sanitizeApiKey(apiKey);

  if (provider === "openrouter") {
    return cleaned.startsWith("or-") && cleaned.length >= 12;
  }

  return cleaned.length > 0;
}

export function upsertUserProviderKey(userId: string, provider: ProviderId, apiKey: string): void {
  const cleanedApiKey = sanitizeApiKey(apiKey);
  const now = new Date().toISOString();
  const encrypted = encrypt(cleanedApiKey);
  const userMap = getUserMap(userId);
  const existing = userMap.get(provider);

  userMap.set(provider, {
    provider,
    encryptedKey: encrypted.encryptedKey,
    iv: encrypted.iv,
    authTag: encrypted.authTag,
    last4: cleanedApiKey.slice(-4),
    active: true,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
    lastUsedAt: existing?.lastUsedAt,
  });
}

export function getUserProviderKey(userId: string, provider: ProviderId): string | null {
  const state = getBackendState();
  const userMap = state.userKeys.get(userId);
  const record = userMap?.get(provider);

  if (!record || !record.active) {
    return null;
  }

  return decrypt(record);
}

export function touchUserProviderKeyUsage(userId: string, provider: ProviderId): void {
  const state = getBackendState();
  const userMap = state.userKeys.get(userId);
  const record = userMap?.get(provider);

  if (!record) {
    return;
  }

  record.lastUsedAt = new Date().toISOString();
  record.updatedAt = new Date().toISOString();
}

export function listUserProviderKeys(userId: string): UserProviderKeyMeta[] {
  const state = getBackendState();
  const userMap = state.userKeys.get(userId);

  if (!userMap) {
    return [];
  }

  return Array.from(userMap.values()).map((record) => ({
    provider: record.provider,
    maskedKey: maskKey(record.last4),
    active: record.active,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    lastUsedAt: record.lastUsedAt,
  }));
}

export function removeUserProviderKey(userId: string, provider: ProviderId): boolean {
  const state = getBackendState();
  const userMap = state.userKeys.get(userId);

  if (!userMap) {
    return false;
  }

  return userMap.delete(provider);
}
