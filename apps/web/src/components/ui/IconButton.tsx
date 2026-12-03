import type { ButtonHTMLAttributes, ReactNode } from "react";

export type IconButtonVariant = "ghost" | "outline" | "subtle" | "dark";
export type IconButtonSize = "sm" | "md";

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  "aria-label": string;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  active?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<IconButtonVariant, string> = {
  ghost:
    "bg-transparent text-navy-ocean hover:bg-ice hover:text-navy border-transparent focus-visible:outline-navy",
  outline:
    "bg-pure-white text-navy-ocean border-glacier hover:bg-ice hover:text-navy focus-visible:outline-navy",
  subtle:
    "bg-ice text-navy-ocean hover:bg-glacier/70 hover:text-navy border-glacier/60 focus-visible:outline-navy",
  dark: "bg-navy-ocean/60 text-glacier border-glacier/30 hover:bg-navy-ocean hover:text-pure-white focus-visible:outline-lemon",
};

const SIZE_CLASSES: Record<IconButtonSize, string> = {
  sm: "h-9 w-9 rounded-lg",
  md: "h-10 w-10 rounded-lg",
};

export function IconButton({
  variant = "outline",
  size = "sm",
  active = false,
  className = "",
  type = "button",
  children,
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      className={[
        "inline-flex shrink-0 items-center justify-center border transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-2",
        "disabled:opacity-50 disabled:pointer-events-none",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        active
          ? "border-[#D8CA3E] bg-lemon text-navy hover:bg-lemon-hover"
          : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {children}
    </button>
  );
}
