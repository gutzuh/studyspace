import { NextResponse } from "next/server";

import { getAuthenticatedUserId } from "@/lib/backend/auth";
import { getUserUsageSummary } from "@/lib/backend/metering";

export async function GET(request: Request) {
  const userId = getAuthenticatedUserId(request);
  if (!userId) {
    return NextResponse.json(
      { error: "Nao autenticado. Envie Authorization: Bearer <user-id>." },
      { status: 401 },
    );
  }

  return NextResponse.json(getUserUsageSummary(userId));
}
