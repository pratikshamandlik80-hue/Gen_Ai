import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import HeroSection from "@/components/site/HeroSection";
import HowItWorks from "@/components/site/sections/HowItWorks";
import Features from "@/components/site/sections/Features";
import Safety from "@/components/site/sections/Safety";
import Stories from "@/components/site/sections/Stories";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "HeartSync AI — Casual dating for people who are upfront" },
      {
        name: "description",
        content:
          "HeartSync AI is casual dating for 18–24s who are honest about what they want. Verified profiles, real compatibility and chat that only opens when you both like each other.",
      },
    ],
  }),
  component: LandingPage,
});

function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="relative bg-[#180626]">
        <SiteHeader />
      </div>
      <HeroSection />
      <HowItWorks />
      <Features />
      <Safety />
      <Stories />

      <section className="relative overflow-hidden bg-[#180626] py-20 sm:py-24">
        <div className="absolute inset-0 bg-brand-soft opacity-40" aria-hidden="true" />
        <div className="relative mx-auto flex w-full max-w-3xl flex-col items-center px-5 text-center sm:px-6">
          <h2 className="font-display text-3xl leading-tight text-white sm:text-5xl">
            Your story starts with one <span className="italic text-pink-300">connection</span>
          </h2>
          <p className="mt-4 max-w-xl text-[0.98rem] leading-relaxed text-white/70">
            Join free, build a profile in a few minutes, and start meeting people who are on the same page as you.
          </p>
          <Link
            to="/register"
            className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 text-sm font-semibold text-[#1b0729] transition-transform hover:scale-[1.03]"
          >
            Create your free account
            <ArrowRight className="h-4 w-4" />
          </Link>
          <p className="mt-4 text-xs uppercase tracking-[0.16em] text-white/40">18+ only</p>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}