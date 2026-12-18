const STORIES = [
  {
    quote:
      "I'd deleted three dating apps before this one. The filters actually work, so I wasn't wasting evenings on people who wanted something completely different.",
    name: "Aanya, 23",
    place: "Pune",
    initials: "A",
  },
  {
    quote:
      "We matched on a Tuesday and spent four hours talking about films. Three months later we still haven't run out of things to say.",
    name: "Rohit, 24",
    place: "Bengaluru",
    initials: "R",
  },
  {
    quote:
      "What sold me was how quiet it is. No spam, no random messages. Only people I'd already matched with can talk to me.",
    name: "Meera, 21",
    place: "Mumbai",
    initials: "M",
  },
];

export default function Stories() {
  return (
    <section id="stories" className="bg-muted/40 py-24 sm:py-28">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Member stories</p>
            <h2 className="mt-4 font-display text-3xl leading-tight sm:text-5xl">
              Connections that <span className="text-gradient italic">started here</span>
            </h2>
          </div>
          <span className="w-fit rounded-full border border-border bg-card px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Sample content
          </span>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {STORIES.map((s) => (
            <figure key={s.name} className="flex h-full flex-col justify-between rounded-3xl border border-border bg-card p-7">
              <blockquote className="text-[0.95rem] leading-relaxed text-foreground/85">“{s.quote}”</blockquote>
              <figcaption className="mt-6 flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-brand-gradient text-sm font-bold text-white">
                  {s.initials}
                </span>
                <div>
                  <p className="text-sm font-semibold">{s.name}</p>
                  <p className="text-xs text-muted-foreground">{s.place}</p>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>

        <p className="mt-6 text-xs text-muted-foreground">
          These are illustrative sample stories written for this page, not real member testimonials.
        </p>
      </div>
    </section>
  );
}