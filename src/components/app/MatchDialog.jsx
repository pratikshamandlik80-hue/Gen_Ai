import { useEffect } from "react";
import { Link } from "@tanstack/react-router";
import confetti from "canvas-confetti";
import { Heart } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Image } from "@/components/ui/image";
import { initialsOf } from "@/lib/profile-utils";

export default function MatchDialog({ match, onClose }) {
  useEffect(() => {
    if (!match) return;
    const timer = setTimeout(() => {
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 }, colors: ["#ee3f8b", "#8b5cf6", "#ffffff"] });
    }, 120);
    return () => clearTimeout(timer);
  }, [match]);

  const profile = match?.matchedWith;

  return (
    <Dialog open={Boolean(match)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-sm overflow-hidden rounded-3xl border-primary/30 p-0 text-center">
        <div className="bg-brand-gradient px-6 pb-6 pt-8 text-white">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20">
            <Heart className="h-7 w-7 fill-white text-white" />
          </span>
          <DialogTitle className="mt-4 font-display text-3xl">It's a match</DialogTitle>
          <p className="mt-1.5 text-sm text-white/85">
            You and {profile?.full_name?.split(" ")[0] ?? "someone"} liked each other.
          </p>
        </div>

        <div className="px-6 py-6">
          <div className="mx-auto h-24 w-24 overflow-hidden rounded-full border-4 border-card bg-muted">
            {profile?.photos?.[0] ? (
              <Image src={profile.photos[0]} alt={profile.full_name} className="h-full w-full object-cover" fittingType="fill" />
            ) : (
              <div className="grid h-full w-full place-items-center bg-brand-gradient text-2xl font-bold text-white">
                {initialsOf(profile?.full_name ?? "")}
              </div>
            )}
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            Chat is open between you two. Say something better than "hey".
          </p>
          <div className="mt-6 space-y-2">
            <Button asChild className="w-full rounded-full bg-brand-gradient text-white">
              <Link to="/messages/$matchId" params={{ matchId: match?.matchId }} onClick={onClose}>Send a message</Link>
            </Button>
            <Button variant="ghost" className="w-full rounded-full" onClick={onClose}>Keep discovering</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}