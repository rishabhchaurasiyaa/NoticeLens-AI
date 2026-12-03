import { useEffect, useState, type ReactNode } from "react";
import {
  Activity,
  Bookmark,
  CalendarClock,
  Compass,
  LayoutDashboard,
  Menu,
  UploadCloud,
  UserRound,
  X,
} from "lucide-react";
import type { BackendConnectivityResult } from "../../api/client";
import { Badge, IconButton, SearchInput } from "../ui";

export type AppRouteId =
  | "dashboard"
  | "discover"
  | "notice_detail"
  | "upload"
  | "saved"
  | "deadlines"
  | "profile"
  | "diagnostics";

interface NavItem {
  id: Exclude<AppRouteId, "diagnostics" | "notice_detail">;
  label: string;
  shortLabel: string;
  icon: ReactNode;
  showInMobileBar: boolean;
}

const NAV_ITEMS: readonly NavItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    shortLabel: "Home",
    icon: <LayoutDashboard className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />,
    showInMobileBar: true,
  },
  {
    id: "discover",
    label: "Discover",
    shortLabel: "Discover",
    icon: <Compass className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />,
    showInMobileBar: true,
  },
  {
    id: "upload",
    label: "Upload",
    shortLabel: "Upload",
    icon: <UploadCloud className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />,
    showInMobileBar: true,
  },
  {
    id: "saved",
    label: "Saved",
    shortLabel: "Saved",
    icon: <Bookmark className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />,
    showInMobileBar: true,
  },
  {
    id: "deadlines",
    label: "Deadlines",
    shortLabel: "Deadlines",
    icon: <CalendarClock className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />,
    showInMobileBar: true,
  },
  {
    id: "profile",
    label: "Profile",
    shortLabel: "Profile",
    icon: <UserRound className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />,
    showInMobileBar: false,
  },
];

const ROUTE_TITLES: Record<AppRouteId, string> = {
  dashboard: "Dashboard",
  discover: "Discover Opportunities",
  notice_detail: "Notice Details",
  upload: "Upload Notice",
  saved: "Saved Opportunities",
  deadlines: "Deadline Tracker",
  profile: "Profile & Preferences",
  diagnostics: "System Diagnostics",
};

export interface AppShellProps {
  activeRoute: AppRouteId;
  onNavigate: (route: AppRouteId) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  savedCount: number;
  connectivityState: "loading" | "connected" | "error";
  connectivityResult?: BackendConnectivityResult;
  children: ReactNode;
}

function BrandMark() {
  return (
    <div className="flex items-center gap-3">
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-glacier/40 bg-navy-ocean text-glacier shadow-xs">
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
          <path d="M14 3v5h5" />
          <circle cx="11.5" cy="14" r="2.5" />
          <path d="m13.5 16 2 2" />
        </svg>
        <span
          className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full border border-navy-deep bg-lemon"
          aria-hidden="true"
        />
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold tracking-tight text-pure-white">
          NoticeLens AI
        </p>
        <p className="truncate text-[11px] font-medium text-glacier">Campus Intelligence</p>
      </div>
    </div>
  );
}

function ConnectivityBadgeButton({
  state,
  onClick,
}: {
  state: "loading" | "connected" | "error";
  onClick: () => void;
}) {
  const toneClasses =
    state === "connected"
      ? "border-emerald-400/45 bg-emerald-950/60 text-emerald-200 hover:bg-emerald-900/70"
      : state === "error"
        ? "border-red-400/50 bg-red-950/70 text-red-200 hover:bg-red-900/70"
        : "border-lemon/60 bg-navy-ocean text-lemon hover:bg-navy-ocean/80";

  const dotClass =
    state === "connected"
      ? "bg-emerald-400"
      : state === "error"
        ? "bg-red-400"
        : "bg-lemon animate-pulse";

  const label =
    state === "connected" ? "API Connected" : state === "error" ? "API Offline" : "Checking API";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Backend connection status: ${label}. Open diagnostics.`}
      className={[
        "inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-3 text-xs font-medium transition-colors whitespace-nowrap",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lemon",
        toneClasses,
      ].join(" ")}
    >
      <span className={["h-2 w-2 shrink-0 rounded-full", dotClass].join(" ")} aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

export function AppShell({
  activeRoute,
  onNavigate,
  searchQuery,
  onSearchChange,
  savedCount,
  connectivityState,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  const handleNavClick = (route: AppRouteId) => {
    onNavigate(route);
    setMobileMenuOpen(false);
  };

  const renderSidebarNav = () => (
    <div className="flex h-full flex-col bg-navy-deep text-ice">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-navy-ocean px-5">
        <BrandMark />
        <IconButton
          variant="dark"
          size="sm"
          aria-label="Close navigation menu"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden"
        >
          <X className="h-4.5 w-4.5" aria-hidden="true" />
        </IconButton>
      </div>

      <nav aria-label="Main navigation" className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const isActive = activeRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={isActive ? "page" : undefined}
              className={[
                "relative flex h-10 w-full items-center justify-between rounded-lg px-3 text-sm font-medium transition-colors",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lemon",
                isActive
                  ? "bg-glacier text-navy font-semibold shadow-xs"
                  : "text-muted-ice hover:bg-navy-ocean/70 hover:text-pure-white",
              ].join(" ")}
            >
              {isActive && (
                <span
                  className="absolute top-2 bottom-2 -left-2 w-1 rounded-full bg-lemon"
                  aria-hidden="true"
                />
              )}
              <span className="flex min-w-0 items-center gap-3">
                {item.icon}
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === "saved" && savedCount > 0 && (
                <span
                  className={[
                    "rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                    isActive
                      ? "bg-navy text-lemon"
                      : "bg-navy-ocean text-glacier",
                  ].join(" ")}
                >
                  {savedCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="space-y-3 border-t border-navy-ocean p-4">
        <div className="rounded-lg border border-glacier/25 bg-navy-ocean p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-pure-white">Demo Mode</span>
            <Badge tone="glacier" size="sm">
              Sample Data
            </Badge>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-ice">
            Showing curated sample campus notices. Uploads and Gemini AI activate in Phase 2.
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleNavClick("diagnostics")}
          aria-current={activeRoute === "diagnostics" ? "page" : undefined}
          className={[
            "relative flex h-9 w-full items-center justify-between rounded-lg border px-3 text-xs font-medium transition-colors",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lemon",
            activeRoute === "diagnostics"
              ? "border-glacier bg-glacier text-navy font-semibold"
              : "border-glacier/25 bg-navy text-glacier hover:bg-navy-ocean hover:text-pure-white",
          ].join(" ")}
        >
          {activeRoute === "diagnostics" && (
            <span
              className="absolute top-1.5 bottom-1.5 -left-2 w-1 rounded-full bg-lemon"
              aria-hidden="true"
            />
          )}
          <span className="flex items-center gap-2">
            <Activity className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Backend Diagnostics</span>
          </span>
          <span
            className={[
              "h-2 w-2 shrink-0 rounded-full",
              connectivityState === "connected"
                ? "bg-emerald-400"
                : connectivityState === "error"
                  ? "bg-red-400"
                  : "bg-lemon",
            ].join(" ")}
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-navy text-ice">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-navy-ocean">
        {renderSidebarNav()}
      </aside>

      {/* Mobile / Tablet Slide-over Sidebar */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-navy-deep/80 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-navy-ocean shadow-xl">
            {renderSidebarNav()}
          </aside>
        </div>
      )}

      {/* Main Content Wrapper */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-20 border-b border-navy-ocean bg-navy-deep/95 backdrop-blur-xs">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
            <div className="flex min-w-0 flex-1 items-center gap-2 sm:flex-initial sm:gap-2.5">
              <IconButton
                variant="dark"
                size="sm"
                aria-label="Open navigation menu"
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden"
              >
                <Menu className="h-4.5 w-4.5" aria-hidden="true" />
              </IconButton>
              <div className="min-w-0">
                <h1 className="truncate text-base font-semibold tracking-tight text-pure-white sm:text-lg">
                  {ROUTE_TITLES[activeRoute]}
                </h1>
              </div>
            </div>

            <div className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-2.5">
              <div className="hidden sm:block sm:w-48 md:w-52 lg:w-64 xl:w-80">
                <SearchInput
                  id="header-notice-search"
                  surface="dark"
                  value={searchQuery}
                  onChange={onSearchChange}
                />
              </div>

              <ConnectivityBadgeButton
                state={connectivityState}
                onClick={() => handleNavClick("diagnostics")}
              />

              <button
                type="button"
                onClick={() => handleNavClick("profile")}
                aria-label="Open demo guest profile"
                className="hidden h-9 shrink-0 items-center gap-2 rounded-full border border-glacier/35 bg-navy-ocean px-2.5 text-xs font-medium text-ice transition-colors hover:border-glacier hover:text-pure-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lemon sm:inline-flex md:px-3"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-glacier text-navy">
                  <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="hidden md:inline">Demo Guest</span>
              </button>
            </div>
          </div>

          {/* Mobile Search Bar Row (<640px) */}
          <div className="border-t border-navy-ocean px-4 py-2.5 sm:hidden">
            <SearchInput
              id="mobile-notice-search"
              surface="dark"
              value={searchQuery}
              onChange={onSearchChange}
            />
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-5 pb-24 sm:px-6 sm:pt-6 lg:px-8 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile & Tablet Bottom Navigation (<1024px) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-navy-ocean bg-navy-deep/95 backdrop-blur-xs lg:hidden"
      >
        <div className="mx-auto grid h-16 max-w-lg grid-cols-5 px-1">
          {NAV_ITEMS.filter((item) => item.showInMobileBar).map((item) => {
            const isActive = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={[
                  "relative flex min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 text-[11px] font-medium transition-colors",
                  "focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-lemon",
                  isActive ? "text-glacier font-semibold" : "text-muted-ice hover:text-ice",
                ].join(" ")}
              >
                {isActive && (
                  <span
                    className="absolute top-0 h-0.5 w-8 rounded-full bg-lemon"
                    aria-hidden="true"
                  />
                )}
                {item.icon}
                <span className="max-w-full truncate">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
