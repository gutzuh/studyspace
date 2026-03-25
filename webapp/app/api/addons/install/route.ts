import { NextResponse } from "next/server";

import {
  installAddon,
  listUserAddonInstalls,
  setAddonEnabled,
  uninstallAddon,
} from "@/lib/backend/addons";
import { getAuthenticatedUserId } from "@/lib/backend/auth";
import { readJsonSafe } from "@/lib/backend/http";

type Body = {
  addonId?: string;
  action?: "install" | "enable" | "disable" | "uninstall";
};

const ALLOWED_ACTIONS = new Set(["install", "enable", "disable", "uninstall"]);

function unauthorized() {
  return NextResponse.json(
    { error: "Nao autenticado. Envie Authorization: Bearer <user-id>." },
    { status: 401 },
  );
}

export async function GET(request: Request) {
  const userId = getAuthenticatedUserId(request);
  if (!userId) {
    return unauthorized();
  }

  return NextResponse.json({
    installs: listUserAddonInstalls(userId),
  });
}

export async function POST(request: Request) {
  const userId = getAuthenticatedUserId(request);
  if (!userId) {
    return unauthorized();
  }

  try {
    const body = await readJsonSafe<Body>(request);
    if (!body) {
      return NextResponse.json({ error: "Body JSON invalido." }, { status: 400 });
    }

    const addonId = body.addonId?.trim();
    const action = body.action || "install";

    if (!addonId) {
      return NextResponse.json({ error: "addonId obrigatorio." }, { status: 400 });
    }

    if (!ALLOWED_ACTIONS.has(action)) {
      return NextResponse.json({ error: "Action invalida." }, { status: 400 });
    }

    if (action === "install") {
      const installed = installAddon(userId, addonId);
      if (!installed) {
        return NextResponse.json({ error: "Addon nao encontrado." }, { status: 404 });
      }
    }

    if (action === "enable") {
      const updated = setAddonEnabled(userId, addonId, true);
      if (!updated) {
        return NextResponse.json({ error: "Addon nao instalado." }, { status: 404 });
      }
    }

    if (action === "disable") {
      const updated = setAddonEnabled(userId, addonId, false);
      if (!updated) {
        return NextResponse.json({ error: "Addon nao instalado." }, { status: 404 });
      }
    }

    if (action === "uninstall") {
      const removed = uninstallAddon(userId, addonId);
      if (!removed) {
        return NextResponse.json({ error: "Addon nao instalado." }, { status: 404 });
      }
    }

    return NextResponse.json({
      success: true,
      installs: listUserAddonInstalls(userId),
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Falha ao atualizar addon.",
        details: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 },
    );
  }
}
