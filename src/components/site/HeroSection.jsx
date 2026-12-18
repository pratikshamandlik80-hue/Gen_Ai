import { Link } from "@tanstack/react-router";
import { BadgeCheck, Heart, ShieldCheck, Sparkles, Lock } from "lucide-react";

const TRUST = [
  { icon: BadgeCheck, big: "VERIFIED", small: "MEMBERS" },
  { icon: ShieldCheck, big: "Photo", small: "MODERATED" },
  { icon: Sparkles, big: "AI", small: "MATCH ENGINE" },
  { icon: Heart, big: "Real", small: "INTENTIONS" },
  { icon: Lock, big: "PRIVATE", small: "BY DESIGN" },
];

export default function HeroSection() {
  return (
    <section className="hero-shell" aria-label="HeartSync AI — find your connection">
      <div className="hero-bg" aria-hidden="true">
        <div className="hero-rings" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-[calc(100svh-4rem)] w-full max-w-6xl flex-col justify-between gap-14 px-5 pb-10 pt-14 sm:px-6 sm:pt-20">
        <div className="flex flex-col items-center gap-7 text-center">
          <span className="hero-rise hero-rise-1 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-white/85 backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-pink-300" />
            Dating for 18–24s, done properly
          </span>

          <h1 className="hero-rise hero-rise-2 max-w-4xl font-display text-[2.6rem] leading-[1.05] text-white sm:text-6xl lg:text-[4.6rem]">
            Your Story Starts With
            <br className="hidden sm:block" />{" "}
            <span className="italic text-transparent bg-clip-text bg-gradient-to-r from-pink-300 via-fuchsia-200 to-violet-300">
              One Connection.
            </span>
          </h1>

          <p className="hero-rise hero-rise-3 max-w-2xl text-[0.98rem] leading-relaxed text-white/72 sm:text-lg">
            HeartSync AI is casual dating for 18–24s across India who are upfront about what they want. Verified
            profiles, honest compatibility, and conversations that actually go somewhere.
          </p>

          <div className="hero-rise hero-rise-4 flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row sm:gap-4">
            <Link
              to="/register"
              className="inline-flex h-12 w-full min-w-[190px] items-center justify-center rounded-full bg-brand-gradient px-8 text-[0.95rem] font-semibold text-white shadow-[0_18px_40px_-16px_rgba(255,64,129,0.9)] transition-transform duration-200 hover:scale-[1.03] active:scale-[0.99] sm:w-auto"
            >
              Join free today
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex h-12 w-full min-w-[190px] items-center justify-center rounded-full border border-white/30 px-8 text-[0.95rem] font-semibold text-white transition-colors duration-200 hover:border-white hover:bg-white hover:text-[#1b0729] sm:w-auto"
            >
              See how it works
            </a>
          </div>

          <p className="hero-rise hero-rise-5 text-xs font-medium uppercase tracking-[0.16em] text-white/45">
            Free to join · 18+ only · No credit card needed
          </p>
        </div>

        <div className="hero-rise hero-rise-5 grid grid-cols-2 justify-items-center gap-x-6 gap-y-8 border-t border-white/10 pt-8 sm:grid-cols-5 sm:gap-4">
          {TRUST.map(({ icon: Icon, big, small }) => (
            <div key={small} className="flex items-center gap-2.5 text-white/75">
              <Icon className="h-5 w-5 shrink-0" strokeWidth={1.6} />
              <div className="text-left leading-none">
                <span className="block text-[0.9rem] font-semibold tracking-tight">{big}</span>
                <span className="mt-1 block text-[0.55rem] font-medium tracking-[0.24em] text-white/50">{small}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}