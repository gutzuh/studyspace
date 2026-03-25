import { NextResponse } from "next/server";

import { buildAdminOverview, isAdminRequest } from "@/lib/backend/admin";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json(
      { error: "Acesso negado. Envie x-admin-token valido." },
      { status: 401 },
    );
  }

  return NextResponse.json(buildAdminOverview());
}
