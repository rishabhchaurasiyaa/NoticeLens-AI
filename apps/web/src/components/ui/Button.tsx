import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Loader2 } from "lucide-react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "outlineDark"
  | "ghost"
  | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-lemon text-navy font-semibold border border-[#D8CA3E] shadow-xs hover:bg-lemon-hover focus-visible:outline-navy",
  secondary:
    "bg-glacier text-navy font-semibold border border-glacier shadow-xs hover:bg-[#A6D7E5] focus-visible:outline-navy",
  outline:
    "bg-pure-white text-navy border border-glacier shadow-2xs hover:bg-ice hover:border-navy-ocean/40 focus-visible:outline-navy",
  outlineDark:
    "bg-navy-ocean text-ice border border-glacier/40 shadow-2xs hover:bg-navy-ocean/80 hover:border-glacier focus-visible:outline-lemon",
  ghost:
    "bg-transparent text-navy-ocean border border-transparent hover:bg-ice hover:text-navy focus-visible:outline-navy",
  danger:
    "bg-red-600 text-white border border-transparent shadow-xs hover:bg-red-700 focus-visible:outline-lemon",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-9 px-3 text-xs gap-1.5 rounded-lg",
  md: "h-10 px-4 text-sm gap-2 rounded-lg",
  lg: "h-11 px-5 text-sm gap-2 rounded-lg",
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  disabled,
  className = "",
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  const isDisabled = Boolean(disabled || loading);

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={[
        "inline-flex shrink-0 items-center justify-center font-medium transition-colors whitespace-nowrap",
        "focus-visible:outline-2 focus-visible:outline-offset-2",
        "disabled:opacity-55 disabled:pointer-events-none",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth ? "w-full" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
      ) : (
        leftIcon && <span className="inline-flex shrink-0 items-center">{leftIcon}</span>
      )}
      <span>{children}</span>
      {!loading && rightIcon && (
        <span className="inline-flex shrink-0 items-center">{rightIcon}</span>
      )}
    </button>
  );
}
