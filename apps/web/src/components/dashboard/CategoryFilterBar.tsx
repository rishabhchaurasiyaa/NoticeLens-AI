import type { NoticeCategory } from "@noticelens/shared";
import { NOTICE_FILTER_CATEGORIES } from "../../data";

export interface CategoryFilterBarProps {
  selectedCategory: "all" | NoticeCategory;
  onSelectCategory: (category: "all" | NoticeCategory) => void;
  scrollableOnMobile?: boolean;
  className?: string;
}

export function CategoryFilterBar({
  selectedCategory,
  onSelectCategory,
  scrollableOnMobile = false,
  className = "",
}: CategoryFilterBarProps) {
  return (
    <div
      role="group"
      aria-label="Filter notices by category"
      className={[
        "flex min-w-0 max-w-full items-center gap-2",
        scrollableOnMobile
          ? "flex-nowrap overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
          : "flex-wrap",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {NOTICE_FILTER_CATEGORIES.map((cat) => {
        const isSelected = selectedCategory === cat.id;
        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelectCategory(cat.id)}
            aria-pressed={isSelected}
            className={[
              "inline-flex h-9 shrink-0 items-center rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lemon",
              isSelected
                ? "border-glacier bg-glacier font-semibold text-navy"
                : "border-glacier/30 bg-navy-ocean text-ice hover:border-glacier/70 hover:text-pure-white",
            ].join(" ")}
          >
            {cat.label}
          </button>
        );
      })}
    </div>
  );
}
