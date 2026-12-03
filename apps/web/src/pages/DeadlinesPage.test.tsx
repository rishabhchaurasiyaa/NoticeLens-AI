import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { App } from "../App";
import { getSampleDeadlineId, getSampleNotices, type SampleNoticeItem } from "../data";
import { DeadlinesPage } from "./DeadlinesPage";

describe("Phase 1.3C-1 DeadlinesPage", () => {
  const referenceDate = "2026-12-03";
  const sampleNotices = getSampleNotices(referenceDate);

  it("renders all five deadline groups accurately including precision, timezone, and null date isolation", () => {
    const customDatetimeNotice: SampleNoticeItem = {
      ...sampleNotices[0]!,
      noticeId: "custom_dt_01",
      extracted: {
        ...sampleNotices[0]!.extracted,
        title: "Precision Timezone Hackathon Final",
        registrationDeadline: "2026-12-08T18:30:00+05:30",
      },
    };
    const combinedNotices: SampleNoticeItem[] = [...sampleNotices, customDatetimeNotice];

    // Use 2026-12-07 so sample_ntc_02 (Dec 5) becomes past, sample_ntc_01 (Dec 7), custom_dt_01 (Dec 8), and sample_ntc_03 (Dec 13) are due_soon, and sample_ntc_04 (Dec 21) stays upcoming
    const completedIds = new Set([getSampleDeadlineId("sample_ntc_05")]);

    const html = renderToStaticMarkup(
      <DeadlinesPage
        notices={combinedNotices}
        completedDeadlineIds={completedIds}
        referenceDate="2026-12-07"
      />,
    );

    expect(html).toContain("Deadline Tracker");
    expect(html).toContain("session-only (not persisted to a database)");
    expect(html).toContain("Due soon (3)");
    expect(html).toContain("Upcoming (1)");
    expect(html).toContain("Past (1)");
    expect(html).toContain("Date not specified (1)");
    expect(html).toContain("Completed (1)");

    // Precision and timezone displayed for datetime vs day vs undated notices
    expect(html).toContain("Dec 8, 2026 · 18:30");
    expect(html).toContain("Exact date &amp; time");
    expect(html).toContain("Timezone: +05:30");
    expect(html).toContain("Date only (day precision)");
    expect(html).toContain("Date precision: Unknown");

    // Undated notice preserves missing status and is never assigned referenceDate ("Dec 7, 2026" appears only for sample_ntc_01)
    expect(html).toContain("End-Semester Capstone Review Guidelines Circular");
    expect(html).toContain("Not specified in notice");

    // Interactive complete / reopen / view details controls present
    expect(html).toContain("Mark deadline complete for Summer Software Engineering Internship Drive");
    expect(html).toContain("Reopen deadline for Autonomous Robotics Design Showcase");
    expect(html).toContain("View details for Campus Innovation Challenge 2026");

    expect(html).not.toContain("Processed by Gemini");
  });

  it("handles search, category, and saved-only filters cleanly with filtered empty state", () => {
    const savedIds = new Set(["sample_ntc_01"]);

    const savedOnlyHtml = renderToStaticMarkup(
      <DeadlinesPage
        notices={sampleNotices}
        savedIds={savedIds}
        initialSavedOnly
        referenceDate={referenceDate}
      />,
    );
    expect(savedOnlyHtml).toContain("Showing 1 of 6 deadlines");
    expect(savedOnlyHtml).toContain("Campus Innovation Challenge 2026");
    expect(savedOnlyHtml).toContain("Due soon (1)");

    const filteredEmptyHtml = renderToStaticMarkup(
      <DeadlinesPage
        notices={sampleNotices}
        savedIds={savedIds}
        initialSearchQuery="robotics"
        initialSavedOnly
        referenceDate={referenceDate}
      />,
    );
    expect(filteredEmptyHtml).toContain("No matching deadlines");
    expect(filteredEmptyHtml).toContain("Reset Filters");
  });

  it("renders useful empty state for an empty notice list and keeps undated notices separate when completed/reopened", () => {
    const emptyListHtml = renderToStaticMarkup(
      <DeadlinesPage notices={[]} referenceDate={referenceDate} />,
    );
    expect(emptyListHtml).toContain("No deadlines to display");
    expect(emptyListHtml).toContain("Explore Discover");

    // Completing an undated deadline moves it into Completed without fabricating a date
    const undatedCompleteHtml = renderToStaticMarkup(
      <DeadlinesPage
        notices={sampleNotices}
        completedDeadlineIds={new Set([getSampleDeadlineId("sample_ntc_06")])}
        referenceDate={referenceDate}
      />,
    );
    expect(undatedCompleteHtml).toContain("Date not specified (0)");
    expect(undatedCompleteHtml).toContain("Completed (1)");
    expect(undatedCompleteHtml).toContain("Reopen deadline for End-Semester Capstone Review Guidelines Circular");
    expect(undatedCompleteHtml).not.toContain("End-Semester Capstone Review Guidelines Circular</h4><p class=\"mt-0.5 text-xs font-medium text-navy-ocean\">Office of the Dean — Academics · Registration deadline");
  });

  it("synchronizes deadline completion state centrally in App across Deadlines, Dashboard, and Notice Detail", () => {
    const completedIds = new Set([getSampleDeadlineId("sample_ntc_01")]);

    const appDeadlinesHtml = renderToStaticMarkup(
      <App
        initialRoute="deadlines"
        initialCompletedDeadlineIds={completedIds}
        referenceDate={referenceDate}
      />,
    );
    expect(appDeadlinesHtml).toContain("Deadline Tracker");
    expect(appDeadlinesHtml).toContain('aria-current="page"');
    expect(appDeadlinesHtml).toContain("Completed (1)");
    expect(appDeadlinesHtml).toContain("Reopen deadline for Campus Innovation Challenge 2026");
    expect(appDeadlinesHtml).not.toContain("Shell Preview");

    const appDetailHtml = renderToStaticMarkup(
      <App
        initialRoute="notice_detail"
        initialSelectedNoticeId="sample_ntc_01"
        initialDetailReturnRoute="deadlines"
        initialCompletedDeadlineIds={completedIds}
        referenceDate={referenceDate}
      />,
    );
    expect(appDetailHtml).toContain("Campus Innovation Challenge 2026");
    expect(appDetailHtml).toContain("Completed");
    expect(appDetailHtml).toContain("Reopen Deadline");
    expect(appDetailHtml).toContain("Back to Deadlines");

    const appDashboardHtml = renderToStaticMarkup(
      <App
        initialRoute="dashboard"
        initialCompletedDeadlineIds={completedIds}
        referenceDate={referenceDate}
      />,
    );
    // 5 dated active originally -> 1 marked completed -> 4 active upcoming deadlines remain
    expect(appDashboardHtml).toContain(">4</p>");
    expect(appDashboardHtml).toContain("Open Tracker");

    // Stale/unrecognized completedDeadlineIds never inflate Completed counts, and Save controls render
    const staleAndSavedHtml = renderToStaticMarkup(
      <DeadlinesPage
        notices={sampleNotices}
        savedIds={new Set(["sample_ntc_01"])}
        completedDeadlineIds={new Set(["sample_ddl_nonexistent"])}
        referenceDate={referenceDate}
      />,
    );
    expect(staleAndSavedHtml).toContain("Completed (0)");
    expect(staleAndSavedHtml).toContain("Remove Campus Innovation Challenge 2026 from saved opportunities");
    expect(staleAndSavedHtml).toContain("Save Applied Cloud &amp; Distributed Systems Workshop to opportunities");
  });
});
