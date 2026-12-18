import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";

export default function LegalPage({ title, intro, sections }) {
  return (
    <div className="min-h-screen bg-background">
      <div className="relative bg-[#180626]">
        <SiteHeader />
      </div>
      <article className="mx-auto w-full max-w-3xl px-5 py-16 sm:px-6">
        <h1 className="font-display text-3xl sm:text-5xl">{title}</h1>
        {intro && <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{intro}</p>}
        <p className="mt-2 text-xs uppercase tracking-[0.16em] text-muted-foreground">Last updated 15 December 2026</p>

        <div className="mt-10 space-y-8">
          {sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-base font-semibold">{section.heading}</h2>
              {section.paragraphs?.map((paragraph) => (
                <p key={paragraph} className="mt-2.5 text-sm leading-relaxed text-foreground/80">{paragraph}</p>
              ))}
              {section.bullets && (
                <ul className="mt-3 space-y-2">
                  {section.bullets.map((bullet) => (
                    <li key={bullet} className="flex gap-2 text-sm leading-relaxed text-foreground/80">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                      {bullet}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <p className="mt-12 rounded-2xl border border-border bg-card p-4 text-xs leading-relaxed text-muted-foreground">
          HeartSync AI is a demonstration dating platform. Questions about this policy can be sent to the app owner
          through the contact details they publish on their website.
        </p>
      </article>
      <SiteFooter />
    </div>
  );
}