import { NextResponse } from "next/server";

import { getAuthenticatedUserId } from "@/lib/backend/auth";
import {
  isValidProviderApiKey,
  listUserProviderKeys,
  removeUserProviderKey,
  upsertUserProviderKey,
} from "@/lib/backend/key-vault";
import { readJsonSafe } from "@/lib/backend/http";
import { normalizeProvider } from "@/lib/backend/provider";

type UpsertBody = {
  provider?: string;
  apiKey?: string;
};

type DeleteBody = {
  provider?: string;
};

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
    keys: listUserProviderKeys(userId),
  });
}

export async function PUT(request: Request) {
  const userId = getAuthenticatedUserId(request);
  if (!userId) {
    return unauthorized();
  }

  try {
    const body = await readJsonSafe<UpsertBody>(request);
    if (!body) {
      return NextResponse.json({ error: "Body JSON invalido." }, { status: 400 });
    }

    const provider = normalizeProvider(body.provider);

    if (!provider) {
      return NextResponse.json({ error: "Provider invalido." }, { status: 400 });
    }

    const apiKey = body.apiKey?.trim();
    if (!apiKey) {
      return NextResponse.json({ error: "apiKey obrigatoria." }, { status: 400 });
    }

    if (!isValidProviderApiKey(provider, apiKey)) {
      return NextResponse.json(
        { error: "Formato de apiKey invalido para o provider informado." },
        { status: 400 },
      );
    }

    upsertUserProviderKey(userId, provider, apiKey);

    return NextResponse.json({
      success: true,
      keys: listUserProviderKeys(userId),
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Erro ao salvar API key.",
        details: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  const userId = getAuthenticatedUserId(request);
  if (!userId) {
    return unauthorized();
  }

  try {
    const body = (await readJsonSafe<DeleteBody>(request)) || { provider: "openrouter" };
    const provider = normalizeProvider(body.provider);

    if (!provider) {
      return NextResponse.json({ error: "Provider invalido." }, { status: 400 });
    }

    const deleted = removeUserProviderKey(userId, provider);

    return NextResponse.json({
      success: deleted,
      keys: listUserProviderKeys(userId),
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Erro ao remover API key.",
        details: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 },
    );
  }
}
