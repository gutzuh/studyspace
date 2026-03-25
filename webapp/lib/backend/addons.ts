import { getBackendState } from "@/lib/backend/state";
import type { AddonManifest, UserAddonInstall } from "@/lib/backend/types";

function getUserInstallMap(userId: string): Map<string, UserAddonInstall> {
  const state = getBackendState();
  const current = state.userAddons.get(userId);

  if (current) {
    return current;
  }

  const created = new Map<string, UserAddonInstall>();
  state.userAddons.set(userId, created);
  return created;
}

export function listAddonCatalog(): AddonManifest[] {
  return getBackendState().addonCatalog;
}

export function listUserAddonInstalls(userId: string): UserAddonInstall[] {
  const installs = getBackendState().userAddons.get(userId);
  return installs ? Array.from(installs.values()) : [];
}

export function installAddon(userId: string, addonId: string): UserAddonInstall | null {
  const addon = listAddonCatalog().find((entry) => entry.id === addonId);
  if (!addon) {
    return null;
  }

  const now = new Date().toISOString();
  const userInstallMap = getUserInstallMap(userId);
  const existing = userInstallMap.get(addonId);

  const record: UserAddonInstall = {
    addonId,
    enabled: true,
    installedAt: existing?.installedAt || now,
    updatedAt: now,
  };

  userInstallMap.set(addonId, record);
  return record;
}

export function setAddonEnabled(
  userId: string,
  addonId: string,
  enabled: boolean,
): UserAddonInstall | null {
  const userInstallMap = getUserInstallMap(userId);
  const record = userInstallMap.get(addonId);

  if (!record) {
    return null;
  }

  const updated: UserAddonInstall = {
    ...record,
    enabled,
    updatedAt: new Date().toISOString(),
  };

  userInstallMap.set(addonId, updated);
  return updated;
}

export function uninstallAddon(userId: string, addonId: string): boolean {
  const userInstallMap = getBackendState().userAddons.get(userId);
  if (!userInstallMap) {
    return false;
  }

  return userInstallMap.delete(addonId);
}
