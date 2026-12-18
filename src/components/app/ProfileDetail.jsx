import { Image } from "@/components/ui/image";
import { Badge } from "@/components/ui/badge";
import { MapPin, Briefcase, GraduationCap, Languages, Heart, Dumbbell } from "lucide-react";
import { initialsOf } from "@/lib/profile-utils";
import { distanceLabel } from "@/lib/profile-options";

function Section({ title, children }) {
  return (
    <section className="surface p-5">
      <h3 className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{title}</h3>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export default function ProfileDetail({ profile, actions, showPreferences = false }) {
  const photos = profile.photos ?? [];

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-3xl border border-border bg-muted">
        <div className="relative aspect-[4/3] w-full sm:aspect-[16/8]">
          {photos[0] ? (
            <Image src={photos[0]} alt={profile.full_name} className="h-full w-full object-cover" fittingType="fill" />
          ) : (
            <div className="grid h-full w-full place-items-center bg-brand-gradient text-6xl font-bold text-white">
              {initialsOf(profile.full_name)}
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-5 pt-16">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="text-white">
                <h1 className="font-display text-3xl sm:text-4xl">
                  {profile.full_name}{profile.age ? `, ${profile.age}` : ""}
                </h1>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-white/80">
                  <MapPin className="h-3.5 w-3.5" />
                  {profile.city}{profile.state ? `, ${profile.state}` : ""}
                </p>
              </div>
              {profile.relationship_goal && (
                <span className="rounded-full border border-white/30 bg-white/15 px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-wide text-white backdrop-blur">
                  {profile.relationship_goal}
                </span>
              )}
            </div>
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 border-t border-border bg-card p-3">{actions}</div>}
      </div>

      {photos.length > 1 && (
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
          {photos.map((photo, i) => (
            <div key={photo} className="aspect-square overflow-hidden rounded-2xl border border-border bg-muted">
              <Image src={photo} alt={`${profile.full_name} photo ${i + 1}`} className="h-full w-full object-cover" fittingType="fill" />
            </div>
          ))}
        </div>
      )}

      {profile.bio && (
        <Section title="About">
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/85">{profile.bio}</p>
        </Section>
      )}

      {!!profile.interests?.length && (
        <Section title="Interests">
          <div className="flex flex-wrap gap-1.5">
            {profile.interests.map((interest) => (
              <Badge key={interest} variant="secondary" className="rounded-full bg-primary/10 font-medium text-primary hover:bg-primary/15">
                {interest}
              </Badge>
            ))}
          </div>
        </Section>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Section title="Life">
          <ul className="space-y-2.5 text-sm">
            {profile.profession && (
              <li className="flex items-center gap-2.5"><Briefcase className="h-4 w-4 text-muted-foreground" /> {profile.profession}</li>
            )}
            {profile.education && (
              <li className="flex items-center gap-2.5"><GraduationCap className="h-4 w-4 text-muted-foreground" /> {profile.education}</li>
            )}
            {!!profile.languages?.length && (
              <li className="flex items-center gap-2.5"><Languages className="h-4 w-4 text-muted-foreground" /> {profile.languages.join(", ")}</li>
            )}
            {profile.relationship_goal && (
              <li className="flex items-center gap-2.5"><Heart className="h-4 w-4 text-muted-foreground" /> Looking for {profile.relationship_goal}</li>
            )}
            {!profile.profession && !profile.education && !profile.languages?.length && !profile.relationship_goal && (
              <li className="text-muted-foreground">Nothing added yet.</li>
            )}
          </ul>
        </Section>

        <Section title="Lifestyle">
          {profile.lifestyle && Object.keys(profile.lifestyle).length ? (
            <ul className="space-y-2.5 text-sm">
              {Object.entries(profile.lifestyle).filter(([, v]) => v).map(([key, value]) => (
                <li key={key} className="flex items-center gap-2.5 capitalize">
                  <Dumbbell className="h-4 w-4 text-muted-foreground" /> {key}: {value}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Nothing added yet.</p>
          )}
        </Section>
      </div>

      {showPreferences && (
        <Section title="Your discovery preferences">
          <div className="grid gap-3 text-sm sm:grid-cols-3">
            <p><span className="block text-[0.7rem] uppercase tracking-wide text-muted-foreground">Age range</span>{profile.pref_age_min}–{profile.pref_age_max}</p>
            <p><span className="block text-[0.7rem] uppercase tracking-wide text-muted-foreground">Distance</span>{distanceLabel(profile.pref_distance_km)}</p>
            <p><span className="block text-[0.7rem] uppercase tracking-wide text-muted-foreground">Interested in</span>{profile.interested_in}</p>
          </div>
        </Section>
      )}
    </div>
  );
}