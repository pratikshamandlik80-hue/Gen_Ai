export function ageFromDob(dob) {
  if (!dob) return null;
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age -= 1;
  return age;
}

export function initialsOf(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
}

export function profileCompletion(profile) {
  if (!profile) return { percent: 0, missing: ["Your profile"] };
  const checks = [
    { ok: Boolean(profile.full_name), label: "Full name" },
    { ok: Boolean(profile.date_of_birth), label: "Date of birth" },
    { ok: Boolean(profile.gender), label: "Gender" },
    { ok: Boolean(profile.interested_in), label: "Who you're interested in" },
    { ok: Boolean(profile.city), label: "City" },
    { ok: (profile.bio ?? "").length >= 30, label: "A bio of 30+ characters" },
    { ok: (profile.interests ?? []).length >= 3, label: "At least 3 interests" },
    { ok: (profile.photos ?? []).length >= 1, label: "A profile photo" },
    { ok: Boolean(profile.education), label: "Education" },
    { ok: Boolean(profile.profession), label: "Profession" },
    { ok: Boolean(profile.relationship_goal), label: "Relationship goal" },
    { ok: (profile.languages ?? []).length >= 1, label: "Languages" },
  ];
  const done = checks.filter((c) => c.ok).length;
  return {
    percent: Math.round((done / checks.length) * 100),
    missing: checks.filter((c) => !c.ok).map((c) => c.label),
  };
}

export function timeAgo(iso) {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function formatTime(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

export function formatInr(amount) {
  const value = Number(amount ?? 0);
  return `₹${value.toLocaleString("en-IN")}`;
}

export function isOnline(lastActive) {
  if (!lastActive) return false;
  return Date.now() - new Date(lastActive).getTime() < 5 * 60 * 1000;
}