// Full-screen card shared by the auth pages, on a colourful modern backdrop.
// The card keeps the theme tokens so it stays readable in light and dark.
export function AuthLayout({ icon: Icon, title, subtitle, footer, children }) {
  return (
    <div className="auth-shell flex min-h-screen items-center justify-center px-4 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))] text-foreground">
      <div className="auth-rise w-full max-w-md">
        <div className="mb-7 text-center">
          <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-gradient shadow-[0_18px_50px_-20px_rgba(255,64,129,0.85)]">
            <Icon className="h-7 w-7 text-white" aria-hidden="true" />
          </div>
          <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>}
        </div>

        <div className="glass rounded-3xl border border-border/70 p-7 shadow-[0_40px_120px_-60px_rgba(24,6,38,0.9)] sm:p-8">
          {children}
        </div>

        {footer && <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div>}

        <p className="mt-8 text-center text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground/80">
          HeartSync AI · 18+ only
        </p>
      </div>
    </div>
  );
}