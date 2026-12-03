import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileImage,
  FileText,
  Play,
  ShieldCheck,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { formatFileSize } from "../../data";
import { Badge, Button, Card } from "../ui";
import type { UploadFileLike, UploadValidationPolicy } from "./uploadValidation";

export interface UploadDropzoneProps {
  policy: UploadValidationPolicy;
  selectedFile: UploadFileLike | null;
  validationError: string | null;
  isProcessing?: boolean;
  hasCompletedPreview?: boolean;
  initialIsDragActive?: boolean;
  onSelectFiles: (files: FileList | readonly UploadFileLike[] | null) => void;
  onRemoveFile: () => void;
  onStartPreview?: () => void;
}

export function UploadDropzone({
  policy,
  selectedFile,
  validationError,
  isProcessing = false,
  hasCompletedPreview = false,
  initialIsDragActive = false,
  onSelectFiles,
  onRemoveFile,
  onStartPreview,
}: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const dragDepthRef = useRef(0);
  const [isDragActive, setIsDragActive] = useState(initialIsDragActive);

  const acceptAttribute = policy.allowedMimeTypes.join(",");

  const handleBrowseClick = () => {
    if (isProcessing) {
      return;
    }
    inputRef.current?.click();
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    onSelectFiles(event.currentTarget.files);
    event.currentTarget.value = "";
  };

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (isProcessing) {
      return;
    }
    dragDepthRef.current += 1;
    setIsDragActive(true);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isProcessing && event.dataTransfer) {
      event.dataTransfer.dropEffect = "copy";
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragActive(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragActive(false);
    if (isProcessing) {
      return;
    }
    onSelectFiles(event.dataTransfer?.files ?? null);
  };

  const isSelectedImage =
    selectedFile?.type === "image/png" || selectedFile?.type === "image/jpeg";

  return (
    <Card tone="light" className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-glacier/50 pb-3.5">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-navy">Select Campus Notice Document</h3>
          <p className="mt-0.5 text-xs text-navy-ocean">
            Single-file upload check per NoticeLens contract (MIME types verified strictly;
            extensions alone are never trusted).
          </p>
        </div>
        <Badge tone={policy.source === "api" ? "glacier" : "ice"} size="sm">
          {policy.source === "api" ? "Live API Limits" : "Fallback 10 MB Policy"}
        </Badge>
      </div>

      {/* Drag-and-Drop Zone */}
      <div
        role="region"
        aria-label="Notice file dropzone"
        data-drag-active={isDragActive ? "true" : "false"}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={[
          "rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors sm:px-6 sm:py-8",
          isDragActive
            ? "border-[#D8CA3E] bg-navy text-pure-white ring-2 ring-lemon"
            : "border-glacier bg-navy-deep text-ice hover:border-glacier/90",
          isProcessing ? "opacity-80" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <input
          ref={inputRef}
          id="notice-upload-file-input"
          type="file"
          accept={acceptAttribute}
          disabled={isProcessing}
          aria-label="Choose a campus notice PDF, PNG, or JPEG file"
          onChange={handleInputChange}
          className="sr-only"
        />

        <div className="mx-auto flex max-w-lg flex-col items-center space-y-3">
          <span
            className={[
              "flex h-12 w-12 items-center justify-center rounded-xl border",
              isDragActive
                ? "border-lemon bg-lemon text-navy"
                : "border-glacier/40 bg-navy-ocean text-glacier",
            ].join(" ")}
          >
            <UploadCloud className="h-6 w-6" aria-hidden="true" />
          </span>

          <div className="space-y-1">
            <p className="text-sm font-semibold text-pure-white sm:text-base">
              {isDragActive
                ? "Drop your campus notice here to validate"
                : "Drag and drop a campus notice PDF or image"}
            </p>
            <p className="text-xs leading-relaxed text-muted-ice">
              One file at a time · Accepted MIME types:{" "}
              <span className="font-mono text-glacier">{policy.allowedMimeTypes.join(", ")}</span>{" "}
              · Max size:{" "}
              <span className="font-mono text-lemon">{formatFileSize(policy.maxUploadBytes)}</span>
            </p>
          </div>

          <div className="pt-1">
            <Button
              variant="primary"
              size="md"
              disabled={isProcessing}
              leftIcon={<UploadCloud className="h-4 w-4" aria-hidden="true" />}
              onClick={handleBrowseClick}
            >
              Browse Notice File
            </Button>
          </div>
        </div>
      </div>

      {/* Validation Error Alert */}
      {validationError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-red-300 bg-red-50 p-3.5 text-xs text-red-950 sm:text-sm"
        >
          <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-red-700" aria-hidden="true" />
          <div className="min-w-0 space-y-1">
            <p className="font-semibold text-red-950">File could not be accepted</p>
            <p className="wrap-break-word text-red-900">{validationError}</p>
          </div>
        </div>
      )}

      {/* Selected File Details */}
      {selectedFile && (
        <div
          aria-label="Selected file details"
          className="rounded-xl border border-glacier bg-ice p-4 text-navy"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex min-w-0 items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-glacier bg-navy text-glacier">
                {isSelectedImage ? (
                  <FileImage className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <FileText className="h-5 w-5" aria-hidden="true" />
                )}
              </span>

              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-mono text-sm font-semibold break-all text-navy">
                    {selectedFile.name}
                  </p>
                  <Badge
                    tone={hasCompletedPreview ? "lemon" : "glacier"}
                    size="sm"
                    icon={
                      hasCompletedPreview ? (
                        <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                      ) : (
                        <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
                      )
                    }
                  >
                    {hasCompletedPreview ? "Stage Preview Complete" : "Client Validation Passed"}
                  </Badge>
                </div>

                <p className="font-mono text-xs text-navy-ocean">
                  {`${selectedFile.type} · ${formatFileSize(selectedFile.size)} (${selectedFile.size.toLocaleString("en-US")} bytes)`}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {onStartPreview && (
                <Button
                  variant="secondary"
                  size="sm"
                  loading={isProcessing}
                  disabled={isProcessing}
                  leftIcon={<Play className="h-3.5 w-3.5" aria-hidden="true" />}
                  onClick={onStartPreview}
                >
                  {isProcessing
                    ? "Running Preview..."
                    : hasCompletedPreview
                      ? "Replay Preview"
                      : "Preview Upload Stages"}
                </Button>
              )}

              <Button
                variant="outline"
                size="sm"
                disabled={isProcessing}
                leftIcon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                aria-label={`Remove selected file ${selectedFile.name}`}
                onClick={onRemoveFile}
              >
                Remove File
              </Button>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
