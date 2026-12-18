import { Image } from "@/components/ui/image";
import { Lock, MapPin } from "lucide-react";
import { initialsOf } from "@/lib/profile-utils";

export default function LockedProfile({ profile, actions }) {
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
            <h1 className="font-display text-3xl text-white sm:text-4xl">
              {profile.full_name}{profile.age ? `, ${profile.age}` : ""}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-white/80">
              <MapPin className="h-3.5 w-3.5" />
              {profile.city}{profile.state ? `, ${profile.state}` : ""}
            </p>
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 border-t border-border bg-card p-3">{actions}</div>}
      </div>

      <div className="surface p-6 text-center">
        <div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-brand-gradient text-white">
          <Lock className="h-5 w-5" />
        </div>
        <h2 className="mt-3 font-display text-xl">Full profiles open up when you match</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          Members keep their bio, interests and lifestyle private. When you and{" "}
          {profile.full_name.split(" ")[0]} both like each other, the full profile unlocks and you can start chatting.
        </p>
      </div>
    </div>
  );
}