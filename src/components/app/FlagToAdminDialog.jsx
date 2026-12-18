import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { passProfileToAdmin } from "@/lib/server/discovery-fns";

const REASONS = [
  { value: "not my type", label: "Not my type" },
  { value: "fake profile", label: "Profile looks fake" },
  { value: "inappropriate photos", label: "Photos seem inappropriate" },
  { value: "harassment", label: "Rude or harassing" },
  { value: "underage", label: "Looks under 18" },
  { value: "other", label: "Something else" },
];

export default function FlagToAdminDialog({ target, onClose, onSent }) {
  const flag = useServerFn(passProfileToAdmin);
  const [reason, setReason] = useState("not my type");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      const res = await flag({ data: { toUserId: target.user_id, reason, note } });
      if (!res.ok) {
        toast.error(
          res.reason === "rate_limited"
            ? "You've sent a lot of profiles to the team today"
            : res.reason === "blocked"
              ? "You can't interact with this member"
              : "Could not send that profile",
        );
        return;
      }
      onSent?.();
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md rounded-3xl">
        <DialogHeader>
          <DialogTitle>Send {target?.full_name ?? "this profile"} to admin</DialogTitle>
          <DialogDescription>
            This profile is passed and sent to our team for review. The member is never told who sent it.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Why are you passing on this profile?</Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger aria-label="Reason"><SelectValue /></SelectTrigger>
              <SelectContent>
                {REASONS.map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Anything else? (optional)</Label>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={400}
              className="min-h-[90px] resize-none"
              placeholder="What made you pass on this profile?"
            />
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1 rounded-full" onClick={onClose}>Cancel</Button>
            <Button className="flex-1 rounded-full bg-brand-gradient text-white" onClick={submit} disabled={busy}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Send to admin
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}