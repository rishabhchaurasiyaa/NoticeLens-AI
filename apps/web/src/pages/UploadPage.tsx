import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ApiConfig } from "@noticelens/shared";
import { ArrowRight, Compass, FileCheck2, FileSearch, ShieldAlert } from "lucide-react";
import {
  ProcessingStepper,
  UploadDropzone,
  resolveUploadPolicy,
  validateUploadFileSelection,
  type UploadFileLike,
  type UploadPreviewStage,
} from "../components/upload";
import { Badge, Button, Card, SectionHeader, StatusIndicator } from "../components/ui";
import { formatFileSize } from "../data";

export interface UploadPageProps {
  apiConfig?: ApiConfig;
  onSelectSampleNotice?: (noticeId: string) => void;
  onNavigateToDiscover?: () => void;
  initialSelectedFile?: UploadFileLike | null;
  initialPreviewStage?: UploadPreviewStage;
  initialValidationError?: string | null;
  simulationStepDelayMs?: number;
}

const DEFAULT_STAGE_DELAY_MS = 320;

const MIME_SHORT_LABELS: Record<string, string> = {
  "application/pdf": "PDF",
  "image/png": "PNG",
  "image/jpeg": "JPEG",
};

export function UploadPage({
  apiConfig,
  onSelectSampleNotice,
  onNavigateToDiscover,
  initialSelectedFile = null,
  initialPreviewStage = "idle",
  initialValidationError = null,
  simulationStepDelayMs = DEFAULT_STAGE_DELAY_MS,
}: UploadPageProps) {
  const policy = useMemo(() => resolveUploadPolicy(apiConfig), [apiConfig]);
  const acceptedShortLabel = useMemo(
    () => policy.allowedMimeTypes.map((mime) => MIME_SHORT_LABELS[mime] ?? mime).join(" · "),
    [policy.allowedMimeTypes],
  );

  const [selectedFile, setSelectedFile] = useState<UploadFileLike | null>(initialSelectedFile);
  const [validationError, setValidationError] = useState<string | null>(initialValidationError);
  const [previewStage, setPreviewStage] = useState<UploadPreviewStage>(initialPreviewStage);

  const timersRef = useRef<number[]>([]);

  const clearSimulationTimers = useCallback(() => {
    for (const timerId of timersRef.current) {
      window.clearTimeout(timerId);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearSimulationTimers();
    };
  }, [clearSimulationTimers]);

  const handleSelectFiles = useCallback(
    (selection: FileList | readonly UploadFileLike[] | null) => {
      clearSimulationTimers();
      const result = validateUploadFileSelection(selection, policy);

      if (!result.ok) {
        if (result.code === "NO_FILES") {
          return;
        }
        setSelectedFile(null);
        setPreviewStage("idle");
        setValidationError(result.message);
        return;
      }

      setValidationError(null);
      setSelectedFile(result.file);
      setPreviewStage("idle");
    },
    [clearSimulationTimers, policy],
  );

  const handleRemoveFile = useCallback(() => {
    clearSimulationTimers();
    setSelectedFile(null);
    setValidationError(null);
    setPreviewStage("idle");
  }, [clearSimulationTimers]);

  const handleStartPreview = useCallback(() => {
    if (!selectedFile) {
      return;
    }
    clearSimulationTimers();
    setValidationError(null);
    setPreviewStage("uploading");

    const stepDelay = Math.max(20, simulationStepDelayMs);
    const t1 = window.setTimeout(() => setPreviewStage("reading"), stepDelay);
    const t2 = window.setTimeout(() => setPreviewStage("extracting"), stepDelay * 2);
    const t3 = window.setTimeout(() => setPreviewStage("ready"), stepDelay * 3);
    timersRef.current = [t1, t2, t3];
  }, [clearSimulationTimers, selectedFile, simulationStepDelayMs]);

  const isProcessing =
    previewStage === "uploading" ||
    previewStage === "reading" ||
    previewStage === "extracting";

  return (
    <div className="min-w-0 space-y-6">
      {/* Truthful Phase Boundary Status Strip */}
      <StatusIndicator
        tone="ocean"
        label="Phase 1 UI Preview — Client-side validation and stage simulation only. Live upload storage and Gemini extraction arrive in Phase 2."
        action={
          <Badge tone="glacier" size="sm">
            Phase 2 Pending
          </Badge>
        }
      />

      {/* Page Header & Active Upload Policy */}
      <Card tone="dark" className="border-l-4 border-l-lemon p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
          <div className="max-w-2xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="glacier">Client-Side Validation UI</Badge>
              <Badge tone="ocean">
                {policy.source === "api" ? "Live /api/v1/config Policy" : "Offline 10 MB Fallback"}
              </Badge>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-pure-white sm:text-2xl">
              Upload Notice
            </h2>
            <p className="text-sm leading-relaxed text-muted-ice">
              Drop or browse a campus PDF circular or notice image (PNG/JPEG) to inspect file
              validation rules and preview the four-stage analysis workflow before Phase 2 backend
              storage and Gemini extraction are connected.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 xl:shrink-0">
            <div className="rounded-lg border border-glacier/30 bg-navy-ocean px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-muted-ice uppercase">Max Size Limit</p>
              <p className="mt-0.5 font-mono text-base font-bold text-lemon tabular-nums">
                {formatFileSize(policy.maxUploadBytes)}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-muted-ice">
                {`${policy.maxUploadBytes.toLocaleString("en-US")} bytes`}
              </p>
            </div>

            <div className="rounded-lg border border-glacier/30 bg-navy-ocean px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-muted-ice uppercase">Accepted Types</p>
              <p className="mt-0.5 font-mono text-xs font-semibold text-pure-white">
                {acceptedShortLabel}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-ice">Single file per notice</p>
            </div>

            <div className="rounded-lg border border-glacier/30 bg-navy-ocean px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-muted-ice uppercase">Policy Source</p>
              <p className="mt-0.5 text-sm font-semibold text-glacier">
                {policy.source === "api" ? "Live API Config" : "Shared Fallback"}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-ice">
                {apiConfig
                  ? `${apiConfig.storageMode} / ${apiConfig.authMode}`
                  : "API offline mode"}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Dropzone + Selected File Panel */}
      <UploadDropzone
        policy={policy}
        selectedFile={selectedFile}
        validationError={validationError}
        isProcessing={isProcessing}
        hasCompletedPreview={previewStage === "ready"}
        onSelectFiles={handleSelectFiles}
        onRemoveFile={handleRemoveFile}
        onStartPreview={handleStartPreview}
      />

      {/* Simulated 4-Stage Stepper */}
      <ProcessingStepper
        currentStage={previewStage}
        selectedFileName={selectedFile?.name ?? null}
        onExploreSamples={onNavigateToDiscover}
        onInspectSampleNotice={onSelectSampleNotice}
      />

      {/* Clear Phase 2 Notice + Sample Catalog CTA */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card tone="dark" className="min-w-0 space-y-3 lg:col-span-7">
          <SectionHeader
            headingId="upload-disclosure-heading"
            surface="dark"
            title="Phase 1 UI Scope vs Phase 2 Analysis"
            badge={<Badge tone="ice">Demo Safeguard</Badge>}
          />
          <ul className="space-y-2 border-t border-navy-ocean pt-3 text-xs leading-relaxed text-muted-ice sm:text-sm">
            <li className="flex items-start gap-2">
              <FileCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-glacier" aria-hidden="true" />
              <span>
                <strong className="text-pure-white">Active now:</strong> Drag-and-drop, browse,
                empty-file, size-limit, single-file contract, and strict MIME checks driven by{" "}
                <code className="font-mono text-glacier">/api/v1/config</code> (with 10 MB offline
                fallback).
              </span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-lemon" aria-hidden="true" />
              <span>
                <strong className="text-pure-white">Arriving in Phase 2:</strong> Presigned private
                upload storage, server-side file verification, and Google Gemini structured notice
                extraction.
              </span>
            </li>
          </ul>
        </Card>

        <Card tone="light" className="flex min-w-0 flex-col justify-between space-y-4 lg:col-span-5">
          <div className="space-y-2">
            <Badge tone="lemon" size="sm">
              Ready Today
            </Badge>
            <h3 className="text-base font-semibold text-navy">Explore Curated Sample Notices</h3>
            <p className="text-xs leading-relaxed text-navy-ocean sm:text-sm">
              Want to inspect how NoticeLens AI presents deadlines, eligibility, required actions,
              and source evidence snippets right now? Jump straight into the validated sample catalog.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Compass className="h-4 w-4" aria-hidden="true" />}
              rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={onNavigateToDiscover}
            >
              Explore Sample Notices
            </Button>
            {onSelectSampleNotice && (
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<FileSearch className="h-4 w-4" aria-hidden="true" />}
                onClick={() => onSelectSampleNotice("sample_ntc_01")}
              >
                View Sample Notice Detail
              </Button>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
