import { ADDON_CATALOG, type AddonId, type AddonState } from "@/lib/addons";

type Props = {
  addonState: AddonState;
  onToggle: (id: AddonId) => void;
  className?: string;
};

export function AddonsPanel({ addonState, onToggle, className }: Props) {
  return (
    <section className={`panel fade-up mt-6 p-5 lg:p-6 ${className || ""}`} style={{ animationDelay: "120ms" }}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold tracking-tight">Hub de Addons</h2>
        <span className="mono rounded-full surface px-3 py-1 text-xs text-[var(--text-soft)]">
          {Object.values(addonState).filter(Boolean).length} ativo(s)
        </span>
      </div>

      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        {ADDON_CATALOG.map((addon) => {
          const enabled = addonState[addon.id];

          return (
            <article key={addon.id} className="surface rounded-lg p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-[var(--foreground)]">{addon.name}</p>
                  <p className="mono text-[10px] text-[var(--text-soft)]">{addon.badge}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggle(addon.id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all ${
                    enabled
                      ? "bg-emerald-500/20 text-emerald-200 border border-emerald-300/30"
                      : "bg-[var(--surface)] text-[var(--text-soft)] border border-[var(--surface-border)]"
                  }`}
                >
                  {enabled ? "Ligado" : "Desligado"}
                </button>
              </div>
              <p className="text-xs text-[var(--text-soft)]">{addon.description}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
