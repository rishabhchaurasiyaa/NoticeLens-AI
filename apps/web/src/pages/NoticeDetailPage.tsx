import { useMemo, useState } from "react";
import type { SavedActionStatus } from "@noticelens/shared";
import { ArrowLeft, Compass, FileSearch, LayoutDashboard } from "lucide-react";
import {
  DocumentPreview,
  EligibilitySection,
  EvidenceSection,
  NoticeDetailHeader,
  NoticeOverview,
  NoticeQaPanel,
  RequiredActionsSection,
  UncertaintySection,
} from "../components/notice-detail";
import { Badge, Button, Card, EmptyState, StatusIndicator } from "../components/ui";
import {
  buildNoticeDeadlines,
  findSampleNoticeById,
  getDefaultSavedNoticeIds,
  getSampleNotices,
  resolveSavedActionStatus,
  toggleDeadlineCompletionSet,
  updateSavedActionStatusMap,
  type SampleNoticeItem,
} from "../data";

export interface NoticeDetailPageProps {
  noticeId?: string | null;
  notices?: readonly SampleNoticeItem[];
  savedIds?: ReadonlySet<string>;
  actionStatusById?: Readonly<Record<string, SavedActionStatus>>;
  completedDeadlineIds?: ReadonlySet<string>;
  onToggleSave?: (noticeId: string) => void;
  onUpdateActionStatus?: (noticeId: string, actionStatus: SavedActionStatus) => void;
  onToggleDeadlineComplete?: (deadlineId: string) => void;
  returnRouteLabel?: string;
  onBackToOrigin?: () => void;
  onBackToDiscover?: () => void;
  onBackToDashboard?: () => void;
  previewUrl?: string | null;
  referenceDate?: string;
}

export function NoticeDetailPage({
  noticeId,
  notices,
  savedIds,
  actionStatusById,
  completedDeadlineIds,
  onToggleSave,
  onUpdateActionStatus,
  onToggleDeadlineComplete,
  returnRouteLabel,
  onBackToOrigin,
  onBackToDiscover,
  onBackToDashboard,
  previewUrl = null,
  referenceDate,
}: NoticeDetailPageProps) {
  const sampleNotices = useMemo(
    () => notices ?? getSampleNotices(referenceDate),
    [notices, referenceDate],
  );
  const [localSavedIds, setLocalSavedIds] = useState<Set<string>>(() =>
    getDefaultSavedNoticeIds(sampleNotices),
  );
  const [localActionStatusById, setLocalActionStatusById] = useState<
    Record<string, SavedActionStatus>
  >({});
  const [localCompletedDeadlineIds, setLocalCompletedDeadlineIds] = useState<Set<string>>(
    () => new Set(),
  );

  const effectiveSavedIds = savedIds ?? localSavedIds;
  const effectiveActionStatusById = actionStatusById ?? localActionStatusById;
  const effectiveCompletedDeadlineIds = completedDeadlineIds ?? localCompletedDeadlineIds;

  const handleToggleSave = (targetId: string) => {
    if (onToggleSave) {
      onToggleSave(targetId);
      return;
    }
    setLocalSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(targetId)) {
        next.delete(targetId);
      } else {
        next.add(targetId);
      }
      return next;
    });
  };

  const handleUpdateActionStatus = (targetId: string, nextStatus: SavedActionStatus) => {
    if (onUpdateActionStatus) {
      onUpdateActionStatus(targetId, nextStatus);
      return;
    }
    setLocalActionStatusById((prev) => updateSavedActionStatusMap(prev, targetId, nextStatus));
  };

  const handleToggleDeadlineComplete = (deadlineId: string) => {
    if (onToggleDeadlineComplete) {
      onToggleDeadlineComplete(deadlineId);
      return;
    }
    setLocalCompletedDeadlineIds((prev) => toggleDeadlineCompletionSet(prev, deadlineId));
  };

  const notice = useMemo(
    () => (noticeId ? findSampleNoticeById(sampleNotices, noticeId) : undefined),
    [sampleNotices, noticeId],
  );

  const deadlineInfo = useMemo(() => {
    if (!notice) {
      return undefined;
    }
    return buildNoticeDeadlines([notice], referenceDate, effectiveCompletedDeadlineIds)[0];
  }, [notice, referenceDate, effectiveCompletedDeadlineIds]);

  const handleBackToDiscover = () => {
    onBackToDiscover?.();
  };

  const handleBackToDashboard = () => {
    onBackToDashboard?.();
  };

  if (!notice) {
    const trimmedId = noticeId?.trim();
    return (
      <div className="space-y-6">
        <Card tone="light">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <Badge tone="ice">Notice Not Found</Badge>
            <Badge tone="navy">Sample Catalog Lookup</Badge>
          </div>

          <EmptyState
            icon={<FileSearch className="h-5 w-5" aria-hidden="true" />}
            title="Notice not found"
            description={
              trimmedId
                ? `No validated sample notice matches ID "${trimmedId}". Select an opportunity from Discover or return to your Dashboard.`
                : "No campus notice was selected. Browse the sample catalog on Discover to inspect notice details."
            }
            action={
              <div className="flex flex-wrap items-center justify-center gap-3">
                {onBackToOrigin && returnRouteLabel && (
                  <Button
                    variant="secondary"
                    size="md"
                    leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
                    onClick={onBackToOrigin}
                  >
                    {returnRouteLabel}
                  </Button>
                )}
                <Button
                  variant="primary"
                  size="md"
                  leftIcon={<Compass className="h-4 w-4" aria-hidden="true" />}
                  onClick={handleBackToDiscover}
                >
                  Back to Discover
                </Button>
                <Button
                  variant="outline"
                  size="md"
                  leftIcon={<LayoutDashboard className="h-4 w-4" aria-hidden="true" />}
                  onClick={handleBackToDashboard}
                >
                  Back to Dashboard
                </Button>
              </div>
            }
          />
        </Card>
      </div>
    );
  }

  const isSaved = effectiveSavedIds.has(notice.noticeId);
  const actionStatus = resolveSavedActionStatus(notice.noticeId, effectiveActionStatusById);

  return (
    <div className="min-w-0 space-y-6">
      {/* Sample Provenance Banner */}
      <StatusIndicator
        tone="ocean"
        label="Demo Workspace — Curated sample notice record (not Gemini-extracted)."
        action={
          <Badge tone="glacier" size="sm">
            {notice.originLabel}
          </Badge>
        }
      />

      {/* A. Notice Detail Header */}
      <NoticeDetailHeader
        notice={notice}
        deadlineState={deadlineInfo?.displayState}
        deadlineId={deadlineInfo?.record.deadlineId}
        isSaved={isSaved}
        actionStatus={actionStatus}
        onToggleSave={handleToggleSave}
        onUpdateActionStatus={handleUpdateActionStatus}
        onToggleDeadlineComplete={handleToggleDeadlineComplete}
        returnRouteLabel={returnRouteLabel}
        onBackToOrigin={onBackToOrigin}
        onBackToDiscover={handleBackToDiscover}
        onBackToDashboard={handleBackToDashboard}
      />

      {/* Responsive Split Layout: Document Preview + Structured Notice Intelligence */}
      <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left Column: Document Preview */}
        <section
          aria-label="Document preview panel"
          className="min-w-0 xl:sticky xl:top-20 xl:col-span-5 xl:self-start"
        >
          <DocumentPreview
            source={notice.source}
            extracted={notice.extracted}
            originLabel={notice.originLabel}
            previewUrl={previewUrl}
          />
        </section>

        {/* Right Column: Structured Details */}
        <div className="min-w-0 space-y-6 xl:col-span-7">
          <NoticeOverview
            extracted={notice.extracted}
            deadlineState={deadlineInfo?.displayState}
          />

          <EligibilitySection eligibility={notice.extracted.eligibility} />

          <RequiredActionsSection requiredActions={notice.extracted.requiredActions} />

          <EvidenceSection
            source={notice.source}
            evidenceSnippets={notice.extracted.evidenceSnippets}
            sourceLinks={notice.extracted.sourceLinks}
            originLabel={notice.originLabel}
          />

          <UncertaintySection uncertainties={notice.extracted.uncertainties} />

          <NoticeQaPanel key={notice.noticeId} notice={notice} />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              {onBackToOrigin && returnRouteLabel && (
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
                  onClick={onBackToOrigin}
                >
                  {returnRouteLabel}
                </Button>
              )}
              <Button
                variant="outlineDark"
                size="sm"
                leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
                onClick={handleBackToDiscover}
              >
                Back to Discover
              </Button>
            </div>
            <Button
              variant="outlineDark"
              size="sm"
              leftIcon={<LayoutDashboard className="h-4 w-4" aria-hidden="true" />}
              onClick={handleBackToDashboard}
            >
              Back to Dashboard
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
