import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { App } from "../App";
import {
  EligibilitySection,
  EvidenceSection,
  RequiredActionsSection,
  UncertaintySection,
} from "../components/notice-detail";
import { getDefaultSavedNoticeIds, getSampleNotices } from "../data";
import { NoticeDetailPage } from "./NoticeDetailPage";

describe("Phase 1.3B NoticeDetailPage", () => {
  const referenceDate = "2026-12-03";
  const sampleNotices = getSampleNotices(referenceDate);

  it("renders complete notice details, source metadata, evidence, and illustrative preview label for all six sample notices", () => {
    for (const notice of sampleNotices) {
      const html = renderToStaticMarkup(
        <NoticeDetailPage
          noticeId={notice.noticeId}
          notices={sampleNotices}
          referenceDate={referenceDate}
        />,
      );

      const escapedTitle = notice.extracted.title.replaceAll("&", "&amp;");
      const escapedOrganizer = (notice.extracted.organizer ?? "").replaceAll("&", "&amp;");

      expect(html).toContain(escapedTitle);
      if (escapedOrganizer) {
        expect(html).toContain(escapedOrganizer);
      }
      expect(html).toContain(notice.noticeId);
      expect(html).toContain(notice.source.fileName);
      expect(html).toContain(notice.source.mimeType);
      expect(html).toContain("Sample Demo");
      expect(html).toContain("Illustrative Sample Preview — Not the Original Document");
      expect(html).toContain("Demo Workspace — Curated sample notice record (not Gemini-extracted).");
      expect(html).toContain("Back to Discover");
      expect(html).toContain("Back to Dashboard");
      expect(html).toContain("Ask About This Notice");
      expect(html).toContain("Sample Demo Preview");

      for (const snippet of notice.extracted.evidenceSnippets) {
        const escapedSnippet = snippet.text
          .replaceAll("&", "&amp;")
          .replaceAll(">", "&gt;")
          .replaceAll("<", "&lt;");
        expect(html).toContain(escapedSnippet);
      }
      expect(html).toContain("Page 1");

      expect(html).not.toContain("Processed by Gemini");
      expect(html).not.toMatch(/\bconfidence\b/i);
    }
  });

  it("preserves missing dates and explicit uncertainties without substituting today's date", () => {
    const scholarshipHtml = renderToStaticMarkup(
      <NoticeDetailPage
        noticeId="sample_ntc_04"
        notices={sampleNotices}
        referenceDate={referenceDate}
      />,
    );
    expect(scholarshipHtml).toContain("Not specified in notice");
    expect(scholarshipHtml).toContain("Disbursement date is subject to committee review");

    const capstoneHtml = renderToStaticMarkup(
      <NoticeDetailPage
        noticeId="sample_ntc_06"
        notices={sampleNotices}
        referenceDate={referenceDate}
      />,
    );
    expect(capstoneHtml).toContain("End-Semester Capstone Review Guidelines Circular");
    expect(capstoneHtml).toContain("Not specified in notice");
    expect(capstoneHtml).toContain("Date unknown");
    expect(capstoneHtml).toContain("Report submission date varies by department");
    expect(capstoneHtml).not.toContain("Dec 3, 2026");
  });

  it("handles empty eligibility, required actions, evidence snippets, and uncertainties without inventing content", () => {
    const notice = sampleNotices[0];
    expect(notice).toBeDefined();
    if (!notice) return;

    const emptyHtml = renderToStaticMarkup(
      <div>
        <EligibilitySection eligibility={[]} />
        <RequiredActionsSection requiredActions={[]} />
        <EvidenceSection
          source={notice.source}
          evidenceSnippets={[]}
          sourceLinks={[]}
          originLabel={notice.originLabel}
        />
        <UncertaintySection uncertainties={[]} />
      </div>,
    );

    expect(emptyHtml).toContain("Eligibility requirements are not specified in this notice.");
    expect(emptyHtml).toContain("No required student actions are specified in this notice.");
    expect(emptyHtml).toContain("No supporting evidence snippets are recorded for this sample notice.");
    expect(emptyHtml).toContain(
      "No explicit ambiguities are recorded in this sample notice; always confirm final details",
    );
  });

  it("synchronizes Save/Unsave button state with passed savedIds and App shell state", () => {
    const defaultSaved = getDefaultSavedNoticeIds(sampleNotices);

    const savedHtml = renderToStaticMarkup(
      <NoticeDetailPage
        noticeId="sample_ntc_01"
        notices={sampleNotices}
        savedIds={defaultSaved}
        referenceDate={referenceDate}
      />,
    );
    expect(savedHtml).toContain('aria-pressed="true"');
    expect(savedHtml).toContain("Saved Opportunity");

    const unsavedHtml = renderToStaticMarkup(
      <NoticeDetailPage
        noticeId="sample_ntc_03"
        notices={sampleNotices}
        savedIds={defaultSaved}
        referenceDate={referenceDate}
      />,
    );
    expect(unsavedHtml).toContain('aria-pressed="false"');
    expect(unsavedHtml).toContain("Save Opportunity");

    const appDetailHtml = renderToStaticMarkup(
      <App initialRoute="notice_detail" initialSelectedNoticeId="sample_ntc_02" />,
    );
    expect(appDetailHtml).toContain("Summer Software Engineering Internship Drive");
    expect(appDetailHtml).toContain("Saved Opportunity");
    expect(appDetailHtml).toContain("Registration deadline");
    expect(appDetailHtml).toContain("Illustrative Sample Preview — Not the Original Document");
    expect(appDetailHtml).toContain("Back to Discover");
    expect(appDetailHtml).toContain("Back to Dashboard");
    expect(appDetailHtml).not.toContain("Planned for Phase 1.3B");
  });

  it("renders a graceful not-found state with back navigation for invalid or missing notice IDs", () => {
    const invalidHtml = renderToStaticMarkup(
      <NoticeDetailPage noticeId="nonexistent_notice_99" notices={sampleNotices} />,
    );
    expect(invalidHtml).toContain("Notice not found");
    expect(invalidHtml).toContain("nonexistent_notice_99");
    expect(invalidHtml).toContain("Back to Discover");
    expect(invalidHtml).toContain("Back to Dashboard");

    const missingHtml = renderToStaticMarkup(
      <NoticeDetailPage noticeId={null} notices={sampleNotices} />,
    );
    expect(missingHtml).toContain("No campus notice was selected");
    expect(missingHtml).toContain("Back to Discover");
    expect(missingHtml).toContain("Back to Dashboard");
  });

  it("exposes View Details navigation triggers and contextual App recovery for unknown or missing IDs", () => {
    const appDashboardHtml = renderToStaticMarkup(<App initialRoute="dashboard" />);
    expect(appDashboardHtml).toContain("View Details");
    expect(appDashboardHtml).toContain("View details for Campus Innovation Challenge 2026");

    const unknownRecoveryHtml = renderToStaticMarkup(
      <App
        initialRoute="notice_detail"
        initialSelectedNoticeId="unknown_notice_99"
        initialDetailReturnRoute="saved"
      />,
    );
    expect(unknownRecoveryHtml).toContain("Notice not found");
    expect(unknownRecoveryHtml).toContain("unknown_notice_99");
    expect(unknownRecoveryHtml).toContain("Back to Saved");
    expect(unknownRecoveryHtml).toContain("Back to Discover");
    expect(unknownRecoveryHtml).toContain("Back to Dashboard");

    const missingRecoveryHtml = renderToStaticMarkup(
      <App
        initialRoute="notice_detail"
        initialSelectedNoticeId={null}
        initialDetailReturnRoute="deadlines"
      />,
    );
    expect(missingRecoveryHtml).toContain("No campus notice was selected");
    expect(missingRecoveryHtml).toContain("Back to Deadlines");
  });
});
