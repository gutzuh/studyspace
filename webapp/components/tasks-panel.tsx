"use client";

import { useMemo, useState } from "react";
import type { StudyTask, TaskPriority } from "@/types/study";

const initialTasks: StudyTask[] = [
  {
    id: "task-1",
    title: "Revisar calculo vetorial",
    dueDate: "2026-03-26",
    category: "Matematica",
    priority: "alta",
    completed: false,
  },
  {
    id: "task-2",
    title: "Rascunhar introducao do artigo",
    dueDate: "2026-03-29",
    category: "Metodologia",
    priority: "media",
    completed: false,
  },
  {
    id: "task-3",
    title: "Assistir aula gravada de estatistica",
    dueDate: "2026-03-25",
    category: "Estatistica",
    priority: "baixa",
    completed: true,
  },
];

const priorityStyles: Record<TaskPriority, string> = {
  baixa: "bg-emerald-500/15 text-emerald-100 border-emerald-300/40",
  media: "bg-amber-500/15 text-amber-100 border-amber-300/40",
  alta: "bg-rose-500/15 text-rose-100 border-rose-300/40",
};

type Props = {
  deepWork: boolean;
};

export function TasksPanel({ deepWork }: Props) {
  const [tasks, setTasks] = useState<StudyTask[]>(initialTasks);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Geral");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("media");

  const pendingCount = useMemo(
    () => tasks.filter((task) => !task.completed).length,
    [tasks],
  );

  function addTask() {
    if (!title.trim() || !dueDate) {
      return;
    }

    const newTask: StudyTask = {
      id: `task-${crypto.randomUUID()}`,
      title: title.trim(),
      dueDate,
      category: category.trim() || "Geral",
      priority,
      completed: false,
    };

    setTasks((current) => [newTask, ...current]);
    setTitle("");
    setCategory("Geral");
    setDueDate("");
    setPriority("media");
  }

  function toggleTask(id: string) {
    setTasks((current) =>
      current.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task,
      ),
    );
  }

  function removeTask(id: string) {
    setTasks((current) => current.filter((task) => task.id !== id));
  }

  return (
    <section className="panel fade-up p-5 lg:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold tracking-tight">Painel de tarefas</h2>
        <span className="mono rounded-full surface px-3 py-1 text-xs text-[var(--text-soft)]">
          {pendingCount} pendente(s)
        </span>
      </div>

      {!deepWork && (
        <div className="mb-4 grid grid-cols-1 gap-2 md:grid-cols-4">
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Nova tarefa"
            className="input-surface rounded-lg px-3 py-2 text-sm"
          />
          <input
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            placeholder="Categoria"
            className="input-surface rounded-lg px-3 py-2 text-sm"
          />
          <input
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
            type="date"
            className="input-surface rounded-lg px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <select
              value={priority}
              onChange={(event) => setPriority(event.target.value as TaskPriority)}
              className="input-surface w-full rounded-lg px-3 py-2 text-sm"
            >
              <option value="baixa">Prioridade baixa</option>
              <option value="media">Prioridade media</option>
              <option value="alta">Prioridade alta</option>
            </select>
            <button
              onClick={addTask}
              className="btn-primary rounded-lg px-4 py-2 text-sm font-semibold"
              type="button"
            >
              Add
            </button>
          </div>
        </div>
      )}

      <ul className="space-y-2">
        {tasks.map((task) => (
          <li
            key={task.id}
            className="surface flex items-start justify-between gap-3 rounded-lg p-3"
          >
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={task.completed}
                onChange={() => toggleTask(task.id)}
                className="mt-1 h-4 w-4 accent-[var(--accent)]"
              />
              <div>
                <p
                  className={`font-medium ${task.completed ? "line-through text-[var(--text-soft)]" : "text-[var(--foreground)]"}`}
                >
                  {task.title}
                </p>
                <p className="mt-1 text-xs text-[var(--text-soft)]">
                  {task.category} • prazo {task.dueDate}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`rounded-full border px-2 py-1 text-xs font-semibold ${priorityStyles[task.priority]}`}
              >
                {task.priority}
              </span>
              <button
                onClick={() => removeTask(task.id)}
                className="text-xs text-[var(--text-soft)] transition hover:text-[var(--foreground)]"
                type="button"
              >
                remover
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}