import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { reportUser } from "@/lib/server/social-fns";

const REASONS = [
  { value: "fake profile", label: "Fake profile" },
  { value: "inappropriate photos", label: "Inappropriate photos" },
  { value: "harassment", label: "Harassment or abuse" },
  { value: "spam", label: "Spam or advertising" },
  { value: "underage", label: "Looks under 18" },
  { value: "other", label: "Something else" },
];

export default function ReportDialog({ target, onClose }) {
  const report = useServerFn(reportUser);
  const [reason, setReason] = useState("fake profile");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      const res = await report({ data: { userId: target.user_id, reason, details } });
      if (!res.ok) {
        toast.error(res.reason === "rate_limited" ? "You've sent a lot of reports today" : "Could not send that report");
        return;
      }
      toast.success("Report sent. Our team will review it.");
      setDetails("");
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md rounded-3xl">
        <DialogHeader>
          <DialogTitle>Report {target?.full_name ?? "this profile"}</DialogTitle>
          <DialogDescription>
            Reports are private. They go to the moderation queue and the member is never told who reported them.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Reason</Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {REASONS.map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>What happened? (optional)</Label>
            <Textarea
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              maxLength={600}
              className="min-h-[90px] resize-none"
              placeholder="Anything that helps us review this quickly."
            />
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1 rounded-full" onClick={onClose}>Cancel</Button>
            <Button className="flex-1 rounded-full bg-destructive text-destructive-foreground" onClick={submit} disabled={busy}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Send report
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}