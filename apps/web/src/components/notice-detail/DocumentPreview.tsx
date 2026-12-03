import type { NoticeExtracted, NoticeSource } from "@noticelens/shared";
import { AlertCircle, FileImage, FileText } from "lucide-react";
import { NOTICE_MODE_LABELS, formatDisplayDate, formatFileSize } from "../../data";
import { Badge, Card } from "../ui";

export interface DocumentPreviewProps {
  source: NoticeSource;
  extracted: NoticeExtracted;
  originLabel: string;
  /** Future Phase 2 signed file URL; when absent, renders the illustrative sample sheet. */
  previewUrl?: string | null;
}

export function DocumentPreview({
  source,
  extracted,
  originLabel,
  previewUrl = null,
}: DocumentPreviewProps) {
  const isImage = source.mimeType === "image/png" || source.mimeType === "image/jpeg";
  const formatBadgeLabel =
    source.mimeType === "application/pdf"
      ? "PDF Circular"
      : source.mimeType === "image/png"
        ? "PNG Poster"
        : "JPEG Flyer";

  return (
    <Card tone="dark" padding="none" className="overflow-hidden border-glacier/35">
      {/* Preview Panel Header */}
      <div className="space-y-3 border-b border-navy-ocean px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2 text-sm font-semibold text-pure-white">
            {isImage ? (
              <FileImage className="h-4 w-4 shrink-0 text-glacier" aria-hidden="true" />
            ) : (
              <FileText className="h-4 w-4 shrink-0 text-glacier" aria-hidden="true" />
            )}
            <span>Document Preview</span>
          </div>
          <Badge tone="ocean">{formatBadgeLabel}</Badge>
        </div>

        {/* Unmistakable Illustrative Notice Banner */}
        {!previewUrl && (
          <div
            role="note"
            className="flex items-start gap-2 rounded-lg border border-[#D8CA3E] bg-lemon px-3 py-2 text-xs font-semibold text-navy"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-navy" aria-hidden="true" />
            <span>Illustrative Sample Preview — Not the Original Document</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-ice">
          <span className="truncate font-mono text-glacier" title={source.fileName}>
            {source.fileName}
          </span>
          <span className="shrink-0 font-mono">
            {source.mimeType} · {formatFileSize(source.sizeBytes)}
          </span>
        </div>
      </div>

      {/* Document Viewport Slot */}
      <div className="bg-navy p-4 sm:p-5">
        {previewUrl ? (
          isImage ? (
            <div className="overflow-hidden rounded-lg border border-glacier bg-pure-white">
              <img
                src={previewUrl}
                alt={`Uploaded notice document: ${source.fileName}`}
                className="h-auto max-h-[640px] w-full object-contain"
              />
            </div>
          ) : (
            <iframe
              src={previewUrl}
              title={`PDF notice document: ${source.fileName}`}
              className="h-[520px] w-full rounded-lg border border-glacier bg-pure-white sm:h-[620px]"
            />
          )
        ) : (
          <article
            aria-label="Illustrative sample notice document sheet"
            className="rounded-lg border border-glacier bg-pure-white p-4 text-navy shadow-sm sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-glacier pb-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold tracking-wider text-navy-ocean uppercase">
                  {extracted.organizer ?? "Organizer not specified"}
                </p>
                <p className="mt-0.5 text-[11px] text-navy-ocean">
                  Synthetic {formatBadgeLabel} layout rendered from sample fields
                </p>
              </div>
              <Badge tone="ice" size="sm">
                {originLabel}
              </Badge>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <h3 className="text-base font-bold leading-snug text-navy sm:text-lg">
                  {extracted.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-navy-ocean sm:text-sm">
                  {extracted.summary}
                </p>
                {extracted.description && (
                  <p className="mt-2 text-xs leading-relaxed text-navy-ocean">
                    {extracted.description}
                  </p>
                )}
              </div>

              {/* Documented Logistics Snapshot */}
              <div className="grid grid-cols-1 gap-2 rounded-lg border border-glacier bg-ice p-3 text-xs sm:grid-cols-2">
                <div>
                  <span className="font-semibold text-navy">Event Start:</span>{" "}
                  <span className="text-navy-ocean tabular-nums">
                    {formatDisplayDate(extracted.eventStart)}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-navy">Reg. Deadline:</span>{" "}
                  <span className="text-navy-ocean tabular-nums">
                    {formatDisplayDate(extracted.registrationDeadline)}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-navy">Venue:</span>{" "}
                  <span className="text-navy-ocean">
                    {extracted.venue ?? "Not specified in notice"}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-navy">Mode:</span>{" "}
                  <span className="text-navy-ocean">{NOTICE_MODE_LABELS[extracted.mode]}</span>
                </div>
              </div>

              {extracted.eligibility.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold tracking-wide text-navy uppercase">
                    Documented Eligibility
                  </p>
                  <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-navy-ocean">
                    {extracted.eligibility.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {extracted.requiredActions.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold tracking-wide text-navy uppercase">
                    Documented Action Steps
                  </p>
                  <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-navy-ocean">
                    {extracted.requiredActions.map((action) => (
                      <li key={action}>{action}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="border-t border-glacier/70 pt-3 text-[11px] text-navy-ocean">
                Illustrative demo preview generated from sample structured data only. Real uploaded
                PDFs and notice images render here in Phase 2.
              </div>
            </div>
          </article>
        )}
      </div>
    </Card>
  );
}
