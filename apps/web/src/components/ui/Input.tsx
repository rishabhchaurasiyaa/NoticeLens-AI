import type { InputHTMLAttributes } from "react";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  hideLabel?: boolean;
}

export function Input({
  id,
  label,
  hint,
  error,
  hideLabel = false,
  className = "",
  ...rest
}: InputProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="w-full space-y-1.5">
      <label
        htmlFor={id}
        className={hideLabel ? "sr-only" : "block text-sm font-medium text-navy"}
      >
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={[
          "block h-10 w-full rounded-lg border bg-pure-white px-3 text-sm text-navy transition-colors",
          "placeholder:text-navy-ocean/60",
          "focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-navy",
          error
            ? "border-red-500 focus-visible:outline-red-600"
            : "border-glacier hover:border-navy-ocean/60",
          "disabled:bg-ice disabled:text-navy-ocean/60",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        {...rest}
      />
      {error && (
        <p id={errorId} className="text-xs font-medium text-red-700">
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={hintId} className="text-xs text-navy-ocean">
          {hint}
        </p>
      )}
    </div>
  );
}
