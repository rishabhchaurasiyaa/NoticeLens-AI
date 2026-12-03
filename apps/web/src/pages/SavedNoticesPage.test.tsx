import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { App } from "../App";
import { getSampleNotices } from "../data";
import { SavedNoticesPage } from "./SavedNoticesPage";

describe("Phase 1.3C-1 SavedNoticesPage", () => {
  const referenceDate = "2026-12-03";
  const sampleNotices = getSampleNotices(referenceDate);

  it("renders saved opportunities with session-only labeling and accurate progress breakdown", () => {
    const savedIds = new Set(["sample_ntc_01", "sample_ntc_02", "sample_ntc_03"]);
    const html = renderToStaticMarkup(
      <SavedNoticesPage
        notices={sampleNotices}
        savedIds={savedIds}
        actionStatusById={{
          sample_ntc_01: "not_started",
          sample_ntc_02: "in_progress",
          sample_ntc_03: "completed",
        }}
        referenceDate={referenceDate}
      />,
    );

    expect(html).toContain("Saved Opportunities");
    expect(html).toContain("session-only (not persisted to a database)");
    expect(html).toContain("Session Only");
    expect(html).toContain("Campus Innovation Challenge 2026");
    expect(html).toContain("Summer Software Engineering Internship Drive");
    expect(html).toContain("Applied Cloud &amp; Distributed Systems Workshop");
    expect(html).toContain("Not started");
    expect(html).toContain("In progress");
    expect(html).toContain("Completed");
    expect(html).toContain("Remove Campus Innovation Challenge 2026 from saved opportunities");
    expect(html).toContain("View details for Campus Innovation Challenge 2026");

    expect(html).not.toContain("Processed by Gemini");
    expect(html).not.toContain("Saved to database");
  });

  it("renders all three SavedActionStatus options with selected status synchronized", () => {
    const savedIds = new Set(["sample_ntc_01"]);

    const notStartedHtml = renderToStaticMarkup(
      <SavedNoticesPage
        notices={sampleNotices}
        savedIds={savedIds}
        actionStatusById={{ sample_ntc_01: "not_started" }}
        referenceDate={referenceDate}
      />,
    );
    expect(notStartedHtml).toContain('value="not_started" selected=""');
    expect(notStartedHtml).toContain('value="in_progress"');
    expect(notStartedHtml).toContain('value="completed"');

    const inProgressHtml = renderToStaticMarkup(
      <SavedNoticesPage
        notices={sampleNotices}
        savedIds={savedIds}
        actionStatusById={{ sample_ntc_01: "in_progress" }}
        referenceDate={referenceDate}
      />,
    );
    expect(inProgressHtml).toContain('value="in_progress" selected=""');

    const completedHtml = renderToStaticMarkup(
      <SavedNoticesPage
        notices={sampleNotices}
        savedIds={savedIds}
        actionStatusById={{ sample_ntc_01: "completed" }}
        referenceDate={referenceDate}
      />,
    );
    expect(completedHtml).toContain('value="completed" selected=""');
  });

  it("supports keyword search, category filtering, and action status filtering with filtered empty state", () => {
    const savedIds = new Set(["sample_ntc_01", "sample_ntc_02", "sample_ntc_04"]);
    const actionStatusById = {
      sample_ntc_01: "not_started" as const,
      sample_ntc_02: "in_progress" as const,
      sample_ntc_04: "completed" as const,
    };

    const bySearch = renderToStaticMarkup(
      <SavedNoticesPage
        notices={sampleNotices}
        savedIds={savedIds}
        actionStatusById={actionStatusById}
        initialSearchQuery="Internship"
        referenceDate={referenceDate}
      />,
    );
    expect(bySearch).toContain("Summer Software Engineering Internship Drive");
    expect(bySearch).not.toContain("Campus Innovation Challenge 2026</h3>");
    expect(bySearch).toContain("Showing 1 of 3 saved");

    const byCategory = renderToStaticMarkup(
      <SavedNoticesPage
        notices={sampleNotices}
        savedIds={savedIds}
        actionStatusById={actionStatusById}
        initialCategory="scholarship"
        referenceDate={referenceDate}
      />,
    );
    expect(byCategory).toContain("Merit-Cum-Means STEM Scholarship Renewal");
    expect(byCategory).not.toContain("Summer Software Engineering Internship Drive</h3>");

    const byStatus = renderToStaticMarkup(
      <SavedNoticesPage
        notices={sampleNotices}
        savedIds={savedIds}
        actionStatusById={actionStatusById}
        initialStatusFilter="in_progress"
        referenceDate={referenceDate}
      />,
    );
    expect(byStatus).toContain("Summer Software Engineering Internship Drive");
    expect(byStatus).not.toContain("Merit-Cum-Means STEM Scholarship Renewal</h3>");

    const filteredEmpty = renderToStaticMarkup(
      <SavedNoticesPage
        notices={sampleNotices}
        savedIds={savedIds}
        actionStatusById={actionStatusById}
        initialCategory="workshop"
        referenceDate={referenceDate}
      />,
    );
    expect(filteredEmpty).toContain("No saved notices match your filters");
    expect(filteredEmpty).toContain("Reset Filters");
  });

  it("renders a useful empty state with Discover navigation when zero saved notices or empty/stale input exist", () => {
    const emptySavedHtml = renderToStaticMarkup(
      <SavedNoticesPage
        notices={sampleNotices}
        savedIds={new Set()}
        referenceDate={referenceDate}
      />,
    );
    expect(emptySavedHtml).toContain("No saved opportunities yet");
    expect(emptySavedHtml).toContain("Explore Discover");

    const staleOnlyHtml = renderToStaticMarkup(
      <SavedNoticesPage
        notices={sampleNotices}
        savedIds={new Set(["nonexistent_notice_id"])}
        referenceDate={referenceDate}
      />,
    );
    expect(staleOnlyHtml).toContain("No saved opportunities yet");
    expect(staleOnlyHtml).toContain("Explore Discover");

    const emptyDatasetHtml = renderToStaticMarkup(
      <SavedNoticesPage
        notices={[]}
        savedIds={new Set(["sample_ntc_01"])}
        referenceDate={referenceDate}
      />,
    );
    expect(emptyDatasetHtml).toContain("No saved opportunities yet");
  });

  it("synchronizes saved notices and action status through central App state across Saved and Notice Detail", () => {
    const appSavedHtml = renderToStaticMarkup(
      <App
        initialRoute="saved"
        initialSavedIds={new Set(["sample_ntc_01", "sample_ntc_04"])}
        initialSavedActionStatusById={{ sample_ntc_04: "in_progress" }}
        referenceDate={referenceDate}
      />,
    );
    expect(appSavedHtml).toContain("Saved Opportunities");
    expect(appSavedHtml).toContain('aria-current="page"');
    expect(appSavedHtml).toContain("Merit-Cum-Means STEM Scholarship Renewal");
    expect(appSavedHtml).toContain('value="in_progress" selected=""');
    expect(appSavedHtml).not.toContain("Shell Preview");

    const syncedDetailHtml = renderToStaticMarkup(
      <App
        initialRoute="notice_detail"
        initialSelectedNoticeId="sample_ntc_04"
        initialDetailReturnRoute="saved"
        initialSavedIds={new Set(["sample_ntc_01", "sample_ntc_04"])}
        initialSavedActionStatusById={{ sample_ntc_04: "in_progress" }}
        referenceDate={referenceDate}
      />,
    );
    expect(syncedDetailHtml).toContain("Saved Opportunity");
    expect(syncedDetailHtml).toContain('value="in_progress" selected=""');
    expect(syncedDetailHtml).toContain("Back to Saved");

    // Unsaved notice hides session Action status selector on NoticeDetailPage
    const unsavedDetailHtml = renderToStaticMarkup(
      <App
        initialRoute="notice_detail"
        initialSelectedNoticeId="sample_ntc_03"
        initialSavedIds={new Set(["sample_ntc_01"])}
        referenceDate={referenceDate}
      />,
    );
    expect(unsavedDetailHtml).toContain("Save Opportunity");
    expect(unsavedDetailHtml).not.toContain('id="detail-action-status-sample_ntc_03"');

    // Organizer and summary queries match saved items accurately
    const byOrganizerAndSummary = renderToStaticMarkup(
      <SavedNoticesPage
        notices={sampleNotices}
        savedIds={new Set(["sample_ntc_03", "sample_ntc_04"])}
        initialSearchQuery="Office of Student Welfare"
        referenceDate={referenceDate}
      />,
    );
    expect(byOrganizerAndSummary).toContain("Merit-Cum-Means STEM Scholarship Renewal");
    expect(byOrganizerAndSummary).toContain("Showing 1 of 2 saved");
  });
});
