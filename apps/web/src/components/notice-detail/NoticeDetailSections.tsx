import type {
  DeadlineDisplayState,
  EvidenceSnippet,
  NoticeExtracted,
  NoticeSource,
} from "@noticelens/shared";
import {
  AlertTriangle,
  Building2,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  FileCheck2,
  Info,
  MapPin,
  Quote,
  Tag,
} from "lucide-react";
import { NOTICE_MODE_LABELS, formatDisplayDate, formatFileSize } from "../../data";
import { CategoryBadge, DeadlineStateBadge } from "../dashboard/CategoryAndDeadlineBadges";
import { Badge, Card, SectionHeader } from "../ui";

export interface NoticeOverviewProps {
  extracted: NoticeExtracted;
  deadlineState?: DeadlineDisplayState;
}

export function NoticeOverview({ extracted, deadlineState }: NoticeOverviewProps) {
  return (
    <Card tone="light" className="space-y-4">
      <SectionHeader
        headingId="detail-overview-heading"
        surface="light"
        title="Event Overview"
        description="Structured schedule, venue, and organizer metadata extracted from this sample record."
        badge={<CategoryBadge category={extracted.category} />}
      />

      <div className="space-y-2 border-t border-glacier/50 pt-4 text-sm leading-relaxed text-navy-ocean">
        <p>{extracted.summary}</p>
        {extracted.description && (
          <p className="text-xs leading-relaxed text-navy-ocean/90">{extracted.description}</p>
        )}
      </div>

      <dl className="grid grid-cols-1 gap-3 border-t border-glacier/50 pt-4 text-xs sm:grid-cols-2">
        <div className="rounded-lg border border-glacier bg-ice p-3">
          <dt className="flex items-center gap-1.5 font-semibold text-navy-ocean">
            <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Event start date</span>
          </dt>
          <dd className="mt-1.5 text-sm font-semibold text-navy tabular-nums">
            {formatDisplayDate(extracted.eventStart)}
          </dd>
        </div>

        <div className="rounded-lg border border-glacier bg-ice p-3">
          <dt className="flex items-center gap-1.5 font-semibold text-navy-ocean">
            <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Event end date</span>
          </dt>
          <dd className="mt-1.5 text-sm font-semibold text-navy tabular-nums">
            {formatDisplayDate(extracted.eventEnd)}
          </dd>
        </div>

        <div className="rounded-lg border border-glacier bg-ice p-3 sm:col-span-2">
          <dt className="flex items-center gap-1.5 font-semibold text-navy-ocean">
            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Registration deadline</span>
          </dt>
          <dd className="mt-1.5 flex flex-wrap items-center gap-2.5">
            <span className="text-sm font-semibold text-navy tabular-nums">
              {formatDisplayDate(extracted.registrationDeadline)}
            </span>
            {deadlineState && <DeadlineStateBadge state={deadlineState} />}
          </dd>
        </div>

        <div className="rounded-lg border border-glacier bg-ice p-3">
          <dt className="flex items-center gap-1.5 font-semibold text-navy-ocean">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Venue</span>
          </dt>
          <dd className="mt-1.5 text-sm font-semibold wrap-break-word text-navy">
            {extracted.venue ?? "Not specified in notice"}
          </dd>
        </div>

        <div className="rounded-lg border border-glacier bg-ice p-3">
          <dt className="flex items-center gap-1.5 font-semibold text-navy-ocean">
            <Tag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Event mode</span>
          </dt>
          <dd className="mt-1.5 text-sm font-semibold text-navy">
            {NOTICE_MODE_LABELS[extracted.mode]}
          </dd>
        </div>

        <div className="rounded-lg border border-glacier bg-ice p-3">
          <dt className="flex items-center gap-1.5 font-semibold text-navy-ocean">
            <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Organizer</span>
          </dt>
          <dd className="mt-1.5 text-sm font-semibold wrap-break-word text-navy">
            {extracted.organizer ?? "Not specified in notice"}
          </dd>
        </div>

        <div className="rounded-lg border border-glacier bg-ice p-3">
          <dt className="flex items-center gap-1.5 font-semibold text-navy-ocean">
            <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Category</span>
          </dt>
          <dd className="mt-1.5">
            <CategoryBadge category={extracted.category} />
          </dd>
        </div>
      </dl>
    </Card>
  );
}

export interface EligibilitySectionProps {
  eligibility: readonly string[];
}

export function EligibilitySection({ eligibility }: EligibilitySectionProps) {
  return (
    <Card tone="light" className="space-y-4">
      <SectionHeader
        headingId="detail-eligibility-heading"
        surface="light"
        title="Eligibility Criteria"
        description="Only documented criteria from the notice are displayed. Always verify final rules with the organizer."
        badge={
          <Badge tone={eligibility.length > 0 ? "glacier" : "ice"} size="sm">
            {eligibility.length > 0 ? `${eligibility.length} listed` : "Not specified"}
          </Badge>
        }
      />

      {eligibility.length > 0 ? (
        <ul className="space-y-2.5 border-t border-glacier/50 pt-4">
          {eligibility.map((criterion) => (
            <li
              key={criterion}
              className="flex items-start gap-2.5 rounded-lg border border-glacier bg-ice px-3.5 py-2.5 text-sm text-navy"
            >
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-navy-ocean"
                aria-hidden="true"
              />
              <span className="leading-snug">{criterion}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-lg border border-dashed border-glacier bg-ice px-4 py-3 text-sm text-navy-ocean">
          Eligibility requirements are not specified in this notice.
        </p>
      )}
    </Card>
  );
}

export interface RequiredActionsSectionProps {
  requiredActions: readonly string[];
}

export function RequiredActionsSection({ requiredActions }: RequiredActionsSectionProps) {
  return (
    <Card tone="light" className="space-y-4">
      <SectionHeader
        headingId="detail-actions-heading"
        surface="light"
        title="Required Actions"
        description="Documented submission steps or registration actions listed for students."
        badge={
          <Badge tone={requiredActions.length > 0 ? "navy" : "ice"} size="sm">
            {requiredActions.length > 0 ? `${requiredActions.length} step(s)` : "None documented"}
          </Badge>
        }
      />

      {requiredActions.length > 0 ? (
        <ol className="space-y-2.5 border-t border-glacier/50 pt-4">
          {requiredActions.map((action, index) => (
            <li
              key={action}
              className="flex items-start gap-3 rounded-lg border border-glacier bg-ice px-3.5 py-2.5 text-sm text-navy"
            >
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-navy text-[11px] font-bold text-glacier tabular-nums">
                {index + 1}
              </span>
              <div className="flex min-w-0 flex-1 items-start justify-between gap-2">
                <span className="leading-snug">{action}</span>
                <ClipboardCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-navy-ocean"
                  aria-hidden="true"
                />
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="rounded-lg border border-dashed border-glacier bg-ice px-4 py-3 text-sm text-navy-ocean">
          No required student actions are specified in this notice.
        </p>
      )}
    </Card>
  );
}

export interface EvidenceSectionProps {
  source: NoticeSource;
  evidenceSnippets: readonly EvidenceSnippet[];
  sourceLinks: readonly string[];
  originLabel: string;
}

export function EvidenceSection({
  source,
  evidenceSnippets,
  sourceLinks,
  originLabel,
}: EvidenceSectionProps) {
  return (
    <Card tone="light" className="space-y-4">
      <SectionHeader
        headingId="detail-evidence-heading"
        surface="light"
        title="Source & Evidence"
        description="Source document metadata and supporting excerpts anchored to documented fields."
        badge={
          <Badge tone="ice" size="sm">
            {originLabel}
          </Badge>
        }
      />

      {/* Source File Metadata */}
      <div className="rounded-lg border border-glacier bg-ice p-3.5 text-xs">
        <div className="flex items-center gap-2 font-semibold text-navy">
          <FileCheck2 className="h-4 w-4 shrink-0 text-navy-ocean" aria-hidden="true" />
          <span>Document Source Metadata</span>
        </div>
        <dl className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div>
            <dt className="text-navy-ocean">Source filename</dt>
            <dd className="mt-0.5 font-mono font-semibold break-all text-navy">
              {source.fileName}
            </dd>
          </div>
          <div>
            <dt className="text-navy-ocean">MIME type & size</dt>
            <dd className="mt-0.5 font-mono font-semibold text-navy">
              {source.mimeType} ({formatFileSize(source.sizeBytes)})
            </dd>
          </div>
        </dl>
        <p className="mt-2.5 text-[11px] text-navy-ocean">
          {sourceLinks.length === 0
            ? "No external registration links or official verification claims are attached to this sample record."
            : "Documented links from notice source:"}
        </p>
        {sourceLinks.length > 0 && (
          <ul className="mt-2 space-y-1">
            {sourceLinks.map((url) => (
              <li key={url}>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-xs text-navy underline hover:text-navy-ocean"
                >
                  <span className="break-all">{url}</span>
                  <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Evidence Snippets */}
      <div className="space-y-2.5 border-t border-glacier/50 pt-4">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-xs font-semibold tracking-wide text-navy uppercase">
            Evidence Snippets
          </h4>
          <span className="text-xs font-medium text-navy-ocean tabular-nums">
            {evidenceSnippets.length} snippet(s)
          </span>
        </div>

        {evidenceSnippets.length > 0 ? (
          <ul className="space-y-2.5">
            {evidenceSnippets.map((snippet, index) => (
              <li
                key={`${snippet.field}-${index}`}
                className="rounded-lg border border-glacier bg-pure-white p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone="glacier" size="sm">
                    {snippet.field}
                  </Badge>
                  <span className="font-mono text-[11px] font-medium text-navy-ocean">
                    {snippet.page !== null ? `Page ${snippet.page}` : "Page unspecified"}
                  </span>
                </div>
                <blockquote className="mt-2 flex items-start gap-2 text-xs leading-relaxed text-navy sm:text-sm">
                  <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-navy-ocean" aria-hidden="true" />
                  <span>&ldquo;{snippet.text}&rdquo;</span>
                </blockquote>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-lg border border-dashed border-glacier bg-ice px-4 py-3 text-xs text-navy-ocean">
            No supporting evidence snippets are recorded for this sample notice.
          </p>
        )}
      </div>
    </Card>
  );
}

export interface UncertaintySectionProps {
  uncertainties: readonly string[];
}

export function UncertaintySection({ uncertainties }: UncertaintySectionProps) {
  const hasUncertainties = uncertainties.length > 0;

  return (
    <Card tone="light" className="space-y-4">
      <SectionHeader
        headingId="detail-uncertainty-heading"
        surface="light"
        title="Uncertainties & Missing Details"
        description="Explicit gaps or ambiguities preserved without guessing missing values."
        badge={
          <Badge tone={hasUncertainties ? "lemon" : "ice"} size="sm">
            {hasUncertainties ? `${uncertainties.length} noted` : "None noted"}
          </Badge>
        }
      />

      {hasUncertainties ? (
        <ul className="space-y-2.5 border-t border-glacier/50 pt-4">
          {uncertainties.map((note) => (
            <li
              key={note}
              className="flex items-start gap-2.5 rounded-lg border border-[#D8CA3E] bg-lemon/25 px-3.5 py-2.5 text-sm text-navy"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-navy"
                aria-hidden="true"
              />
              <span className="leading-snug">{note}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-lg border border-dashed border-glacier bg-ice px-4 py-3 text-xs text-navy-ocean">
          No explicit ambiguities are recorded in this sample notice; always confirm final details
          against official channels.
        </p>
      )}
    </Card>
  );
}
