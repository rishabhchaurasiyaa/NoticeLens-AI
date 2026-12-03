import { DEFAULT_MAX_UPLOAD_BYTES, PresignUploadRequestSchema, type ApiConfig } from "@noticelens/shared";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  ProcessingStepper,
  UploadDropzone,
  resolveUploadPolicy,
  validateUploadFileSelection,
  type UploadFileLike,
} from "./index";

describe("Phase 1.3C-2 uploadValidation & UploadDropzone", () => {
  const validPdf: UploadFileLike = {
    name: "campus-circular-2026.pdf",
    type: "application/pdf",
    size: 256_000,
  };
  const validPng: UploadFileLike = {
    name: "hackathon-poster.png",
    type: "image/png",
    size: 512_000,
  };
  const validJpg: UploadFileLike = {
    name: "internship-flyer.jpg",
    type: "image/jpeg",
    size: 768_000,
  };

  it("uses offline 10 MB and allowed MIME fallback when API config is unavailable", () => {
    const fallbackPolicy = resolveUploadPolicy(undefined);

    expect(fallbackPolicy).toEqual({
      maxUploadBytes: DEFAULT_MAX_UPLOAD_BYTES,
      allowedMimeTypes: ["application/pdf", "image/png", "image/jpeg"],
      source: "fallback",
    });

    for (const file of [validPdf, validPng, validJpg]) {
      const result = validateUploadFileSelection([file], fallbackPolicy);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(PresignUploadRequestSchema.safeParse(result.request).success).toBe(true);
      }
    }
  });

  it("enforces live /api/v1/config upload limits and allowed MIME types when connected", () => {
    const liveConfig: ApiConfig = {
      maxUploadBytes: 2_097_152, // 2 MB
      allowedMimeTypes: ["application/pdf", "image/png"],
      authMode: "demo",
      storageMode: "local",
      demoAvailable: true,
    };

    const livePolicy = resolveUploadPolicy(liveConfig);
    expect(livePolicy.source).toBe("api");
    expect(livePolicy.maxUploadBytes).toBe(2_097_152);
    expect(livePolicy.allowedMimeTypes).toEqual(["application/pdf", "image/png"]);

    // PDF within 2 MB passes
    expect(validateUploadFileSelection([validPdf], livePolicy).ok).toBe(true);

    // File larger than 2 MB (but < 10 MB) fails under live API policy
    const overLiveLimit = validateUploadFileSelection(
      [{ name: "large-poster.pdf", type: "application/pdf", size: 3_000_000 }],
      livePolicy,
    );
    expect(overLiveLimit.ok).toBe(false);
    if (!overLiveLimit.ok) {
      expect(overLiveLimit.code).toBe("FILE_TOO_LARGE");
      expect(overLiveLimit.message).toContain("2.00 MB");
    }

    // JPEG disallowed when live config restricts to PDF & PNG
    const disallowedMime = validateUploadFileSelection([validJpg], livePolicy);
    expect(disallowedMime.ok).toBe(false);
    if (!disallowedMime.ok) {
      expect(disallowedMime.code).toBe("UNSUPPORTED_MIME");
    }
  });

  it("rejects zero-byte files, oversized files, empty/long filenames, and multiple selections", () => {
    const policy = resolveUploadPolicy();

    const emptySelection = validateUploadFileSelection([], policy);
    expect(emptySelection.ok).toBe(false);
    if (!emptySelection.ok) {
      expect(emptySelection.code).toBe("NO_FILES");
    }

    const emptyFile = validateUploadFileSelection(
      [{ name: "empty.pdf", type: "application/pdf", size: 0 }],
      policy,
    );
    expect(emptyFile.ok).toBe(false);
    if (!emptyFile.ok) {
      expect(emptyFile.code).toBe("EMPTY_FILE");
      expect(emptyFile.message).toContain("0 bytes");
    }

    const oversizedFile = validateUploadFileSelection(
      [
        {
          name: "huge-notice.pdf",
          type: "application/pdf",
          size: DEFAULT_MAX_UPLOAD_BYTES + 1,
        },
      ],
      policy,
    );
    expect(oversizedFile.ok).toBe(false);
    if (!oversizedFile.ok) {
      expect(oversizedFile.code).toBe("FILE_TOO_LARGE");
      expect(oversizedFile.message).toContain("10.00 MB");
    }

    const multipleFiles = validateUploadFileSelection([validPdf, validPng], policy);
    expect(multipleFiles.ok).toBe(false);
    if (!multipleFiles.ok) {
      expect(multipleFiles.code).toBe("MULTIPLE_FILES");
      expect(multipleFiles.message).toContain("Multiple files detected (2)");
    }

    const blankName = validateUploadFileSelection(
      [{ name: "   ", type: "application/pdf", size: 1024 }],
      policy,
    );
    expect(blankName.ok).toBe(false);
    if (!blankName.ok) {
      expect(blankName.code).toBe("INVALID_FILE_NAME");
    }
  });

  it("does not trust file extensions alone when MIME types are missing or unsupported", () => {
    const policy = resolveUploadPolicy();

    const spoofedTextAsPdf = validateUploadFileSelection(
      [{ name: "notice.pdf", type: "text/plain", size: 1024 }],
      policy,
    );
    expect(spoofedTextAsPdf.ok).toBe(false);
    if (!spoofedTextAsPdf.ok) {
      expect(spoofedTextAsPdf.code).toBe("UNSUPPORTED_MIME");
    }

    const missingMimePdf = validateUploadFileSelection(
      [{ name: "circular.pdf", type: "", size: 1024 }],
      policy,
    );
    expect(missingMimePdf.ok).toBe(false);
    if (!missingMimePdf.ok) {
      expect(missingMimePdf.code).toBe("UNSUPPORTED_MIME");
      expect(missingMimePdf.message).toContain("extensions alone are not accepted");
    }

    const svgImage = validateUploadFileSelection(
      [{ name: "flyer.svg", type: "image/svg+xml", size: 2048 }],
      policy,
    );
    expect(svgImage.ok).toBe(false);
    if (!svgImage.ok) {
      expect(svgImage.code).toBe("UNSUPPORTED_MIME");
    }
  });

  it("renders UploadDropzone idle, drag-active, error, and selected-file removal controls accurately", () => {
    const policy = resolveUploadPolicy();

    const idleHtml = renderToStaticMarkup(
      <UploadDropzone
        policy={policy}
        selectedFile={null}
        validationError={null}
        onSelectFiles={() => undefined}
        onRemoveFile={() => undefined}
      />,
    );
    expect(idleHtml).toContain("Notice file dropzone");
    expect(idleHtml).toContain('data-drag-active="false"');
    expect(idleHtml).toContain("Browse Notice File");
    expect(idleHtml).toContain("Fallback 10 MB Policy");
    expect(idleHtml).not.toContain('aria-label="Selected file details"');

    const dragActiveHtml = renderToStaticMarkup(
      <UploadDropzone
        policy={policy}
        selectedFile={null}
        validationError={null}
        initialIsDragActive
        onSelectFiles={() => undefined}
        onRemoveFile={() => undefined}
      />,
    );
    expect(dragActiveHtml).toContain('data-drag-active="true"');
    expect(dragActiveHtml).toContain("Drop your campus notice here to validate");

    const errorHtml = renderToStaticMarkup(
      <UploadDropzone
        policy={policy}
        selectedFile={null}
        validationError="Unsupported file type."
        onSelectFiles={() => undefined}
        onRemoveFile={() => undefined}
      />,
    );
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain("File could not be accepted");
    expect(errorHtml).toContain("Unsupported file type.");

    const selectedHtml = renderToStaticMarkup(
      <UploadDropzone
        policy={policy}
        selectedFile={validPng}
        validationError={null}
        onSelectFiles={() => undefined}
        onRemoveFile={() => undefined}
        onStartPreview={() => undefined}
      />,
    );
    expect(selectedHtml).toContain("hackathon-poster.png");
    expect(selectedHtml).toContain("image/png");
    expect(selectedHtml).toContain("Client Validation Passed");
    expect(selectedHtml).toContain("Remove selected file hackathon-poster.png");
    expect(selectedHtml).toContain("Preview Upload Stages");
  });

  it("renders all ProcessingStepper stages truthfully without claiming actual upload or Gemini extraction", () => {
    const activeHtml = renderToStaticMarkup(
      <ProcessingStepper currentStage="reading" selectedFileName="circular.pdf" />,
    );
    expect(activeHtml).toContain("Uploading");
    expect(activeHtml).toContain("Reading notice");
    expect(activeHtml).toContain("Extracting details");
    expect(activeHtml).toContain("Ready");
    expect(activeHtml).toContain('aria-current="step"');
    expect(activeHtml).toContain('aria-valuenow="55"');

    const readyHtml = renderToStaticMarkup(
      <ProcessingStepper
        currentStage="ready"
        selectedFileName="circular.pdf"
        onExploreSamples={() => undefined}
        onInspectSampleNotice={() => undefined}
      />,
    );
    expect(readyHtml).toContain('aria-valuenow="100"');
    expect(readyHtml).toContain("Stage Preview Complete — Local File Only");
    expect(readyHtml).toContain("Inspect Sample Notice Detail");
    expect(readyHtml).toContain("Explore Discover");
    expect(readyHtml).not.toContain("Processed by Gemini");
  });
});
