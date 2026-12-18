import { Link } from "@tanstack/react-router";
import { EyeOff, Lock, ShieldCheck, UserX, Flag, BadgeCheck } from "lucide-react";

const POINTS = [
  {
    icon: BadgeCheck,
    title: "Verified, 18+ only",
    body: "Every account is email-verified and date of birth is checked at sign-up. Under-18s cannot join.",
  },
  {
    icon: EyeOff,
    title: "Private details stay private",
    body: "Your email, phone and exact location are never shown to other members. Only your city and state are visible.",
  },
  {
    icon: UserX,
    title: "Block anyone, instantly",
    body: "Blocking removes someone from your discovery, your chats and your life on HeartSync AI. They are not told.",
  },
  {
    icon: Flag,
    title: "Report in two taps",
    body: "Reports go straight to our moderation queue. Repeat offenders are suspended, and severe cases are banned.",
  },
  {
    icon: Lock,
    title: "Conversations are yours",
    body: "Only you and your match can read a chat. Messages cannot be opened by anyone else on the platform.",
  },
  {
    icon: ShieldCheck,
    title: "Visibility on your terms",
    body: "Hide your profile from discovery whenever you want, and delete your account and data at any time.",
  },
];

export default function Safety() {
  return (
    <section id="safety" className="bg-background py-24 sm:py-28">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-6">
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Safety &amp; privacy</p>
            <h2 className="mt-4 font-display text-3xl leading-tight sm:text-5xl">
              Dating should feel <span className="text-gradient italic">safe</span>
            </h2>
            <p className="mt-4 text-[0.98rem] leading-relaxed text-muted-foreground">
              HeartSync AI is built so that you control who sees you, who can reach you, and what they know about you.
              Every report is reviewed by a real person.
            </p>
            <Link
              to="/register"
              className="mt-7 inline-flex h-11 items-center rounded-full bg-brand-gradient px-6 text-sm font-semibold text-white transition-transform hover:scale-[1.02]"
            >
              Join the community
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {POINTS.map(({ icon: Icon, title, body }) => (
              <div key={title} className="rounded-3xl border border-border bg-card p-6">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-secondary/12 text-secondary">
                  <Icon className="h-[1.15rem] w-[1.15rem]" strokeWidth={1.8} />
                </span>
                <h3 className="mt-4 text-sm font-semibold">{title}</h3>
                <p className="mt-1.5 text-[0.83rem] leading-relaxed text-muted-foreground">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}