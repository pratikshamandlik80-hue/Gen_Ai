import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import ProfileFields from "@/components/app/ProfileFields";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useMyProfile } from "@/hooks/useMyProfile";
import { saveProfile } from "@/lib/server/profile-fns";
import { ageFromDob } from "@/lib/profile-utils";

const STEPS = [
  { key: "basics", title: "The basics", blurb: "So people know who they're talking to." },
  { key: "location", title: "Where you are", blurb: "City level only — never your address." },
  { key: "life", title: "Your life", blurb: "What you're into and what you're looking for." },
  { key: "photos", title: "Photos & preferences", blurb: "Add a photo and set who you'd like to meet." },
];

const EMPTY = {
  full_name: "",
  date_of_birth: "",
  gender: "",
  interested_in: "",
  city: "",
  state: "",
  bio: "",
  interests: [],
  education: "",
  profession: "",
  relationship_goal: "something casual",
  languages: [],
  lifestyle: {},
  photos: [],
  pref_age_min: 18,
  pref_age_max: 26,
  pref_distance_km: 3000,
};

export default function ProfileWizard({ mode = "setup" }) {
  const { data } = useMyProfile();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const save = useServerFn(saveProfile);
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");

  const initial = useMemo(() => {
    const p = data?.profile;
    if (!p) return EMPTY;
    return {
      ...EMPTY,
      ...p,
      date_of_birth: p.date_of_birth ? String(p.date_of_birth).slice(0, 10) : "",
      interests: p.interests ?? [],
      languages: p.languages ?? [],
      photos: p.photos ?? [],
      lifestyle: p.lifestyle ?? {},
    };
  }, [data?.profile]);

  const value = form ?? initial;
  const set = (key, v) => setForm({ ...value, [key]: v });

  // A member who just signed up already gave their date of birth — carry it over once.
  const [prefilled, setPrefilled] = useState(false);
  useEffect(() => {
    if (prefilled || !data) return;
    setPrefilled(true);
    if (data.profile?.date_of_birth) return;
    try {
      const dob = window.sessionStorage.getItem("heartsync_dob");
      if (dob) {
        setForm({ ...initial, date_of_birth: dob });
        window.sessionStorage.removeItem("heartsync_dob");
      }
    } catch {
      /* storage unavailable */
    }
  }, [data, prefilled, initial]);

  const mutation = useMutation({
    mutationFn: (payload) => save({ data: payload }),
    onSuccess: (result) => {
      if (!result?.ok) {
        setError(
          result?.reason === "underage"
            ? "You must be 18 or older to use HeartSync AI."
            : "Please check your details and try again.",
        );
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["my-profile"] });
      toast.success(mode === "setup" ? "Your profile is live" : "Profile updated");
      navigate({ to: mode === "setup" ? "/discover" : "/my-profile" });
    },
    onError: (err) => setError(err?.message ?? "Could not save your profile"),
  });

  function validate(targetStep) {
    const key = STEPS[targetStep]?.key;
    if (key === "basics") {
      if (value.full_name.trim().length < 2) return "Add your name";
      const age = ageFromDob(value.date_of_birth);
      if (age === null) return "Add your date of birth";
      if (age < 18) return "You must be 18 or older to use HeartSync AI";
      if (!value.gender) return "Select your gender";
      if (!value.interested_in) return "Select who you're interested in";
    }
    if (key === "location" && !value.city.trim()) return "Add your city";
    if (value.pref_age_min > value.pref_age_max) return "Your youngest age is above your oldest";
    return "";
  }

  function next() {
    const problem = validate(step);
    if (problem) {
      setError(problem);
      return;
    }
    setError("");
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function submit() {
    const problem = validate(STEPS.length - 1) || validate(0);
    if (problem) {
      setError(problem);
      return;
    }
    setError("");
    mutation.mutate({ ...value, onboarding_complete: true });
  }

  const progress = mode === "setup" ? ((step + 1) / STEPS.length) * 100 : 100;

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className="mb-6">
        <h1 className="font-display text-3xl sm:text-4xl">
          {mode === "setup" ? "Build your profile" : "Edit your profile"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {mode === "setup"
            ? "Takes about three minutes. Everything here is what other members see."
            : "Keep it current — a complete profile gets far more matches."}
        </p>
      </div>

      {mode === "setup" && (
        <div className="mb-7">
          <div className="mb-2 flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Step {step + 1} of {STEPS.length}: {STEPS[step].title}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <Progress value={progress} className="h-1.5" />
          <p className="mt-2 text-xs text-muted-foreground">{STEPS[step].blurb}</p>
        </div>
      )}

      <div className="surface p-5 sm:p-7">
        <ProfileFields form={value} set={set} step={mode === "setup" ? STEPS[step].key : "all"} />

        {error && (
          <p className="mt-6 rounded-xl bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">{error}</p>
        )}

        <div className="mt-8 flex items-center justify-between gap-3">
          {mode === "setup" && step > 0 ? (
            <Button type="button" variant="ghost" onClick={() => setStep((s) => s - 1)} className="rounded-full">
              <ArrowLeft className="mr-1.5 h-4 w-4" /> Back
            </Button>
          ) : (
            <span />
          )}

          {mode === "setup" && step < STEPS.length - 1 ? (
            <Button type="button" onClick={next} className="rounded-full bg-brand-gradient px-6 text-white">
              Continue <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          ) : (
            <Button
              type="button"
              onClick={submit}
              disabled={mutation.isPending}
              className="rounded-full bg-brand-gradient px-6 text-white"
            >
              {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {mode === "setup" ? "Finish and start discovering" : "Save changes"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}