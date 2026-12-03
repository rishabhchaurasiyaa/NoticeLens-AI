import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { App } from "../App";
import { countSavedNotices, getDefaultSavedNoticeIds, getSampleNotices } from "../data";
import { DiscoverPage } from "./DiscoverPage";

describe("Phase 1.3A DiscoverPage", () => {
  const referenceDate = "2026-12-03";
  const sampleNotices = getSampleNotices(referenceDate);

  it("renders Discover header, all curated sample notices, and clear demo indicators without Gemini claims", () => {
    const html = renderToStaticMarkup(<DiscoverPage referenceDate={referenceDate} />);

    expect(html).toContain("Discover Opportunities");
    expect(html).toContain("Explore campus events, internships, scholarships and more.");
    expect(html).toContain("Demo Workspace — Curated sample campus notices (not Gemini-extracted).");
    expect(html).toContain("Sample Campus Catalog");
    expect(html).toContain("Sample Demo");
    expect(html).toContain("Showing");
    expect(html).toContain("6 of 6");
    expect(html).toContain("Saved");

    for (const notice of sampleNotices) {
      const escapedTitle = notice.extracted.title.replaceAll("&", "&amp;");
      expect(html).toContain(escapedTitle);
      expect(html).toContain(`View details for ${escapedTitle}`);
    }

    for (const categoryLabel of [
      "All",
      "Hackathons",
      "Internships",
      "Workshops",
      "Scholarships",
      "Competitions",
      "Academic",
    ]) {
      expect(html).toContain(categoryLabel);
    }

    expect(html).not.toContain("Processed by Gemini");
    expect(html).not.toMatch(/\bconfidence\b/i);
  });

  it("supports search by title, organizer, and summary", () => {
    const byTitle = renderToStaticMarkup(
      <DiscoverPage initialSearchQuery="Autonomous Robotics" referenceDate={referenceDate} />,
    );
    expect(byTitle).toContain("Autonomous Robotics Design Showcase");
    expect(byTitle).toContain("1 of 6");
    expect(byTitle).not.toContain("Campus Innovation Challenge 2026</h3>");

    const byOrganizer = renderToStaticMarkup(
      <DiscoverPage initialSearchQuery="ACM Student Chapter" referenceDate={referenceDate} />,
    );
    expect(byOrganizer).toContain("Applied Cloud &amp; Distributed Systems Workshop");
    expect(byOrganizer).toContain("1 of 6");
    expect(byOrganizer).not.toContain("Merit-Cum-Means STEM Scholarship Renewal</h3>");

    const bySummary = renderToStaticMarkup(
      <DiscoverPage initialSearchQuery="tuition assistance" referenceDate={referenceDate} />,
    );
    expect(bySummary).toContain("Merit-Cum-Means STEM Scholarship Renewal");
    expect(bySummary).toContain("1 of 6");
    expect(bySummary).not.toContain("Campus Innovation Challenge 2026</h3>");
  });

  it("filters by category, supports combined search + category, and shows an actionable empty state", () => {
    const workshopOnly = renderToStaticMarkup(
      <DiscoverPage initialCategory="workshop" referenceDate={referenceDate} />,
    );
    expect(workshopOnly).toContain("Applied Cloud &amp; Distributed Systems Workshop");
    expect(workshopOnly).toContain("Active: Workshops");
    expect(workshopOnly).toContain("1 of 6");

    const combinedMatch = renderToStaticMarkup(
      <DiscoverPage
        initialCategory="internship"
        initialSearchQuery="cloud"
        referenceDate={referenceDate}
      />,
    );
    expect(combinedMatch).toContain("Summer Software Engineering Internship Drive");
    expect(combinedMatch).toContain("1 of 6");

    const combinedEmpty = renderToStaticMarkup(
      <DiscoverPage
        initialCategory="scholarship"
        initialSearchQuery="robotics"
        referenceDate={referenceDate}
      />,
    );
    expect(combinedEmpty).toContain("0 of 6");
    expect(combinedEmpty).toContain("No matching opportunities found");
    expect(combinedEmpty).toContain("Reset Filters");
  });

  it("handles missing dates cleanly without falling back to today's date", () => {
    const capstoneOnly = renderToStaticMarkup(
      <DiscoverPage initialCategory="academic" referenceDate={referenceDate} />,
    );
    expect(capstoneOnly).toContain("End-Semester Capstone Review Guidelines Circular");
    expect(capstoneOnly).toContain("Date unknown");
    expect(capstoneOnly).not.toContain("Dec 3, 2026");

    const scholarshipOnly = renderToStaticMarkup(
      <DiscoverPage initialCategory="scholarship" referenceDate={referenceDate} />,
    );
    expect(scholarshipOnly).toContain("Not specified in notice");
  });

  it("synchronizes Save/Unsave counts and integrates with App discover and notice_detail navigation", () => {
    const defaultSaved = getDefaultSavedNoticeIds(sampleNotices);
    expect(countSavedNotices(sampleNotices, defaultSaved)).toBe(2);

    const updatedSaved = new Set(defaultSaved);
    updatedSaved.add("sample_ntc_03");
    const savedHtml = renderToStaticMarkup(
      <DiscoverPage savedIds={updatedSaved} referenceDate={referenceDate} />,
    );
    expect(savedHtml).toContain("Saved Applied Cloud &amp; Distributed Systems Workshop");
    expect(savedHtml).toContain(">3</p>");

    const appDiscoverHtml = renderToStaticMarkup(<App initialRoute="discover" />);
    expect(appDiscoverHtml).toContain("Discover Opportunities");
    expect(appDiscoverHtml).toContain('aria-current="page"');

    const appDetailHandoffHtml = renderToStaticMarkup(
      <App initialRoute="notice_detail" initialSelectedNoticeId="sample_ntc_05" />,
    );
    expect(appDetailHandoffHtml).toContain("Notice Details");
    expect(appDetailHandoffHtml).toContain("Autonomous Robotics Design Showcase");
    expect(appDetailHandoffHtml).toContain("sample_ntc_05");
    expect(appDetailHandoffHtml).toContain("Illustrative Sample Preview — Not the Original Document");
    expect(appDetailHandoffHtml).toContain("Event Overview");
    expect(appDetailHandoffHtml).toContain("Back to Discover");
  });
});
