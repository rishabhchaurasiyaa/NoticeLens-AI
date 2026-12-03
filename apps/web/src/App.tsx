import { useCallback, useEffect, useMemo, useState } from "react";
import { checkBackendConnectivity } from "./api/client";
import { AppShell, type AppRouteId } from "./components/layout/AppShell";
import { countSavedNotices, getDefaultSavedNoticeIds, getSampleNotices } from "./data";
import { DashboardPage } from "./pages/DashboardPage";
import { DiagnosticsPage, type ConnectivityViewState } from "./pages/DiagnosticsPage";
import { PlaceholderSectionPage } from "./pages/PlaceholderSectionPage";

export interface AppProps {
  initialRoute?: AppRouteId;
}

export function App({ initialRoute = "dashboard" }: AppProps) {
  const [activeRoute, setActiveRoute] = useState<AppRouteId>(initialRoute);
  const [searchQuery, setSearchQuery] = useState("");
  const [connectivity, setConnectivity] = useState<ConnectivityViewState>({ status: "loading" });
  const [connectivityAttempt, setConnectivityAttempt] = useState(0);

  const sampleNotices = useMemo(() => getSampleNotices(), []);
  const [savedIds, setSavedIds] = useState<Set<string>>(() =>
    getDefaultSavedNoticeIds(sampleNotices),
  );
  const savedCount = useMemo(
    () => countSavedNotices(sampleNotices, savedIds),
    [sampleNotices, savedIds],
  );

  const toggleSave = useCallback((noticeId: string) => {
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(noticeId)) {
        next.delete(noticeId);
      } else {
        next.add(noticeId);
      }
      return next;
    });
  }, []);

  const retryConnectivity = useCallback(() => {
    setConnectivity({ status: "loading" });
    setConnectivityAttempt((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function check() {
      try {
        const result = await checkBackendConnectivity({ signal: controller.signal });
        if (controller.signal.aborted) {
          return;
        }
        if (result.ok) {
          setConnectivity({ status: "connected", data: result });
        } else {
          setConnectivity({ status: "error", error: result });
        }
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }
        setConnectivity({
          status: "error",
          error: {
            ok: false,
            errorMessage:
              error instanceof Error ? error.message : "Failed to verify backend connectivity.",
          },
        });
      }
    }

    void check();
    return () => controller.abort();
  }, [connectivityAttempt]);

  return (
    <AppShell
      activeRoute={activeRoute}
      onNavigate={setActiveRoute}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      savedCount={savedCount}
      connectivityState={connectivity.status}
      connectivityResult={
        connectivity.status === "connected"
          ? connectivity.data
          : connectivity.status === "error"
            ? connectivity.error
            : undefined
      }
    >
      {activeRoute === "dashboard" && (
        <DashboardPage
          searchQuery={searchQuery}
          onClearSearch={() => setSearchQuery("")}
          savedIds={savedIds}
          onToggleSave={toggleSave}
          onNavigate={setActiveRoute}
        />
      )}

      {activeRoute === "diagnostics" && (
        <DiagnosticsPage
          externalState={connectivity}
          onRetryExternal={retryConnectivity}
        />
      )}

      {activeRoute !== "dashboard" && activeRoute !== "diagnostics" && (
        <PlaceholderSectionPage
          route={activeRoute}
          apiConfig={connectivity.status === "connected" ? connectivity.data.config : undefined}
          savedCount={savedCount}
          onReturnDashboard={() => setActiveRoute("dashboard")}
        />
      )}
    </AppShell>
  );
}
