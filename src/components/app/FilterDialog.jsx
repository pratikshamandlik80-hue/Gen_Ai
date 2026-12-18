import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Lock, SlidersHorizontal } from "lucide-react";
import ChipSelect from "@/components/app/ChipSelect";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DISTANCE_OPTIONS, GOALS, INTERESTS } from "@/lib/profile-options";

const AGES = Array.from({ length: 63 }, (_, i) => i + 18);

export default function FilterDialog({ open, onClose, filters, onApply, tier }) {
  const [draft, setDraft] = useState(filters ?? {});
  const advanced = tier !== "free";

  useEffect(() => {
    if (open) setDraft(filters ?? {});
  }, [open, filters]);

  const set = (key, value) => setDraft((d) => ({ ...d, [key]: value }));

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto rounded-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-primary" /> Discovery filters
          </DialogTitle>
          <DialogDescription>These only affect who you see. Your own preferences are unchanged.</DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label className="text-xs">Youngest age</Label>
              <Select value={String(draft.ageMin ?? 18)} onValueChange={(v) => set("ageMin", Number(v))}>
                <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                <SelectContent className="max-h-64">
                  {AGES.map((a) => <SelectItem key={a} value={String(a)}>{a}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Oldest age</Label>
              <Select value={String(draft.ageMax ?? 40)} onValueChange={(v) => set("ageMax", Number(v))}>
                <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                <SelectContent className="max-h-64">
                  {AGES.map((a) => <SelectItem key={a} value={String(a)}>{a}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-xs">Distance</Label>
            <Select value={String(draft.distanceKm ?? 3000)} onValueChange={(v) => set("distanceKm", Number(v))}>
              <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
              <SelectContent>
                {DISTANCE_OPTIONS.map((d) => <SelectItem key={d.value} value={String(d.value)}>{d.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="relative rounded-2xl border border-border p-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Advanced filters</p>
              {!advanced && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-wide text-primary">
                  <Lock className="h-2.5 w-2.5" /> Premium
                </span>
              )}
            </div>

            <div className={advanced ? "space-y-4" : "pointer-events-none space-y-4 opacity-50"}>
              <div className="space-y-2">
                <Label className="text-xs">Looking for</Label>
                <Select value={draft.goal ?? "any"} onValueChange={(v) => set("goal", v === "any" ? undefined : v)}>
                  <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">Anything</SelectItem>
                    {GOALS.map((g) => <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-xs">City contains</Label>
                <Input
                  value={draft.city ?? ""}
                  onChange={(e) => set("city", e.target.value)}
                  placeholder="Mumbai"
                  className="h-10"
                  maxLength={60}
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs">Shares at least one interest</Label>
                <ChipSelect
                  options={INTERESTS.slice(0, 18)}
                  value={draft.interests ?? []}
                  onChange={(v) => set("interests", v)}
                  max={6}
                />
              </div>
            </div>

            {!advanced && (
              <Button asChild size="sm" className="mt-4 w-full rounded-full bg-brand-gradient text-white">
                <Link to="/premium" onClick={onClose}>Unlock advanced filters</Link>
              </Button>
            )}
          </div>

          <div className="flex gap-2">
            <Button
              variant="ghost"
              className="flex-1 rounded-full"
              onClick={() => {
                onApply({});
                onClose();
              }}
            >
              Reset
            </Button>
            <Button
              className="flex-1 rounded-full bg-brand-gradient text-white"
              onClick={() => {
                onApply(draft);
                onClose();
              }}
            >
              Apply filters
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}