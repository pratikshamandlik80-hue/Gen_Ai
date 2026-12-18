import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { adminUpdatePlan } from "@/lib/server/admin-fns";

export default function AdminPlans({ data, onChanged }) {
  const update = useServerFn(adminUpdatePlan);
  const [drafts, setDrafts] = useState({});
  const [busy, setBusy] = useState(null);

  const draftFor = (plan) =>
    drafts[plan.id] ?? {
      name: plan.name,
      tagline: plan.tagline ?? "",
      price_monthly: plan.price_monthly ?? 0,
      price_quarterly: plan.price_quarterly ?? 0,
      price_yearly: plan.price_yearly ?? 0,
      daily_likes: plan.daily_likes ?? 0,
      daily_super_likes: plan.daily_super_likes ?? 0,
      featuresText: (plan.features ?? []).join("\n"),
      recommended: Boolean(plan.recommended),
      active: plan.active !== false,
    };

  const set = (plan, key, value) => setDrafts((d) => ({ ...d, [plan.id]: { ...draftFor(plan), [key]: value } }));

  async function save(plan) {
    const draft = draftFor(plan);
    setBusy(plan.id);
    try {
      const res = await update({
        data: {
          planId: plan.id,
          patch: {
            name: draft.name,
            tagline: draft.tagline,
            price_monthly: Number(draft.price_monthly) || 0,
            price_quarterly: Number(draft.price_quarterly) || 0,
            price_yearly: Number(draft.price_yearly) || 0,
            daily_likes: Number(draft.daily_likes) || 0,
            daily_super_likes: Number(draft.daily_super_likes) || 0,
            features: draft.featuresText.split("\n").map((f) => f.trim()).filter(Boolean).slice(0, 20),
            recommended: draft.recommended,
            active: draft.active,
          },
        },
      });
      if (!res.ok) {
        toast.error("Could not save that plan");
        return;
      }
      toast.success(`${draft.name} updated`);
      setDrafts((d) => ({ ...d, [plan.id]: undefined }));
      onChanged();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        Changes apply immediately to the pricing page. A daily likes value of 0 means unlimited.
      </p>
      {data.plans.map((plan) => {
        const draft = draftFor(plan);
        return (
          <div key={plan.id} className="rounded-3xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Input
                  value={draft.name}
                  onChange={(e) => set(plan, "name", e.target.value)}
                  className="h-9 w-40 font-semibold"
                  maxLength={60}
                />
                <span className="rounded-full bg-muted px-2 py-0.5 text-[0.6rem] font-semibold uppercase text-muted-foreground">
                  {plan.code.replace("_", " ")}
                </span>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <label className="flex items-center gap-2">
                  Recommended
                  <Switch checked={draft.recommended} onCheckedChange={(v) => set(plan, "recommended", v)} />
                </label>
                <label className="flex items-center gap-2">
                  Active
                  <Switch checked={draft.active} onCheckedChange={(v) => set(plan, "active", v)} />
                </label>
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {[
                { key: "price_monthly", label: "Monthly ₹" },
                { key: "price_quarterly", label: "Quarterly ₹" },
                { key: "price_yearly", label: "Yearly ₹" },
                { key: "daily_likes", label: "Daily likes (0 = ∞)" },
                { key: "daily_super_likes", label: "Super Likes/day" },
              ].map((field) => (
                <div key={field.key} className="space-y-1.5">
                  <Label className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">{field.label}</Label>
                  <Input
                    type="number"
                    min={0}
                    value={draft[field.key]}
                    onChange={(e) => set(plan, field.key, e.target.value)}
                    className="h-9"
                  />
                </div>
              ))}
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">Tagline</Label>
                <Input value={draft.tagline} onChange={(e) => set(plan, "tagline", e.target.value)} className="h-9" maxLength={160} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">Benefits (one per line)</Label>
                <Textarea
                  value={draft.featuresText}
                  onChange={(e) => set(plan, "featuresText", e.target.value)}
                  className="min-h-[92px] resize-none text-xs"
                />
              </div>
            </div>

            <Button size="sm" className="mt-4 rounded-full bg-brand-gradient text-white" onClick={() => save(plan)} disabled={busy === plan.id}>
              {busy === plan.id && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />} Save plan
            </Button>
          </div>
        );
      })}
    </div>
  );
}