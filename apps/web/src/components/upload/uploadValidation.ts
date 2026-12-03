import {
  ALLOWED_MIME_TYPES,
  ApiConfigSchema,
  DEFAULT_MAX_UPLOAD_BYTES,
  PresignUploadRequestSchema,
  type AllowedMimeType,
  type ApiConfig,
  type PresignUploadRequest,
} from "@noticelens/shared";
import { formatFileSize } from "../../data";

export type UploadPreviewStage = "idle" | "uploading" | "reading" | "extracting" | "ready";

export interface UploadStageDefinition {
  readonly id: Exclude<UploadPreviewStage, "idle">;
  readonly stepNumber: number;
  readonly label: string;
  readonly description: string;
}

export const UPLOAD_PREVIEW_STAGES: readonly UploadStageDefinition[] = [
  {
    id: "uploading",
    stepNumber: 1,
    label: "Uploading",
    description: "Simulates file handoff stage; no file leaves your browser during Phase 1 UI preview.",
  },
  {
    id: "reading",
    stepNumber: 2,
    label: "Reading notice",
    description: "Simulates page-level PDF/image inspection before schema structuring.",
  },
  {
    id: "extracting",
    stepNumber: 3,
    label: "Extracting details",
    description: "Represents schema-validated field parsing; Gemini extraction activates in Phase 2.",
  },
  {
    id: "ready",
    stepNumber: 4,
    label: "Ready",
    description: "UI stage preview finished. Real extracted notice records open in Phase 2.",
  },
];

export interface UploadFileLike {
  readonly name: string;
  readonly type: string;
  readonly size: number;
}

export interface UploadValidationPolicy {
  readonly maxUploadBytes: number;
  readonly allowedMimeTypes: readonly AllowedMimeType[];
  readonly source: "api" | "fallback";
}

export type UploadValidationErrorCode =
  | "NO_FILES"
  | "MULTIPLE_FILES"
  | "EMPTY_FILE"
  | "UNSUPPORTED_MIME"
  | "FILE_TOO_LARGE"
  | "INVALID_FILE_NAME";

export type UploadValidationResult =
  | {
      readonly ok: true;
      readonly file: UploadFileLike;
      readonly request: PresignUploadRequest;
    }
  | {
      readonly ok: false;
      readonly code: UploadValidationErrorCode;
      readonly message: string;
    };

/**
 * Resolves the active client-side upload policy from `/api/v1/config` or falls back to shared defaults.
 */
export function resolveUploadPolicy(apiConfig?: ApiConfig): UploadValidationPolicy {
  if (apiConfig) {
    const parsed = ApiConfigSchema.safeParse(apiConfig);
    if (parsed.success) {
      return {
        maxUploadBytes: parsed.data.maxUploadBytes,
        allowedMimeTypes: parsed.data.allowedMimeTypes,
        source: "api",
      };
    }
  }

  return {
    maxUploadBytes: DEFAULT_MAX_UPLOAD_BYTES,
    allowedMimeTypes: [...ALLOWED_MIME_TYPES],
    source: "fallback",
  };
}

/**
 * Validates selected or dropped files against the active upload contract without trusting file extensions alone.
 */
export function validateUploadFileSelection(
  selection: FileList | readonly UploadFileLike[] | null | undefined,
  policy: UploadValidationPolicy = resolveUploadPolicy(),
): UploadValidationResult {
  const files = selection ? Array.from(selection) : [];

  if (files.length === 0) {
    return {
      ok: false,
      code: "NO_FILES",
      message: "Choose a PDF, PNG, or JPEG notice file to inspect.",
    };
  }

  if (files.length > 1) {
    return {
      ok: false,
      code: "MULTIPLE_FILES",
      message: `Multiple files detected (${files.length}). Only one notice document can be analyzed at a time — drop or select a single PDF, PNG, or JPEG file.`,
    };
  }

  const file = files[0]!;
  const normalizedName = file.name.trim();
  const normalizedMime = file.type.trim().toLowerCase();

  if (!normalizedName || normalizedName.length > 255) {
    return {
      ok: false,
      code: "INVALID_FILE_NAME",
      message: "File name must be between 1 and 255 characters.",
    };
  }

  if (!Number.isInteger(file.size) || file.size <= 0) {
    return {
      ok: false,
      code: "EMPTY_FILE",
      message: `"${normalizedName}" is empty (0 bytes). Choose a non-empty PDF, PNG, or JPEG notice.`,
    };
  }

  // Strictly enforce verified MIME type without inferring support from file extension alone
  const isAllowedMime = policy.allowedMimeTypes.some((allowed) => allowed === normalizedMime);
  if (!normalizedMime || !isAllowedMime) {
    return {
      ok: false,
      code: "UNSUPPORTED_MIME",
      message: !normalizedMime
        ? `Unable to verify MIME type for "${normalizedName}" (file extensions alone are not accepted). Accepted MIME types: ${policy.allowedMimeTypes.join(", ")}.`
        : `Unsupported file type "${normalizedMime}". Accepted MIME types: ${policy.allowedMimeTypes.join(", ")}.`,
    };
  }

  if (file.size > policy.maxUploadBytes) {
    return {
      ok: false,
      code: "FILE_TOO_LARGE",
      message: `"${normalizedName}" (${formatFileSize(file.size)}) exceeds the maximum upload size of ${formatFileSize(policy.maxUploadBytes)} (${policy.maxUploadBytes.toLocaleString("en-US")} bytes).`,
    };
  }

  const parsedRequest = PresignUploadRequestSchema.safeParse({
    fileName: normalizedName,
    mimeType: normalizedMime,
    sizeBytes: file.size,
  });

  if (!parsedRequest.success) {
    return {
      ok: false,
      code: "INVALID_FILE_NAME",
      message:
        parsedRequest.error.issues[0]?.message ?? "Selected file metadata failed schema validation.",
    };
  }

  return {
    ok: true,
    file,
    request: parsedRequest.data,
  };
}
