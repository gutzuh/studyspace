import { NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/backend/auth";
import { consumeRateLimit } from "@/lib/backend/rate-limit";
import { getUserProviderKey, touchUserProviderKeyUsage } from "@/lib/backend/key-vault";
import { readResponseBodySafe } from "@/lib/backend/http";
import { recordUsage } from "@/lib/backend/metering";
import { DEFAULT_MODEL, isFreeOpenRouterModel } from "@/lib/models";
import type { ChatMessage } from "@/types/study";

type ChatRequestBody = {
  messages?: ChatMessage[];
  model?: string;
};

export async function POST(request: Request) {
  const startedAt = Date.now();
  const userId = getAuthenticatedUserId(request);

  if (!userId) {
    return NextResponse.json(
      { error: "Nao autenticado. Envie Authorization: Bearer <user-id>." },
      { status: 401 },
    );
  }

  const perMinuteLimit = Number(process.env.CHAT_RATE_LIMIT_PER_MINUTE || 30);
  const rate = consumeRateLimit(`chat:${userId}`, {
    limit: Number.isFinite(perMinuteLimit) ? perMinuteLimit : 30,
    windowMs: 60_000,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: "Limite de requisicoes excedido. Tente novamente em instantes.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": `${Math.ceil(rate.retryAfterMs / 1000)}`,
        },
      },
    );
  }

  const userScopedApiKey = getUserProviderKey(userId, "openrouter");
  const apiKey = userScopedApiKey || process.env.OPENROUTER_API_KEY;
  const freeOnly = process.env.OPENROUTER_FREE_ONLY !== "false";

  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Nenhuma chave OpenRouter encontrada. Cadastre em /api/keys ou configure OPENROUTER_API_KEY.",
      },
      { status: 500 },
    );
  }

  try {
    const body = (await request.json()) as ChatRequestBody;
    const messages = Array.isArray(body.messages) ? body.messages : [];

    if (messages.length === 0) {
      return NextResponse.json(
        { error: "Envie ao menos uma mensagem." },
        { status: 400 },
      );
    }

    const hasInvalidMessage = messages.some(
      (message) =>
        !message ||
        (message.role !== "user" && message.role !== "assistant") ||
        typeof message.content !== "string" ||
        message.content.trim().length === 0,
    );

    if (hasInvalidMessage) {
      return NextResponse.json(
        {
          error: "Formato de mensagens invalido.",
        },
        { status: 400 },
      );
    }

    const model = body.model || DEFAULT_MODEL;

    if (freeOnly && !isFreeOpenRouterModel(model)) {
      return NextResponse.json(
        {
          error:
            "Este ambiente aceita apenas modelos gratuitos do OpenRouter (sufixo :free).",
        },
        { status: 400 },
      );
    }

    const timeoutMs = Math.max(5_000, Number(process.env.CHAT_REQUEST_TIMEOUT_MS || 45_000));

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.OPENROUTER_REFERER || "http://localhost:3000",
        "X-Title": "Studyspace",
      },
      body: JSON.stringify({ model, messages }),
    });

    const data = await readResponseBodySafe(response);

    if (!response.ok) {
      recordUsage({
        userId,
        source: "chat",
        model,
        status: "error",
        latencyMs: Date.now() - startedAt,
      });

      return NextResponse.json(
        {
          error: "Erro ao comunicar com a OpenRouter.",
          details: data,
        },
        { status: response.status },
      );
    }

    touchUserProviderKeyUsage(userId, "openrouter");

    const usage =
      typeof data === "object" &&
      data !== null &&
      "usage" in data &&
      typeof (data as { usage?: unknown }).usage === "object" &&
      (data as { usage?: object }).usage
        ? {
            promptTokens: Number(
              ((data as { usage: { prompt_tokens?: unknown } }).usage.prompt_tokens as number) || 0,
            ),
            completionTokens: Number(
              ((data as { usage: { completion_tokens?: unknown } }).usage
                .completion_tokens as number) || 0,
            ),
            totalTokens: Number(
              ((data as { usage: { total_tokens?: unknown } }).usage.total_tokens as number) || 0,
            ),
          }
        : {
            promptTokens: 0,
            completionTokens: 0,
            totalTokens: 0,
          };

    recordUsage({
      userId,
      source: "chat",
      model,
      status: "success",
      latencyMs: Date.now() - startedAt,
      promptTokens: usage.promptTokens,
      completionTokens: usage.completionTokens,
      totalTokens: usage.totalTokens,
    });

    return NextResponse.json(data ?? {});
  } catch (error) {
    recordUsage({
      userId,
      source: "chat",
      model: DEFAULT_MODEL,
      status: "error",
      latencyMs: Date.now() - startedAt,
    });

    return NextResponse.json(
      {
        error: "Erro interno no servidor.",
        details: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 },
    );
  }
}