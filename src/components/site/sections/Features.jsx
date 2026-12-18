import { Heart, MessageCircle, SlidersHorizontal, Sparkles, Zap, ShieldCheck } from "lucide-react";

const FEATURES = [
  {
    icon: Sparkles,
    title: "Compatibility, not guesswork",
    body: "Interests, lifestyle and relationship goals are weighed against your preferences to surface people you'll click with.",
  },
  {
    icon: Heart,
    title: "Mutual matches only",
    body: "A like stays private until it's returned. When it is, you both find out at the same moment.",
  },
  {
    icon: MessageCircle,
    title: "Chat that feels live",
    body: "Messages arrive instantly with typing indicators, read receipts and photo sharing built in.",
  },
  {
    icon: SlidersHorizontal,
    title: "Filters that respect you",
    body: "Set your age range, distance, interests and goals once. Discovery follows them every time.",
  },
  {
    icon: Zap,
    title: "Super Likes that land",
    body: "Stand out when it matters. Premium members get more of them, plus a boost on their profile.",
  },
  {
    icon: ShieldCheck,
    title: "Safety by default",
    body: "Report, block and control visibility in a tap. Contact details are never shared with anyone.",
  },
];

export default function Features() {
  return (
    <section id="features" className="relative overflow-hidden bg-muted/40 py-24 sm:py-28">
      <div className="absolute inset-0 bg-brand-soft opacity-70" aria-hidden="true" />
      <div className="relative mx-auto w-full max-w-6xl px-5 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Features</p>
            <h2 className="mt-4 font-display text-3xl leading-tight sm:text-5xl">
              Everything you need to <span className="text-gradient italic">actually connect</span>
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            Built for 18–24s across India who want easy, honest casual dating without the games.
          </p>
        </div>

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div
              key={title}
              className="rounded-3xl border border-border bg-card/80 p-6 backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-30px_rgba(120,40,160,0.55)]"
            >
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary/10 text-primary">
                <Icon className="h-5 w-5" strokeWidth={1.8} />
              </span>
              <h3 className="mt-5 text-base font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}