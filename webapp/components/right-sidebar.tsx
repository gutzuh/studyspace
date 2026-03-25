"use client";

import { useEffect, useMemo, useState } from "react";
import type { AddonState } from "@/lib/addons";
import type { ScheduleEvent } from "@/types/study";

const days = ["D", "S", "T", "Q", "Q", "S", "S"];
const monthFormatter = new Intl.DateTimeFormat("pt-BR", { month: "short", year: "numeric" });
const dayFormatter = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" });

type Props = {
  addonState: AddonState;
  wordCount: number;
  events: ScheduleEvent[];
  onCreateEvent: (event: Omit<ScheduleEvent, "id">) => void;
};

const platformLinks = [
  { name: "Google Classroom", href: "https://classroom.google.com" },
  { name: "Notion", href: "https://www.notion.so" },
  { name: "Obsidian", href: "https://obsidian.md" },
  { name: "AnkiWeb", href: "https://ankiweb.net" },
  { name: "Coursera", href: "https://www.coursera.org" },
  { name: "Khan Academy", href: "https://pt.khanacademy.org" },
  { name: "Google Docs", href: "https://docs.google.com" },
];

export function RightSidebar({ addonState, wordCount, events, onCreateEvent }: Props) {
  const [energy, setEnergy] = useState(60);
  const [happiness, setHappiness] = useState(60);
  const [minutes, setMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [sessionStartedAt, setSessionStartedAt] = useState(() => Date.now());
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [eventTitle, setEventTitle] = useState("");
  const [eventDate, setEventDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [eventTime, setEventTime] = useState("19:00");
  const [eventType, setEventType] = useState<ScheduleEvent["type"]>("aula");
  const [selectedDate, setSelectedDate] = useState<string>(() => new Date().toISOString().slice(0, 10));

  const petLevel = useMemo(() => Math.max(1, Math.floor(wordCount / 120) + 1), [wordCount]);
  const effectiveEnergy = useMemo(
    () => Math.min(100, energy + Math.floor(wordCount / 180)),
    [energy, wordCount],
  );
  const effectiveHappiness = useMemo(
    () => Math.min(100, happiness + Math.floor(wordCount / 240)),
    [happiness, wordCount],
  );
  const mood = useMemo(
    () => Math.round((effectiveEnergy + effectiveHappiness) / 2),
    [effectiveEnergy, effectiveHappiness],
  );

  const sessionMinutes = useMemo(
    () => Math.max(1, Math.floor((nowMs - sessionStartedAt) / 60000)),
    [nowMs, sessionStartedAt],
  );
  const wordsPerMinute = useMemo(
    () => Math.round((wordCount / sessionMinutes) * 10) / 10,
    [wordCount, sessionMinutes],
  );

  useEffect(() => {
    if (!addonState.focusSprint || !running) {
      return;
    }

    const timer = window.setInterval(() => {
      setSecondsLeft((current) => {
        if (current <= 1) {
          setRunning(false);
          return 0;
        }
        return current - 1;
      });
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [addonState.focusSprint, running]);

  useEffect(() => {
    if (!addonState.sessionInsights) {
      return;
    }

    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30000);

    return () => {
      window.clearInterval(timer);
    };
  }, [addonState.sessionInsights]);

  function resetTimer(nextMinutes = minutes) {
    setRunning(false);
    setSecondsLeft(nextMinutes * 60);
  }

  const timerLabel = `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(
    secondsLeft % 60,
  ).padStart(2, "0")}`;

  const currentMonthKey = `${calendarMonth.getFullYear()}-${String(calendarMonth.getMonth() + 1).padStart(2, "0")}`;
  const eventDates = useMemo(() => {
    const inMonth = events.filter((event) => event.date.startsWith(currentMonthKey));
    return new Set(inMonth.map((event) => event.date));
  }, [currentMonthKey, events]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1);
    const daysInMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate();
    const offset = firstDay.getDay();
    const cells: Array<{ date: string | null; label: string }> = [];

    for (let i = 0; i < offset; i += 1) {
      cells.push({ date: null, label: "" });
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = `${calendarMonth.getFullYear()}-${String(calendarMonth.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      cells.push({ date, label: `${day}` });
    }

    while (cells.length % 7 !== 0) {
      cells.push({ date: null, label: "" });
    }

    return cells;
  }, [calendarMonth]);

  const upcomingEvents = useMemo(
    () =>
      [...events]
        .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`))
        .slice(0, 5),
    [events],
  );

  const eventsForSelectedDate = useMemo(
    () =>
      [...events]
        .filter((event) => event.date === selectedDate)
        .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`)),
    [events, selectedDate],
  );

  function submitEvent() {
    if (!eventTitle.trim() || !eventDate || !eventTime) {
      return;
    }

    onCreateEvent({
      title: eventTitle.trim(),
      date: eventDate,
      time: eventTime,
      type: eventType,
    });
    setEventTitle("");
  }

  return (
    <aside className="obsidian-right panel p-2.5">
      <div className="surface mb-2 rounded-md p-2">
        <div className="mb-2 flex items-center justify-between">
          <button
            type="button"
            onClick={() =>
              setCalendarMonth(
                (current) => new Date(current.getFullYear(), current.getMonth() - 1, 1),
              )
            }
            className="btn-ghost rounded px-1.5 py-1 text-[11px]"
          >
            ←
          </button>
          <p className="text-xs font-semibold capitalize">{monthFormatter.format(calendarMonth)}</p>
          <button
            type="button"
            onClick={() =>
              setCalendarMonth(
                (current) => new Date(current.getFullYear(), current.getMonth() + 1, 1),
              )
            }
            className="btn-ghost rounded px-1.5 py-1 text-[11px]"
          >
            →
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[11px]">
          {days.map((day, index) => (
            <span key={`${day}-${index}`} className="text-[var(--text-soft)]">
              {day}
            </span>
          ))}
          {calendarCells.map((cell, index) => {
            if (!cell.date) {
              return (
                <span key={`empty-${index}`} className="text-transparent">
                  .
                </span>
              );
            }

            const isToday = cell.date === new Date().toISOString().slice(0, 10);
            const isSelected = cell.date === selectedDate;
            const hasEvent = eventDates.has(cell.date);

            return (
              <button
                key={`${cell.date}-${index}`}
                type="button"
                onClick={() => {
                  setSelectedDate(cell.date || "");
                  setEventDate(cell.date || "");
                }}
                className={`rounded py-1 transition ${
                  isSelected
                    ? "border border-[var(--brand)] bg-[var(--brand)]/20 text-[var(--foreground)]"
                    : isToday
                      ? "bg-[var(--brand)] text-white"
                      : hasEvent
                        ? "bg-[var(--accent)]/20 text-[var(--foreground)]"
                        : "text-[var(--foreground)] hover:bg-[var(--surface)]"
                }`}
                title={cell.date}
              >
                {cell.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="surface mb-2 rounded-md p-2">
        <p className="mb-2 text-xs font-semibold">
          {selectedDate ? `Eventos em ${dayFormatter.format(new Date(`${selectedDate}T00:00:00`))}` : "Eventos proximos"}
        </p>
        <ul className="space-y-1.5 text-xs text-[var(--text-soft)]">
          {eventsForSelectedDate.length === 0 && <li>Nenhum evento nesse dia.</li>}
          {eventsForSelectedDate.map((event) => (
            <li key={event.id}>
              {dayFormatter.format(new Date(`${event.date}T00:00:00`))} {event.time} • {event.title}
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => setSelectedDate("")}
          className="btn-ghost mt-2 rounded-md px-2 py-1 text-[11px]"
        >
          Ver proximos 5 eventos
        </button>
        {!selectedDate && (
          <ul className="mt-2 space-y-1 text-[11px] text-[var(--text-soft)]">
            {upcomingEvents.map((event) => (
              <li key={`upcoming-${event.id}`}>
                {dayFormatter.format(new Date(`${event.date}T00:00:00`))} {event.time} • {event.title}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-2 space-y-1.5">
          <input
            value={eventTitle}
            onChange={(event) => setEventTitle(event.target.value)}
            placeholder="Novo evento"
            className="input-surface h-8 w-full text-[11px]"
          />
          <div className="grid grid-cols-2 gap-1.5">
            <input
              value={eventDate}
              onChange={(event) => setEventDate(event.target.value)}
              type="date"
              className="input-surface h-8 w-full text-[11px]"
            />
            <input
              value={eventTime}
              onChange={(event) => setEventTime(event.target.value)}
              type="time"
              className="input-surface h-8 w-full text-[11px]"
            />
          </div>
          <div className="grid grid-cols-[1fr_auto] gap-1.5">
            <select
              value={eventType}
              onChange={(event) => setEventType(event.target.value as ScheduleEvent["type"])}
              className="input-surface h-8 w-full text-[11px]"
            >
              <option value="aula">Aula</option>
              <option value="entrega">Entrega</option>
              <option value="prova">Prova</option>
            </select>
            <button type="button" onClick={submitEvent} className="btn-ghost rounded-md px-2 py-1 text-[11px]">
              Salvar
            </button>
          </div>
        </div>
      </div>

      <div className="surface rounded-md p-2">
        <p className="mb-2 text-xs font-semibold">IA rapida</p>
        <div className="grid gap-1.5">
          <button type="button" className="btn-ghost rounded-md px-2 py-1.5 text-xs text-left">
            /resumir secao
          </button>
          <button type="button" className="btn-ghost rounded-md px-2 py-1.5 text-xs text-left">
            /gerar flashcards
          </button>
          <button type="button" className="btn-ghost rounded-md px-2 py-1.5 text-xs text-left">
            /explicar conceito
          </button>
        </div>
      </div>

      {addonState.studyPets && (
        <div className="surface mt-2 rounded-md p-2">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold">Pet de estudo</p>
            <span className="mono text-[11px] text-[var(--text-soft)]">Lv {petLevel}</span>
          </div>
          <p className="mb-2 text-2xl">{mood > 75 ? "(=^.^=)" : mood > 45 ? "(=o.o=)" : "(=x.x=)"}</p>
          <p className="mb-2 text-[11px] text-[var(--text-soft)]">
            Humor {mood}% • palavras {wordCount}
          </p>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setEnergy((current) => Math.min(100, current + 10))}
              className="btn-ghost rounded-md px-2 py-1 text-[11px]"
            >
              Alimentar
            </button>
            <button
              type="button"
              onClick={() => setHappiness((current) => Math.min(100, current + 10))}
              className="btn-ghost rounded-md px-2 py-1 text-[11px]"
            >
              Brincar
            </button>
          </div>
        </div>
      )}

      {addonState.platformBridge && (
        <div className="surface mt-2 rounded-md p-2">
          <p className="mb-2 text-xs font-semibold">Integracoes de estudo</p>
          <ul className="space-y-1.5">
            {platformLinks.map((platform) => (
              <li key={platform.name}>
                <a
                  href={platform.href}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-ghost block rounded-md px-2 py-1 text-xs"
                >
                  Abrir {platform.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {addonState.focusSprint && (
        <div className="surface mt-2 rounded-md p-2">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold">Focus Sprint</p>
            <span className="mono text-[11px] text-[var(--text-soft)]">Pomodoro</span>
          </div>
          <p className="mb-2 text-lg font-semibold text-[var(--foreground)]">{timerLabel}</p>
          <div className="mb-2 flex gap-1.5">
            {[15, 25, 45].map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setMinutes(option);
                  resetTimer(option);
                }}
                className={`rounded-md px-2 py-1 text-[11px] ${
                  minutes === option
                    ? "bg-[var(--brand)] text-white"
                    : "btn-ghost border border-[var(--surface-border)]"
                }`}
              >
                {option}m
              </button>
            ))}
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setRunning((current) => !current)}
              className="btn-ghost rounded-md px-2 py-1 text-[11px]"
            >
              {running ? "Pausar" : "Iniciar"}
            </button>
            <button
              type="button"
              onClick={() => resetTimer()}
              className="btn-ghost rounded-md px-2 py-1 text-[11px]"
            >
              Reset
            </button>
          </div>
        </div>
      )}

      {addonState.sessionInsights && (
        <div className="surface mt-3 rounded-lg p-2.5">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold">Session Insights</p>
            <span className="mono text-[11px] text-[var(--text-soft)]">AO VIVO</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-md border border-[var(--surface-border)] p-2">
              <p className="text-[10px] text-[var(--text-soft)]">Ritmo</p>
              <p className="font-semibold text-[var(--foreground)]">{wordsPerMinute} ppm</p>
            </div>
            <div className="rounded-md border border-[var(--surface-border)] p-2">
              <p className="text-[10px] text-[var(--text-soft)]">Tempo</p>
              <p className="font-semibold text-[var(--foreground)]">{sessionMinutes} min</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSessionStartedAt(Date.now())}
            className="btn-ghost mt-2 rounded-md px-2 py-1 text-[11px]"
          >
            Reiniciar sessao
          </button>
        </div>
      )}
    </aside>
  );
}