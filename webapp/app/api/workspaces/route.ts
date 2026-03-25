import { NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/backend/auth";
import { getUserWorkspaceState, saveUserWorkspaceState } from "@/lib/backend/workspaces";
import type { CloudWorkspaceState } from "@/types/study";

type WorkspaceRequestBody = {
  state?: CloudWorkspaceState;
};

export async function GET(request: Request) {
  const userId = getAuthenticatedUserId(request);

  if (!userId) {
    return NextResponse.json(
      { error: "Nao autenticado. Envie Authorization: Bearer <user-id>." },
      { status: 401 },
    );
  }

  const state = await getUserWorkspaceState(userId);
  return NextResponse.json({ state });
}

export async function PUT(request: Request) {
  const userId = getAuthenticatedUserId(request);

  if (!userId) {
    return NextResponse.json(
      { error: "Nao autenticado. Envie Authorization: Bearer <user-id>." },
      { status: 401 },
    );
  }

  try {
    const body = (await request.json()) as WorkspaceRequestBody;
    if (!body || !body.state) {
      return NextResponse.json({ error: "Envie body com state." }, { status: 400 });
    }

    const state = await saveUserWorkspaceState(userId, body.state);
    return NextResponse.json({ state });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Erro ao salvar workspace.",
        details: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 },
    );
  }
}
