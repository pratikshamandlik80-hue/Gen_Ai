const STEPS = [
  {
    n: "01",
    title: "Create your profile",
    body: "Tell us who you are, what you're into and what you're looking for. A few honest details beat a perfect photo every time.",
  },
  {
    n: "02",
    title: "Discover real people",
    body: "Swipe through profiles that already match your age range, distance and interests, so every card is worth a look.",
  },
  {
    n: "03",
    title: "Match and talk",
    body: "When you both like each other it's a match. Chat opens instantly, and nobody outside your match can message you.",
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="bg-background py-24 sm:py-28">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">How it works</p>
          <h2 className="mt-4 font-display text-3xl leading-tight sm:text-5xl">
            Three steps between you and <span className="text-gradient italic">something real</span>
          </h2>
          <p className="mt-4 text-[0.98rem] leading-relaxed text-muted-foreground">
            No games, no dead-end chats. HeartSync AI is built so that the people you see are the people you'd
            actually want to meet.
          </p>
        </div>

        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {STEPS.map((step) => (
            <div
              key={step.n}
              className="group relative overflow-hidden rounded-3xl border border-border bg-card p-7 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-[0_24px_60px_-32px_rgba(120,40,160,0.5)]"
            >
              <div className="absolute -right-6 -top-8 font-display text-[7rem] leading-none text-primary/10 transition-colors group-hover:text-primary/20">
                {step.n}
              </div>
              <div className="relative">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-gradient text-sm font-bold text-white">
                  {step.n}
                </span>
                <h3 className="mt-6 text-lg font-semibold">{step.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}