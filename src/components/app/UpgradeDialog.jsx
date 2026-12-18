import { Link } from "@tanstack/react-router";
import { Crown } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export default function UpgradeDialog({ open, onClose, title, message }) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md overflow-hidden rounded-3xl">
        <div className="absolute inset-x-0 top-0 h-1.5 bg-brand-gradient" />
        <DialogHeader className="pt-2">
          <span className="mb-2 grid h-11 w-11 place-items-center rounded-2xl bg-primary/10 text-primary">
            <Crown className="h-5 w-5" />
          </span>
          <DialogTitle className="font-display text-2xl">{title ?? "This one's a Premium feature"}</DialogTitle>
          <DialogDescription className="pt-1.5">
            {message ?? "Upgrade to unlock it, along with unlimited likes, seeing who liked you and advanced filters."}
          </DialogDescription>
        </DialogHeader>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <Button asChild className="flex-1 rounded-full bg-brand-gradient text-white">
            <Link to="/premium" onClick={onClose}>See plans</Link>
          </Button>
          <Button variant="ghost" className="flex-1 rounded-full" onClick={onClose}>Not now</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}