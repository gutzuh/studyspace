import type { ScheduleEvent } from "@/types/study";

const events: ScheduleEvent[] = [
  {
    id: "ev-1",
    title: "Aula: Algoritmos Avancados",
    date: "2026-03-25",
    time: "08:30",
    type: "aula",
  },
  {
    id: "ev-2",
    title: "Entrega: Projeto de BD",
    date: "2026-03-28",
    time: "23:59",
    type: "entrega",
  },
  {
    id: "ev-3",
    title: "Prova: Fisica II",
    date: "2026-03-30",
    time: "10:00",
    type: "prova",
  },
];

const eventTypeStyle: Record<ScheduleEvent["type"], string> = {
  aula: "bg-sky-500/15 text-sky-100 border-sky-300/40",
  entrega: "bg-orange-500/15 text-orange-100 border-orange-300/40",
  prova: "bg-rose-500/15 text-rose-100 border-rose-300/40",
};

export function SchedulePanel() {
  return (
    <section className="panel fade-up p-5 lg:p-6" style={{ animationDelay: "60ms" }}>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-bold tracking-tight">Cronograma academico</h2>
        <span className="mono text-xs text-[var(--text-soft)]">Semana atual</span>
      </div>

      <div className="space-y-2">
        {events.map((event) => (
          <article
            key={event.id}
            className="surface rounded-lg p-3"
          >
            <div className="mb-2 flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-[var(--foreground)]">{event.title}</h3>
              <span
                className={`rounded-full border px-2 py-1 text-xs font-semibold ${eventTypeStyle[event.type]}`}
              >
                {event.type}
              </span>
            </div>
            <p className="mono text-xs text-[var(--text-soft)]">
              {event.date} • {event.time}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}