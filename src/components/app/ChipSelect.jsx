import { Check } from "lucide-react";

export default function ChipSelect({ options, value = [], onChange, max = 12, columns }) {
  const selected = new Set(value);

  function toggle(option) {
    const next = new Set(selected);
    if (next.has(option)) next.delete(option);
    else if (next.size < max) next.add(option);
    onChange([...next]);
  }

  return (
    <div className={`flex flex-wrap gap-2 ${columns ? "grid grid-cols-2 sm:grid-cols-3" : ""}`}>
      {options.map((option) => {
        const isOn = selected.has(option);
        return (
          <button
            key={option}
            type="button"
            onClick={() => toggle(option)}
            aria-pressed={isOn}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[0.8rem] font-medium transition-all ${
              isOn
                ? "border-primary bg-primary/12 text-primary"
                : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
            }`}
          >
            {isOn && <Check className="h-3.5 w-3.5" />}
            {option}
          </button>
        );
      })}
    </div>
  );
}