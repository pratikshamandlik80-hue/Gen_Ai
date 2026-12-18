import { Link } from "@tanstack/react-router";
import { Logo } from "@/components/brand/Logo";

const YEAR = 2026;

export default function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card/60">
      <div className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Logo />
            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
              Find your connection. Create your story. HeartSync AI is a members-only dating community for adults 18 and over.
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Explore</p>
            <ul className="space-y-2 text-sm">
              <li><a className="text-foreground/80 transition-colors hover:text-primary" href="/#how-it-works">How it works</a></li>
              <li><a className="text-foreground/80 transition-colors hover:text-primary" href="/#features">Features</a></li>
              <li><a className="text-foreground/80 transition-colors hover:text-primary" href="/#safety">Safety &amp; privacy</a></li>
              <li><a className="text-foreground/80 transition-colors hover:text-primary" href="/#stories">Member stories</a></li>
            </ul>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Account</p>
            <ul className="space-y-2 text-sm">
              <li><Link className="text-foreground/80 transition-colors hover:text-primary" to="/register">Create account</Link></li>
              <li><Link className="text-foreground/80 transition-colors hover:text-primary" to="/login">Log in</Link></li>
              <li><Link className="text-foreground/80 transition-colors hover:text-primary" to="/forgot-password">Forgot password</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Legal</p>
            <ul className="space-y-2 text-sm">
              <li><Link className="text-foreground/80 transition-colors hover:text-primary" to="/privacy">Privacy Policy</Link></li>
              <li><Link className="text-foreground/80 transition-colors hover:text-primary" to="/terms">Terms &amp; Conditions</Link></li>
            </ul>
            <p className="pt-2 text-xs leading-relaxed text-muted-foreground">
              Only adults 18+ may register. Report anything that feels unsafe.
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {YEAR} HeartSync AI. All rights reserved.</p>
          <p>Made for people who want something real.</p>
        </div>
      </div>
    </footer>
  );
}