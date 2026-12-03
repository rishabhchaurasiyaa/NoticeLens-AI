import { Search, X } from "lucide-react";

export interface SearchInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  surface?: "dark" | "light";
  className?: string;
}

export function SearchInput({
  id,
  value,
  onChange,
  placeholder = "Search notices...",
  label = "Search campus notices",
  surface = "dark",
  className = "",
}: SearchInputProps) {
  const isDark = surface === "dark";

  return (
    <div className={["relative w-full", className].filter(Boolean).join(" ")}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search
        className={[
          "pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2",
          isDark ? "text-glacier" : "text-navy-ocean",
        ].join(" ")}
        aria-hidden="true"
      />
      <input
        id={id}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={[
          "block h-10 w-full rounded-lg border pl-9 text-sm transition-colors",
          value.length > 0 ? "pr-9" : "pr-3",
          isDark
            ? "border-glacier/35 bg-navy-ocean text-ice placeholder:text-muted-ice hover:border-glacier/65 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-lemon"
            : "border-glacier bg-pure-white text-navy placeholder:text-navy-ocean/60 hover:border-navy-ocean/60 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-navy",
        ].join(" ")}
      />
      {value.length > 0 && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className={[
            "absolute top-1/2 right-1.5 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md transition-colors",
            isDark
              ? "text-glacier hover:bg-navy hover:text-pure-white focus-visible:outline-2 focus-visible:outline-lemon"
              : "text-navy-ocean hover:bg-ice hover:text-navy focus-visible:outline-2 focus-visible:outline-navy",
          ].join(" ")}
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
