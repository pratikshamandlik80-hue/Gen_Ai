import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Ban, ChevronLeft, ChevronRight, Flag, MapPin, MoreVertical, ShieldAlert } from "lucide-react";
import { Image } from "@/components/ui/image";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { initialsOf } from "@/lib/profile-utils";

export default function ProfileCard({ profile, onReport, onBlock, onSendToAdmin }) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const photos = profile.photos ?? [];
  const photo = photos[photoIndex];

  const shift = (delta) => {
    if (photos.length < 2) return;
    setPhotoIndex((i) => (i + delta + photos.length) % photos.length);
  };

  return (
    <article className="relative overflow-hidden rounded-[1.75rem] border border-border bg-card shadow-[0_30px_80px_-50px_rgba(120,40,160,0.7)]">
      <div className="relative aspect-[4/5] w-full bg-muted sm:aspect-[4/4.6]">
        {photo ? (
          <Image src={photo} alt={profile.full_name} className="h-full w-full object-cover" fittingType="fill" />
        ) : (
          <div className="grid h-full w-full place-items-center bg-brand-gradient text-5xl font-bold text-white">
            {initialsOf(profile.full_name)}
          </div>
        )}

        {photos.length > 1 && (
          <>
            <button type="button" onClick={() => shift(-1)} className="absolute inset-y-0 left-0 w-1/4" aria-label="Previous photo" />
            <button type="button" onClick={() => shift(1)} className="absolute inset-y-0 right-0 w-1/4" aria-label="Next photo" />
            <div className="absolute left-3 right-3 top-3 flex gap-1.5">
              {photos.map((p, i) => (
                <span key={p} className={`h-1 flex-1 rounded-full ${i === photoIndex ? "bg-white" : "bg-white/35"}`} />
              ))}
            </div>
          </>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />

        <div className="absolute right-3 top-3">
          <DropdownMenu>
            <DropdownMenuTrigger className="grid h-9 w-9 place-items-center rounded-full bg-black/45 text-white backdrop-blur hover:bg-black/65" aria-label="More options">
              <MoreVertical className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuItem onClick={() => onReport(profile)}>
                <Flag className="mr-2 h-4 w-4" /> Report profile
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onSendToAdmin(profile)}>
                <ShieldAlert className="mr-2 h-4 w-4" /> Pass &amp; send to admin
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onBlock(profile)} className="text-destructive focus:text-destructive">
                <Ban className="mr-2 h-4 w-4" /> Block user
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="absolute inset-x-0 bottom-0 p-5 text-white">
          <div className="flex items-end justify-between gap-2">
            <div className="min-w-0">
              <h2 className="truncate text-2xl font-bold leading-tight">
                {profile.full_name.split(" ")[0]}, {profile.age}
              </h2>
              <p className="mt-1 flex items-center gap-1 text-sm text-white/80">
                <MapPin className="h-3.5 w-3.5" /> {profile.city}
                {profile.state ? `, ${profile.state}` : ""}
              </p>
            </div>
            {profile.relationship_goal && (
              <span className="shrink-0 rounded-full border border-white/30 bg-white/15 px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-wide backdrop-blur">
                {profile.relationship_goal}
              </span>
            )}
          </div>

          {profile.bio && <p className="mt-2.5 line-clamp-2 text-[0.85rem] leading-relaxed text-white/85">{profile.bio}</p>}

          {!!profile.interests?.length && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {profile.interests.slice(0, 4).map((interest) => (
                <span key={interest} className="rounded-full bg-white/15 px-2.5 py-1 text-[0.65rem] font-medium text-white backdrop-blur">
                  {interest}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-border px-4 py-2.5 text-[0.7rem] text-muted-foreground">
        <span>{profile.profession || profile.education || "Member"}</span>
        <Link to="/member/$userId" params={{ userId: profile.user_id }} className="font-semibold text-primary hover:underline">
          View full profile
        </Link>
      </div>
    </article>
  );
}