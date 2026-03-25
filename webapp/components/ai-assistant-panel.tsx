"use client";

import { useState } from "react";
import { DEFAULT_MODEL, OPENROUTER_MODELS } from "@/lib/models";
import type { ChatMessage } from "@/types/study";

const starterMessages: ChatMessage[] = [
  {
    role: "assistant",
    content:
      "Posso resumir anotacoes, criar flashcards e explicar conceitos de forma simples com modelos gratuitos do OpenRouter.",
  },
];

type Props = {
  deepWork: boolean;
};

export function AiAssistantPanel({ deepWork }: Props) {
  const [model, setModel] = useState<string>(DEFAULT_MODEL);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>(starterMessages);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function sendMessage() {
    if (!input.trim() || isLoading) {
      return;
    }

    const userMessage: ChatMessage = { role: "user", content: input.trim() };
    const nextMessages = [...messages, userMessage];

    setMessages(nextMessages);
    setInput("");
    setError("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages, model }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.error || "Falha na chamada da IA");
      }

      const assistantText: string =
        data?.choices?.[0]?.message?.content ||
        "Nao consegui gerar uma resposta valida.";

      setMessages((current) => [
        ...current,
        { role: "assistant", content: assistantText },
      ]);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Erro inesperado ao conversar com a IA.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="panel fade-up p-5 lg:p-6" style={{ animationDelay: "120ms" }}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold tracking-tight">Assistente de IA</h2>
        {!deepWork && (
          <select
            value={model}
            onChange={(event) => setModel(event.target.value)}
            className="input-surface rounded-lg px-3 py-2 text-xs"
          >
            {OPENROUTER_MODELS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label} - {item.profile} - gratis
              </option>
            ))}
          </select>
        )}
      </div>

      {!deepWork && (
        <p className="mb-3 rounded-lg border border-indigo-300/35 bg-indigo-500/10 px-3 py-2 text-xs text-indigo-100">
          Modo economico ativo: apenas modelos gratuitos do OpenRouter.
        </p>
      )}

      <div className="surface mb-3 max-h-72 space-y-2 overflow-y-auto rounded-lg p-3">
        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            className={`rounded-lg px-3 py-2 text-sm ${
              message.role === "assistant"
                ? "bg-[var(--surface)] text-[var(--foreground)] border border-[var(--surface-border)]"
                : "ml-auto max-w-[92%] bg-[var(--accent)] text-white"
            }`}
          >
            {message.content}
          </div>
        ))}
      </div>

      {error && (
        <p className="mb-2 rounded-lg border border-rose-300/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-100">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Pergunte algo, por exemplo: transforme esse topico em flashcards"
          className="input-surface h-20 w-full resize-none rounded-lg px-3 py-2 text-sm"
        />
        <button
          onClick={sendMessage}
          type="button"
          disabled={isLoading}
          className="btn-primary h-20 rounded-lg px-5 text-sm font-semibold disabled:cursor-not-allowed"
        >
          {isLoading ? "Enviando..." : "Enviar"}
        </button>
      </div>
    </section>
  );
}