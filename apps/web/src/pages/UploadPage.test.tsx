import type { ApiConfig } from "@noticelens/shared";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { App } from "../App";
import { UploadPage } from "./UploadPage";

describe("Phase 1.3C-2 UploadPage", () => {
  const sampleApiConfig: ApiConfig = {
    maxUploadBytes: 5_242_880,
    allowedMimeTypes: ["application/pdf", "image/png"],
    authMode: "demo",
    storageMode: "local",
    demoAvailable: true,
  };

  it("renders UploadPage with offline 10 MB fallback constraints and sample notice exploration CTA", () => {
    const html = renderToStaticMarkup(
      <UploadPage onSelectSampleNotice={() => undefined} onNavigateToDiscover={() => undefined} />,
    );

    expect(html).toContain("Upload Notice");
    expect(html).toContain("Offline 10 MB Fallback");
    expect(html).toContain("10.00 MB");
    expect(html).toContain("10,485,760 bytes");
    expect(html).toContain("PDF · PNG · JPEG");
    expect(html).toContain("Drag and drop a campus notice PDF or image");
    expect(html).toContain("Explore Sample Notices");
    expect(html).toContain("View Sample Notice Detail");
    expect(html).toContain("Arriving in Phase 2");
    expect(html).not.toContain("Processed by Gemini");
  });

  it("reflects live /api/v1/config limits and storage/auth metadata when connected", () => {
    const html = renderToStaticMarkup(<UploadPage apiConfig={sampleApiConfig} />);

    expect(html).toContain("Live /api/v1/config Policy");
    expect(html).toContain("Live API Config");
    expect(html).toContain("5.00 MB");
    expect(html).toContain("5,242,880 bytes");
    expect(html).toContain("PDF · PNG");
    expect(html).toContain("local / demo");
  });

  it("renders selected file, simulated stage preview, and error states cleanly without false AI claims", () => {
    const selectedReadyHtml = renderToStaticMarkup(
      <UploadPage
        initialSelectedFile={{
          name: "scholarship-notice.pdf",
          type: "application/pdf",
          size: 420_100,
        }}
        initialPreviewStage="ready"
        onSelectSampleNotice={() => undefined}
        onNavigateToDiscover={() => undefined}
      />,
    );
    expect(selectedReadyHtml).toContain("scholarship-notice.pdf");
    expect(selectedReadyHtml).toContain("Stage Preview Complete");
    expect(selectedReadyHtml).toContain("Uploading");
    expect(selectedReadyHtml).toContain("Reading notice");
    expect(selectedReadyHtml).toContain("Extracting details");
    expect(selectedReadyHtml).toContain("Ready");
    expect(selectedReadyHtml).toContain("Inspect Sample Notice Detail");
    expect(selectedReadyHtml).not.toContain("Processed by Gemini");

    const errorStateHtml = renderToStaticMarkup(
      <UploadPage initialValidationError="Unsupported file type &quot;text/plain&quot;." />,
    );
    expect(errorStateHtml).toContain('role="alert"');
    expect(errorStateHtml).toContain("File could not be accepted");
  });

  it("replaces the Upload placeholder route in App and supports contextual return from sample detail", () => {
    const appUploadHtml = renderToStaticMarkup(<App initialRoute="upload" />);
    expect(appUploadHtml).toContain("Upload Notice");
    expect(appUploadHtml).toContain('aria-current="page"');
    expect(appUploadHtml).toContain("Browse Notice File");
    expect(appUploadHtml).toContain("View Sample Notice Detail");
    expect(appUploadHtml).not.toContain("Shell Preview");

    const detailFromUploadHtml = renderToStaticMarkup(
      <App
        initialRoute="notice_detail"
        initialSelectedNoticeId="sample_ntc_01"
        initialDetailReturnRoute="upload"
      />,
    );
    expect(detailFromUploadHtml).toContain("Campus Innovation Challenge 2026");
    expect(detailFromUploadHtml).toContain("Back to Upload");
    expect(detailFromUploadHtml).toContain("Back to Discover");
    expect(detailFromUploadHtml).toContain("Back to Dashboard");
  });
});
