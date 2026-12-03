import { useCallback, useEffect, useMemo, useState } from "react";
import type { SavedActionStatus } from "@noticelens/shared";
import { checkBackendConnectivity } from "./api/client";
import { AppShell, type AppRouteId } from "./components/layout/AppShell";
import {
  SAMPLE_STUDENT_PROFILE,
  countSavedNotices,
  getDefaultSavedNoticeIds,
  getSampleNotices,
  toggleDeadlineCompletionSet,
  updateSavedActionStatusMap,
  type SampleStudentProfile,
} from "./data";
import { DashboardPage } from "./pages/DashboardPage";
import { DeadlinesPage } from "./pages/DeadlinesPage";
import { DiagnosticsPage, type ConnectivityViewState } from "./pages/DiagnosticsPage";
import { DiscoverPage } from "./pages/DiscoverPage";
import { NoticeDetailPage } from "./pages/NoticeDetailPage";
import { ProfilePage } from "./pages/ProfilePage";
import { SavedNoticesPage } from "./pages/SavedNoticesPage";
import { UploadPage } from "./pages/UploadPage";

export type DetailOriginRoute =
  | "dashboard"
  | "discover"
  | "saved"
  | "deadlines"
  | "upload"
  | "profile";

const DETAIL_ORIGIN_LABELS: Readonly<Partial<Record<DetailOriginRoute, string>>> = {
  saved: "Back to Saved",
  deadlines: "Back to Deadlines",
  upload: "Back to Upload",
  profile: "Back to Profile",
};

export interface AppProps {
  initialRoute?: AppRouteId;
  initialSelectedNoticeId?: string | null;
  initialDetailReturnRoute?: DetailOriginRoute;
  initialSavedIds?: ReadonlySet<string>;
  initialSavedActionStatusById?: Readonly<Record<string, SavedActionStatus>>;
  initialCompletedDeadlineIds?: ReadonlySet<string>;
  initialProfile?: SampleStudentProfile;
  referenceDate?: string;
}

export function App({
  initialRoute = "dashboard",
  initialSelectedNoticeId = null,
  initialDetailReturnRoute = "discover",
  initialSavedIds,
  initialSavedActionStatusById,
  initialCompletedDeadlineIds,
  initialProfile,
  referenceDate,
}: AppProps) {
  const [activeRoute, setActiveRoute] = useState<AppRouteId>(initialRoute);
  const [selectedNoticeId, setSelectedNoticeId] = useState<string | null>(initialSelectedNoticeId);
  const [detailReturnRoute, setDetailReturnRoute] = useState<DetailOriginRoute>(
    initialDetailReturnRoute,
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [connectivity, setConnectivity] = useState<ConnectivityViewState>({ status: "loading" });
  const [connectivityAttempt, setConnectivityAttempt] = useState(0);

  const sampleNotices = useMemo(() => getSampleNotices(referenceDate), [referenceDate]);
  const [savedIds, setSavedIds] = useState<Set<string>>(() =>
    initialSavedIds ? new Set(initialSavedIds) : getDefaultSavedNoticeIds(sampleNotices),
  );
  const [savedActionStatusById, setSavedActionStatusById] = useState<
    Record<string, SavedActionStatus>
  >(() => (initialSavedActionStatusById ? { ...initialSavedActionStatusById } : {}));
  const [completedDeadlineIds, setCompletedDeadlineIds] = useState<Set<string>>(() =>
    initialCompletedDeadlineIds ? new Set(initialCompletedDeadlineIds) : new Set<string>(),
  );
  const [studentProfile, setStudentProfile] = useState<SampleStudentProfile>(
    () => initialProfile ?? SAMPLE_STUDENT_PROFILE,
  );
  const savedCount = useMemo(
    () => countSavedNotices(sampleNotices, savedIds),
    [sampleNotices, savedIds],
  );

  const openNoticeDetail = useCallback((noticeId: string, origin?: DetailOriginRoute) => {
    if (origin) {
      setDetailReturnRoute(origin);
    }
    setSelectedNoticeId(noticeId);
    setActiveRoute("notice_detail");
  }, []);

  const toggleSave = useCallback((noticeId: string) => {
    const normalizedId = noticeId.trim();
    if (!normalizedId) {
      return;
    }
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(normalizedId)) {
        next.delete(normalizedId);
      } else {
        next.add(normalizedId);
      }
      return next;
    });
  }, []);

  const updateSavedActionStatus = useCallback(
    (noticeId: string, actionStatus: SavedActionStatus) => {
      setSavedActionStatusById((prev) =>
        updateSavedActionStatusMap(prev, noticeId, actionStatus),
      );
    },
    [],
  );

  const toggleDeadlineCompleted = useCallback((deadlineId: string) => {
    setCompletedDeadlineIds((prev) => toggleDeadlineCompletionSet(prev, deadlineId));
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
          completedDeadlineIds={completedDeadlineIds}
          studentProfile={studentProfile}
          onNavigate={setActiveRoute}
          onSelectNotice={(noticeId) => openNoticeDetail(noticeId, "dashboard")}
          referenceDate={referenceDate}
        />
      )}

      {activeRoute === "discover" && (
        <DiscoverPage
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onClearSearch={() => setSearchQuery("")}
          savedIds={savedIds}
          completedDeadlineIds={completedDeadlineIds}
          onToggleSave={toggleSave}
          onSelectNotice={(noticeId) => openNoticeDetail(noticeId, "discover")}
          referenceDate={referenceDate}
        />
      )}

      {activeRoute === "saved" && (
        <SavedNoticesPage
          notices={sampleNotices}
          savedIds={savedIds}
          actionStatusById={savedActionStatusById}
          completedDeadlineIds={completedDeadlineIds}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onClearSearch={() => setSearchQuery("")}
          onToggleSave={toggleSave}
          onUpdateActionStatus={updateSavedActionStatus}
          onSelectNotice={(noticeId) => openNoticeDetail(noticeId, "saved")}
          onNavigateToDiscover={() => setActiveRoute("discover")}
          referenceDate={referenceDate}
        />
      )}

      {activeRoute === "deadlines" && (
        <DeadlinesPage
          notices={sampleNotices}
          savedIds={savedIds}
          completedDeadlineIds={completedDeadlineIds}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onClearSearch={() => setSearchQuery("")}
          onToggleSave={toggleSave}
          onToggleDeadlineComplete={toggleDeadlineCompleted}
          onSelectNotice={(noticeId) => openNoticeDetail(noticeId, "deadlines")}
          onNavigateToDiscover={() => setActiveRoute("discover")}
          referenceDate={referenceDate}
        />
      )}

      {activeRoute === "upload" && (
        <UploadPage
          apiConfig={connectivity.status === "connected" ? connectivity.data.config : undefined}
          onSelectSampleNotice={(noticeId) => openNoticeDetail(noticeId, "upload")}
          onNavigateToDiscover={() => setActiveRoute("discover")}
        />
      )}

      {activeRoute === "profile" && (
        <ProfilePage
          profile={studentProfile}
          notices={sampleNotices}
          savedIds={savedIds}
          onUpdateProfile={setStudentProfile}
          onResetProfile={() => setStudentProfile(SAMPLE_STUDENT_PROFILE)}
          onToggleSave={toggleSave}
          onSelectNotice={(noticeId) => openNoticeDetail(noticeId, "profile")}
          onReturnDashboard={() => setActiveRoute("dashboard")}
          onNavigateToDiscover={() => setActiveRoute("discover")}
          referenceDate={referenceDate}
        />
      )}

      {activeRoute === "notice_detail" && (
        <NoticeDetailPage
          noticeId={selectedNoticeId}
          notices={sampleNotices}
          savedIds={savedIds}
          actionStatusById={savedActionStatusById}
          completedDeadlineIds={completedDeadlineIds}
          onToggleSave={toggleSave}
          onUpdateActionStatus={updateSavedActionStatus}
          onToggleDeadlineComplete={toggleDeadlineCompleted}
          returnRouteLabel={DETAIL_ORIGIN_LABELS[detailReturnRoute]}
          onBackToOrigin={
            DETAIL_ORIGIN_LABELS[detailReturnRoute]
              ? () => setActiveRoute(detailReturnRoute)
              : undefined
          }
          onBackToDiscover={() => setActiveRoute("discover")}
          onBackToDashboard={() => setActiveRoute("dashboard")}
          referenceDate={referenceDate}
        />
      )}

      {activeRoute === "diagnostics" && (
        <DiagnosticsPage
          externalState={connectivity}
          onRetryExternal={retryConnectivity}
        />
      )}
    </AppShell>
  );
}
