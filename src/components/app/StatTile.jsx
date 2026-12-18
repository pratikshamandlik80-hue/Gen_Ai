export default function StatTile({ label, value, hint, icon: Icon, accent = "primary" }) {
  return (
    <div className="rounded-3xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <p className="text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
        {Icon && (
          <span className={`grid h-7 w-7 place-items-center rounded-lg ${accent === "primary" ? "bg-primary/10 text-primary" : "bg-secondary/12 text-secondary"}`}>
            <Icon className="h-3.5 w-3.5" strokeWidth={2} />
          </span>
        )}
      </div>
      <p className="mt-2 font-display text-3xl leading-none">{value}</p>
      {hint && <p className="mt-1.5 text-[0.7rem] text-muted-foreground">{hint}</p>}
    </div>
  );
}