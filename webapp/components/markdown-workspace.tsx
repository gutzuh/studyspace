"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { AddonState } from "@/lib/addons";
import { DEFAULT_MODEL, OPENROUTER_MODELS } from "@/lib/models";
import type { ChatMessage } from "@/types/study";

type Props = {
  deepWork: boolean;
  addonState: AddonState;
  onWordCountChange: (count: number) => void;
  activeFileId: string;
  activeFileName: string;
  initialMarkdown: string;
  onMarkdownChange: (next: string) => void;
  userId: string;
};

type AiAction = "resumo" | "flashcards" | "explicacao";

type Snapshot = {
  id: string;
  label: string;
  content: string;
  createdAt: string;
};

type QuickTemplate = {
  id: string;
  label: string;
  content: string;
};

const SNAPSHOT_STORAGE_KEY = "studyspace-snapshots";
const LIVE_SYNC_CHANNEL = "studyspace-grupo-geral";

const QUICK_TEMPLATES: QuickTemplate[] = [
  {
    id: "lecture-notes",
    label: "Notas de aula",
    content:
      "## Aula\n\n### Objetivo\n- \n\n### Conceitos principais\n- \n\n### Duvidas\n- \n\n### Proximos passos\n- ",
  },
  {
    id: "review-sheet",
    label: "Ficha de revisao",
    content:
      "## Revisao rapida\n\n### Tema\n\n### O que preciso lembrar\n- \n\n### Perguntas de prova\n1. \n2. \n\n### Erros comuns\n- ",
  },
  {
    id: "task-checklist",
    label: "Checklist",
    content:
      "## Checklist de estudo\n\n- [ ] Ler material\n- [ ] Fazer resumo\n- [ ] Criar flashcards\n- [ ] Revisar pontos fracos",
  },
];

function downloadTextFile(fileName: string, content: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

function extractQaPairs(markdown: string): Array<{ q: string; a: string }> {
  const lines = markdown.split("\n").map((line) => line.trim());
  const pairs: Array<{ q: string; a: string }> = [];
  let pendingQuestion = "";

  for (const line of lines) {
    if (line.toLowerCase().startsWith("q:")) {
      pendingQuestion = line.slice(2).trim();
      continue;
    }

    if (line.toLowerCase().startsWith("a:") && pendingQuestion) {
      const answer = line.slice(2).trim();
      if (answer) {
        pairs.push({ q: pendingQuestion, a: answer });
      }
      pendingQuestion = "";
    }
  }

  return pairs;
}

export function MarkdownWorkspace({
  deepWork,
  addonState,
  onWordCountChange,
  activeFileId,
  activeFileName,
  initialMarkdown,
  onMarkdownChange,
  userId,
}: Props) {
  const [markdown, setMarkdown] = useState(initialMarkdown);
  const [model, setModel] = useState<string>(DEFAULT_MODEL);
  const [isLoading, setIsLoading] = useState(false);
  const [aiResult, setAiResult] = useState("");
  const [error, setError] = useState("");
  const [sessionCode, setSessionCode] = useState("grupo-geral");
  const [lastSyncAt, setLastSyncAt] = useState<string>("");
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [isEditing, setIsEditing] = useState(true);
  const [templateValue, setTemplateValue] = useState("");
  const [addonFeedback, setAddonFeedback] = useState("");

  const channelRef = useRef<BroadcastChannel | null>(null);
  const skipBroadcastRef = useRef(false);
  const editorRef = useRef<HTMLTextAreaElement | null>(null);
  const clientId = useMemo(() => crypto.randomUUID(), []);

  useEffect(() => {
    setMarkdown(initialMarkdown || "");
    setAiResult("");
    setError("");
  }, [activeFileId, initialMarkdown]);

  const wordCount = useMemo(() => markdown.trim().split(/\s+/).filter(Boolean).length, [markdown]);
  const wikiLinks = useMemo(() => {
    const found = markdown.match(/\[\[([^\]]+)\]\]/g) || [];
    return Array.from(new Set(found.map((item) => item.replace(/\[\[|\]\]/g, "").trim()))).filter(
      Boolean,
    );
  }, [markdown]);

  useEffect(() => {
    onWordCountChange(wordCount);
  }, [onWordCountChange, wordCount]);

  useEffect(() => {
    if (isEditing) {
      editorRef.current?.focus();
    }
  }, [isEditing]);

  useEffect(() => {
    if (!addonState.liveSync) {
      channelRef.current?.close();
      channelRef.current = null;
      return;
    }

    const safeCode = sessionCode.trim().toLowerCase().replace(/\s+/g, "-") || "grupo-geral";
    const channel = new BroadcastChannel(`${LIVE_SYNC_CHANNEL}-${safeCode}`);
    channelRef.current = channel;

    channel.onmessage = (event) => {
      const payload = event.data as {
        sourceId?: string;
        markdown?: string;
        updatedAt?: string;
      };

      if (payload.sourceId === clientId || typeof payload.markdown !== "string") {
        return;
      }

      skipBroadcastRef.current = true;
      setMarkdown(payload.markdown);
      setLastSyncAt(payload.updatedAt || new Date().toISOString());

      queueMicrotask(() => {
        skipBroadcastRef.current = false;
      });
    };

    return () => {
      channel.close();
      if (channelRef.current === channel) {
        channelRef.current = null;
      }
    };
  }, [addonState.liveSync, clientId, sessionCode]);

  useEffect(() => {
    if (!addonState.smartSnapshots) {
      setSnapshots([]);
      return;
    }

    try {
      const raw = localStorage.getItem(SNAPSHOT_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Snapshot[];
      if (Array.isArray(parsed)) {
        setSnapshots(parsed);
      }
    } catch {
      setSnapshots([]);
    }
  }, [addonState.smartSnapshots]);

  useEffect(() => {
    if (!addonState.smartSnapshots) return;

    const timer = window.setInterval(() => {
      if (markdown.trim().length < 20) {
        return;
      }

      const now = new Date();

      setSnapshots((current) => {
        const nextSnapshots: Snapshot[] = [
          {
            id: crypto.randomUUID(),
            label: `Auto ${now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`,
            content: markdown,
            createdAt: now.toISOString(),
          },
          ...current,
        ].slice(0, 8);

        localStorage.setItem(SNAPSHOT_STORAGE_KEY, JSON.stringify(nextSnapshots));
        return nextSnapshots;
      });
    }, 120000);

    return () => {
      window.clearInterval(timer);
    };
  }, [addonState.smartSnapshots, markdown]);

  function handleMarkdownChange(value: string) {
    setMarkdown(value);
    onMarkdownChange(value);

    if (!addonState.liveSync || skipBroadcastRef.current || !channelRef.current) {
      return;
    }

    const payload = {
      sourceId: clientId,
      markdown: value,
      updatedAt: new Date().toISOString(),
    };

    channelRef.current.postMessage(payload);
    setLastSyncAt(payload.updatedAt);
  }

  function saveManualSnapshot() {
    if (!addonState.smartSnapshots || !markdown.trim()) {
      return;
    }

    const now = new Date();
    const nextSnapshots: Snapshot[] = [
      {
        id: crypto.randomUUID(),
        label: `Manual ${now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`,
        content: markdown,
        createdAt: now.toISOString(),
      },
      ...snapshots,
    ].slice(0, 8);

    setSnapshots(nextSnapshots);
    localStorage.setItem(SNAPSHOT_STORAGE_KEY, JSON.stringify(nextSnapshots));
  }

  function insertTemplate(templateId: string) {
    if (!templateId) {
      return;
    }

    const selected = QUICK_TEMPLATES.find((template) => template.id === templateId);
    if (!selected) {
      return;
    }

    const next = markdown.trim() ? `${markdown}\n\n${selected.content}` : selected.content;
    handleMarkdownChange(next);
    setTemplateValue("");
  }

  async function copyToNotionAndOpen() {
    try {
      await navigator.clipboard.writeText(markdown);
      window.open("https://www.notion.so/new", "_blank", "noopener,noreferrer");
      setAddonFeedback("Conteudo copiado. Uma nova pagina do Notion foi aberta.");
    } catch {
      setAddonFeedback("Nao foi possivel copiar para o clipboard do navegador.");
    }
  }

  function insertWikiLink() {
    const next = markdown.trim() ? `${markdown}\n\n[[Nova Nota]]` : "[[Nova Nota]]";
    handleMarkdownChange(next);
    setAddonFeedback("Wikilink inserido no documento.");
  }

  function insertDailyNote() {
    const today = new Date().toISOString().slice(0, 10);
    const daily = `## Daily Note ${today}\n\n- Humor:\n- Foco:\n- Meta principal:\n\n### Aprendizados\n- \n\n### Revisao\n- `;
    const next = markdown.trim() ? `${markdown}\n\n${daily}` : daily;
    handleMarkdownChange(next);
    setAddonFeedback("Template daily note adicionado.");
  }

  function exportForAnki() {
    const pairs = extractQaPairs(markdown);
    if (pairs.length === 0) {
      setAddonFeedback("Nenhum par Q:/A: encontrado para exportar.");
      return;
    }

    const tsv = pairs.map((pair) => `${pair.q}\t${pair.a}`).join("\n");
    downloadTextFile("studyspace-anki.tsv", tsv);
    setAddonFeedback(`Exportado ${pairs.length} card(s) para Anki.`);
  }

  async function runAiAction(action: AiAction) {
    if (!markdown.trim() || isLoading) return;

    const actionPrompt: Record<AiAction, string> = {
      resumo: "Resuma as anotacoes abaixo de forma sucinta e estruturada.",
      flashcards: "Crie flashcards Q&A baseados no texto fornecido.",
      explicacao: "Explique os conceitos chave de forma pedagogica.",
    };

    const messages: ChatMessage[] = [
      {
        role: "user",
        content: `${actionPrompt[action]}\n\n---\n\n${markdown}`,
      },
    ];

    setIsLoading(true);
    setError("");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${userId}`,
        },
        body: JSON.stringify({ messages, model }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || "IA offline");

      setAiResult(data?.choices?.[0]?.message?.content || "Sem resposta.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Erro inesperado na acao de IA.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section
      className={`obsidian-editor panel relative flex flex-col overflow-hidden ${
        deepWork ? "min-h-[80vh]" : "min-h-[600px]"
      }`}
    >
      <div className="editor-topbar flex items-center justify-between px-4 py-2">
        <div>
          <h2 className="text-xs font-semibold text-[var(--foreground)]">{activeFileName || "nota.md"}</h2>
          <p className="text-[10px] text-[var(--text-soft)]">{wordCount} palavras</p>
          {addonState.liveSync && (
            <p className="text-[10px] text-emerald-300/90">
              Live Sync: {sessionCode} {lastSyncAt ? `• ${new Date(lastSyncAt).toLocaleTimeString("pt-BR")}` : ""}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {addonState.liveSync && (
            <input
              value={sessionCode}
              onChange={(event) => setSessionCode(event.target.value)}
              className="input-surface h-8 w-32 text-[11px] font-medium"
              placeholder="codigo sala"
            />
          )}

          {addonState.smartSnapshots && (
            <button
              type="button"
              onClick={saveManualSnapshot}
              className="btn-ghost h-8 rounded-md px-3 text-[11px]"
            >
              Salvar snapshot
            </button>
          )}

          {addonState.quickTemplates && (
            <select
              value={templateValue}
              onChange={(event) => {
                setTemplateValue(event.target.value);
                insertTemplate(event.target.value);
              }}
              className="input-surface h-8 max-w-40 text-[11px]"
            >
              <option value="">Inserir template</option>
              {QUICK_TEMPLATES.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.label}
                </option>
              ))}
            </select>
          )}

          {addonState.notionCompanion && (
            <button
              type="button"
              onClick={copyToNotionAndOpen}
              className="btn-ghost h-8 rounded-md px-3 text-[11px]"
            >
              Enviar para Notion
            </button>
          )}

          {addonState.obsidianToolkit && (
            <button
              type="button"
              onClick={insertWikiLink}
              className="btn-ghost h-8 rounded-md px-3 text-[11px]"
            >
              Inserir Wikilink
            </button>
          )}

          <select
            value={model}
            onChange={(event) => setModel(event.target.value)}
            className="input-surface h-8 text-[11px] font-medium"
          >
            {OPENROUTER_MODELS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="custom-scrollbar flex-1 overflow-y-auto bg-[var(--surface)]/10 p-3 md:p-5">
        <div className="mx-auto w-full max-w-4xl">
          {isEditing ? (
            <div className="surface rounded-md p-2 md:p-3">
              <div className="mb-2 flex items-center justify-between border-b border-[var(--surface-border)] pb-2">
                <span className="text-[11px] font-semibold uppercase tracking-widest text-[var(--text-soft)]">
                  edição
                </span>
                <span className="mono text-[11px] text-[var(--text-soft)]">.md</span>
              </div>
              <textarea
                ref={editorRef}
                className="custom-scrollbar min-h-[62vh] w-full resize-none border-0 bg-transparent p-2 font-mono text-[14px] leading-7 text-[var(--foreground)] outline-none"
                value={markdown}
                onChange={(event) => handleMarkdownChange(event.target.value)}
                onBlur={() => setIsEditing(false)}
                placeholder="Escreva seu texto em Markdown..."
                spellCheck={false}
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="surface w-full rounded-md p-5 text-left transition-colors hover:border-[var(--brand)]/60"
            >
              <div className="markdown-content prose max-w-none text-[var(--foreground)]">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdown}</ReactMarkdown>
              </div>
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[var(--surface-border)] bg-[var(--surface)] px-6 py-4">
        <div className="flex gap-2">
          <button
            onClick={() => runAiAction("resumo")}
            disabled={isLoading}
            className="btn-ghost rounded-lg px-4 py-2 text-xs font-medium"
          >
            {isLoading ? "Processando..." : "Resumir com IA"}
          </button>
          <button
            onClick={() => runAiAction("flashcards")}
            disabled={isLoading}
            className="btn-ghost rounded-lg px-4 py-2 text-xs font-medium"
          >
            Gerar Flashcards
          </button>
          <button
            onClick={() => runAiAction("explicacao")}
            disabled={isLoading}
            className="btn-ghost rounded-lg px-4 py-2 text-xs font-medium"
          >
            Explicar Conceito
          </button>
          {addonState.obsidianToolkit && (
            <button
              type="button"
              onClick={insertDailyNote}
              className="btn-ghost rounded-lg px-4 py-2 text-xs font-medium"
            >
              Daily Note
            </button>
          )}
          {addonState.ankiExport && (
            <button
              type="button"
              onClick={exportForAnki}
              className="btn-ghost rounded-lg px-4 py-2 text-xs font-medium"
            >
              Exportar Anki
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {addonState.smartSnapshots && snapshots.length > 0 && (
            <select
              onChange={(event) => {
                const selected = snapshots.find((snapshot) => snapshot.id === event.target.value);
                if (selected) {
                  handleMarkdownChange(selected.content);
                }
              }}
              defaultValue=""
              className="input-surface h-8 max-w-44 text-[11px]"
            >
              <option value="" disabled>
                Restaurar snapshot
              </option>
              {snapshots.map((snapshot) => (
                <option key={snapshot.id} value={snapshot.id}>
                  {snapshot.label}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => setIsEditing((current) => !current)}
            className="btn-ghost rounded-md px-3 py-1.5 text-xs"
          >
            {isEditing ? "Ver preview" : "Editar"}
          </button>

          <button
            onClick={() => handleMarkdownChange("")}
            className="text-xs font-medium text-red-500/70 transition-colors hover:text-red-500"
          >
            Limpar Editor
          </button>
        </div>
      </div>

      {aiResult && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 p-6 backdrop-blur-sm">
          <div className="panel flex h-4/5 w-4/5 flex-col overflow-hidden bg-[var(--panel)] shadow-2xl">
            <div className="flex items-center justify-between border-b p-4">
              <span className="text-sm font-bold uppercase tracking-widest text-[var(--brand)]">Resultado da IA</span>
              <button
                onClick={() => setAiResult("")}
                className="rounded-full bg-[var(--surface)] p-2 transition-hover hover:bg-[var(--surface-border)]"
              >
                x
              </button>
            </div>
            <div className="custom-scrollbar flex-1 overflow-y-auto p-8 text-[var(--foreground)]">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{aiResult}</ReactMarkdown>
            </div>
            <div className="bg-[var(--surface)] p-4 text-right">
              <button
                onClick={() => {
                  handleMarkdownChange(markdown + "\n\n---\n\n" + aiResult);
                  setAiResult("");
                }}
                className="btn-primary"
              >
                Anexar ao Documento
              </button>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="border-t border-red-500/20 bg-red-500/10 px-6 py-2 text-[11px] text-red-500">Erro: {error}</div>
      )}

      {addonFeedback && (
        <div className="border-t border-sky-400/20 bg-sky-500/10 px-6 py-2 text-[11px] text-sky-100">
          {addonFeedback}
        </div>
      )}

      {addonState.obsidianToolkit && wikiLinks.length > 0 && (
        <div className="border-t border-[var(--surface-border)] bg-[var(--surface)]/40 px-6 py-2 text-[11px] text-[var(--text-soft)]">
          Wikilinks detectados: {wikiLinks.slice(0, 8).join(" • ")}
        </div>
      )}
    </section>
  );
}
