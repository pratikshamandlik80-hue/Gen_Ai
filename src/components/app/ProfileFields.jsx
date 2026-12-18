import ChipSelect from "@/components/app/ChipSelect";
import PhotoManager from "@/components/app/PhotoManager";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  DISTANCE_OPTIONS, EDUCATION_LEVELS, GENDERS, GOALS, INTERESTED_IN, INTERESTS, INDIAN_STATES, LANGUAGES, LIFESTYLE_FIELDS,
} from "@/lib/profile-options";

function Field({ label, hint, children }) {
  return (
    <div className="space-y-2">
      <Label className="text-[0.8rem] font-semibold">{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

const AGES = Array.from({ length: 63 }, (_, i) => i + 18);

export default function ProfileFields({ form, set, step = "all" }) {
  const show = (key) => step === "all" || step === key;

  return (
    <div className="space-y-8">
      {show("basics") && (
        <div className="space-y-5">
          <Field label="Full name">
            <Input
              value={form.full_name}
              onChange={(e) => set("full_name", e.target.value)}
              placeholder="Your first name is enough"
              className="h-11"
              maxLength={80}
            />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Date of birth" hint="You must be 18 or older to use HeartSync AI.">
              <Input
                type="date"
                value={form.date_of_birth}
                onChange={(e) => set("date_of_birth", e.target.value)}
                className="h-11"
                max={new Date(Date.now() - 18 * 365.25 * 24 * 3600 * 1000).toISOString().slice(0, 10)}
              />
            </Field>
            <Field label="Gender">
              <Select value={form.gender} onValueChange={(v) => set("gender", v)}>
                <SelectTrigger className="h-11" aria-label="Gender"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {GENDERS.map((g) => <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <Field label="Interested in">
            <Select value={form.interested_in} onValueChange={(v) => set("interested_in", v)}>
              <SelectTrigger className="h-11" aria-label="Interested in"><SelectValue placeholder="Select" /></SelectTrigger>
              <SelectContent>
                {INTERESTED_IN.map((g) => <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
        </div>
      )}

      {show("location") && (
        <div className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="City" hint="Only your city and state are ever shown to other members.">
              <Input value={form.city} onChange={(e) => set("city", e.target.value)} placeholder="Pune" className="h-11" maxLength={60} />
            </Field>
            <Field label="State">
              <Select value={form.state} onValueChange={(v) => set("state", v)}>
                <SelectTrigger className="h-11" aria-label="State"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent className="max-h-72">
                  {INDIAN_STATES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <Field label="About you" hint={`${form.bio.length}/800 characters`}>
            <Textarea
              value={form.bio}
              onChange={(e) => set("bio", e.target.value)}
              placeholder="What are you studying or working on? What does a good weekend look like for you?"
              className="min-h-[120px] resize-none"
              maxLength={800}
            />
          </Field>
        </div>
      )}

      {show("life") && (
        <div className="space-y-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Education">
              <Select value={form.education} onValueChange={(v) => set("education", v)}>
                <SelectTrigger className="h-11" aria-label="Education"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {EDUCATION_LEVELS.map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Profession">
              <Input
                value={form.profession}
                onChange={(e) => set("profession", e.target.value)}
                placeholder="Student, designer, engineer…"
                className="h-11"
                maxLength={120}
              />
            </Field>
          </div>

          <Field label="What are you looking for?">
            <Select value={form.relationship_goal} onValueChange={(v) => set("relationship_goal", v)}>
              <SelectTrigger className="h-11" aria-label="Relationship goal"><SelectValue placeholder="Select" /></SelectTrigger>
              <SelectContent>
                {GOALS.map((g) => <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>

          <Field label="Interests" hint={`Pick up to 12 · ${form.interests.length} selected`}>
            <ChipSelect options={INTERESTS} value={form.interests} onChange={(v) => set("interests", v)} max={12} />
          </Field>

          <Field label="Languages" hint="Up to 6">
            <ChipSelect options={LANGUAGES} value={form.languages} onChange={(v) => set("languages", v)} max={6} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            {LIFESTYLE_FIELDS.map((item) => (
              <Field key={item.key} label={item.label}>
                <Select
                  value={form.lifestyle?.[item.key] ?? ""}
                  onValueChange={(v) => set("lifestyle", { ...form.lifestyle, [item.key]: v })}
                >
                  <SelectTrigger className="h-11" aria-label={item.label}><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    {item.options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
            ))}
          </div>
        </div>
      )}

      {show("photos") && (
        <div className="space-y-7">
          <Field label="Photos" hint="Your first photo is what people see first.">
            <PhotoManager photos={form.photos} onChange={(v) => set("photos", v)} />
          </Field>

          <div className="rounded-3xl border border-border bg-muted/40 p-5">
            <p className="text-sm font-semibold">Who you'd like to meet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Discovery uses these preferences. You can change them any time.
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <Field label="Youngest">
                <Select value={String(form.pref_age_min)} onValueChange={(v) => set("pref_age_min", Number(v))}>
                  <SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
                  <SelectContent className="max-h-64">
                    {AGES.map((a) => <SelectItem key={a} value={String(a)}>{a}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Oldest">
                <Select value={String(form.pref_age_max)} onValueChange={(v) => set("pref_age_max", Number(v))}>
                  <SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
                  <SelectContent className="max-h-64">
                    {AGES.map((a) => <SelectItem key={a} value={String(a)}>{a}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Distance">
                <Select value={String(form.pref_distance_km)} onValueChange={(v) => set("pref_distance_km", Number(v))}>
                  <SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {DISTANCE_OPTIONS.map((d) => <SelectItem key={d.value} value={String(d.value)}>{d.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}