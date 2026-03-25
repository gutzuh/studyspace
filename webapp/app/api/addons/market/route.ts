import { NextResponse } from "next/server";

import { getAuthenticatedUserId } from "@/lib/backend/auth";
import { listAddonCatalog, listUserAddonInstalls } from "@/lib/backend/addons";

export async function GET(request: Request) {
  const userId = getAuthenticatedUserId(request);
  if (!userId) {
    return NextResponse.json(
      { error: "Nao autenticado. Envie Authorization: Bearer <user-id>." },
      { status: 401 },
    );
  }

  const catalog = listAddonCatalog();
  const installedSet = new Set(listUserAddonInstalls(userId).map((entry) => entry.addonId));

  return NextResponse.json({
    items: catalog.map((addon) => ({
      ...addon,
      installed: installedSet.has(addon.id),
    })),
  });
}
