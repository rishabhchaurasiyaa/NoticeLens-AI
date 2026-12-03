import { ArrowRight, CheckCircle2, Compass, FileSearch, Info, Loader2 } from "lucide-react";
import { Badge, Button, Card, SectionHeader } from "../ui";
import { UPLOAD_PREVIEW_STAGES, type UploadPreviewStage } from "./uploadValidation";

const STAGE_ORDER: Record<UploadPreviewStage, number> = {
  idle: -1,
  uploading: 0,
  reading: 1,
  extracting: 2,
  ready: 3,
};

const PROGRESS_PERCENT: Record<UploadPreviewStage, number> = {
  idle: 0,
  uploading: 25,
  reading: 55,
  extracting: 80,
  ready: 100,
};

export interface ProcessingStepperProps {
  currentStage: UploadPreviewStage;
  selectedFileName?: string | null;
  onExploreSamples?: () => void;
  onInspectSampleNotice?: (noticeId: string) => void;
}

export function ProcessingStepper({
  currentStage,
  selectedFileName = null,
  onExploreSamples,
  onInspectSampleNotice,
}: ProcessingStepperProps) {
  const activeIndex = STAGE_ORDER[currentStage];
  const progressPercent = PROGRESS_PERCENT[currentStage];
  const isReady = currentStage === "ready";
  const isRunning = currentStage !== "idle" && !isReady;

  return (
    <Card tone="light" className="min-w-0 space-y-4">
      <SectionHeader
        headingId="upload-stepper-heading"
        surface="light"
        title="Simulated Processing Preview"
        description="Visualizes the four NoticeLens AI pipeline stages: Uploading → Reading notice → Extracting details → Ready."
        badge={
          <Badge tone={isReady ? "lemon" : isRunning ? "glacier" : "ice"} size="sm">
            {isReady
              ? "UI Preview Complete"
              : isRunning
                ? "Simulating Stages"
                : "Awaiting Selection"}
          </Badge>
        }
      />

      {/* Overall Stage Progress Bar */}
      <div className="space-y-1.5 border-t border-glacier/50 pt-4">
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-navy-ocean">
          <span>
            {currentStage === "idle"
              ? "Select a valid PDF, PNG, or JPEG file above to preview processing stages."
              : `Simulated progress${selectedFileName ? ` for ${selectedFileName}` : ""}`}
          </span>
          <span className="font-mono font-semibold text-navy tabular-nums">{progressPercent}%</span>
        </div>
        <div
          role="progressbar"
          aria-label="Simulated upload processing progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPercent}
          className="h-2.5 w-full overflow-hidden rounded-full border border-glacier bg-ice"
        >
          <div
            className={[
              "h-full transition-[width] duration-300",
              isReady ? "bg-lemon" : "bg-navy",
            ].join(" ")}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* 4 Stage Cards */}
      <ol
        aria-label="Notice upload processing stages"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        {UPLOAD_PREVIEW_STAGES.map((stage, index) => {
          const isCompleted = isReady || activeIndex > index;
          const isCurrent = !isReady && activeIndex === index;

          return (
            <li
              key={stage.id}
              aria-current={isCurrent ? "step" : undefined}
              className={[
                "flex min-w-0 flex-col rounded-xl border p-3.5 transition-colors",
                isCurrent
                  ? "border-navy bg-navy text-pure-white shadow-xs"
                  : isCompleted
                    ? "border-glacier bg-ice text-navy"
                    : "border-glacier/60 bg-pure-white text-navy-ocean",
              ].join(" ")}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={[
                    "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums",
                    isCurrent
                      ? "bg-lemon text-navy"
                      : isCompleted
                        ? "bg-navy text-glacier"
                        : "border border-glacier bg-ice text-navy",
                  ].join(" ")}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : isCurrent ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    stage.stepNumber
                  )}
                </span>

                <span
                  className={[
                    "text-[11px] font-semibold uppercase",
                    isCurrent ? "text-lemon" : isCompleted ? "text-navy" : "text-navy-ocean",
                  ].join(" ")}
                >
                  {isCompleted ? "Previewed" : isCurrent ? "Active" : "Pending"}
                </span>
              </div>

              <p
                className={[
                  "mt-2.5 text-sm font-semibold",
                  isCurrent ? "text-pure-white" : "text-navy",
                ].join(" ")}
              >
                {stage.label}
              </p>
              <p
                className={[
                  "mt-1 text-xs leading-relaxed",
                  isCurrent ? "text-muted-ice" : "text-navy-ocean",
                ].join(" ")}
              >
                {stage.description}
              </p>
            </li>
          );
        })}
      </ol>

      {/* Truthful Phase 2 Disclosure when Ready */}
      {isReady && (
        <div
          role="status"
          className="rounded-xl border border-[#D8CA3E] bg-lemon/25 p-4 text-xs text-navy sm:text-sm"
        >
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4.5 w-4.5 shrink-0 text-navy" aria-hidden="true" />
            <div className="min-w-0 space-y-2">
              <p className="font-semibold text-navy">
                Stage Preview Complete — Local File Only (Not Uploaded or Gemini-Extracted)
              </p>
              <p className="text-xs leading-relaxed text-navy-ocean">
                This Phase 1.3C-2 screen previews client-side file checks and UI stages only. Actual
                file storage and Google Gemini document extraction will run in Phase 2. Explore
                curated sample notices below to inspect Notice Detail intelligence today.
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {onInspectSampleNotice && (
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<FileSearch className="h-3.5 w-3.5" aria-hidden="true" />}
                    onClick={() => onInspectSampleNotice("sample_ntc_01")}
                  >
                    Inspect Sample Notice Detail
                  </Button>
                )}
                {onExploreSamples && (
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Compass className="h-3.5 w-3.5" aria-hidden="true" />}
                    rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
                    onClick={onExploreSamples}
                  >
                    Explore Discover
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
