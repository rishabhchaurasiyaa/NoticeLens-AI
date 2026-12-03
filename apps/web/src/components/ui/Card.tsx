import type { HTMLAttributes, ReactNode } from "react";

export type CardPadding = "none" | "sm" | "md";
export type CardTone = "light" | "ice" | "dark";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: CardPadding;
  tone?: CardTone;
  hoverable?: boolean;
  children: ReactNode;
}

const PADDING_CLASSES: Record<CardPadding, string> = {
  none: "",
  sm: "p-4",
  md: "p-5",
};

const TONE_CLASSES: Record<CardTone, string> = {
  light: "border-glacier/80 bg-pure-white text-navy",
  ice: "border-glacier bg-ice text-navy",
  dark: "border-glacier/30 bg-navy-deep text-ice",
};

export function Card({
  padding = "md",
  tone = "light",
  hoverable = false,
  className = "",
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={[
        "rounded-xl border shadow-xs",
        TONE_CLASSES[tone],
        hoverable
          ? tone === "dark"
            ? "transition-[border-color,box-shadow] hover:border-glacier/60 hover:shadow-md"
            : "transition-[border-color,box-shadow] hover:border-navy-ocean/50 hover:shadow-md"
          : "",
        PADDING_CLASSES[padding],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  className = "",
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={["flex items-start justify-between gap-3", className].filter(Boolean).join(" ")}
      {...rest}
    >
      {children}
    </div>
  );
}

export function CardContent({
  className = "",
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={className} {...rest}>
      {children}
    </div>
  );
}

export function CardFooter({
  className = "",
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={[
        "mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-glacier/50 pt-3.5",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {children}
    </div>
  );
}
