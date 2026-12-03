import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { App } from "../App";
import {
  SAMPLE_STUDENT_PROFILE,
  getSampleNotices,
  normalizeStudentProfile,
  selectRecommendedNotices,
  toggleProfileInterest,
  type SampleStudentProfile,
} from "../data";
import { ProfilePage } from "./ProfilePage";

describe("Phase 1.3C-3 ProfilePage and session preference recommendations", () => {
  const referenceDate = "2026-12-03";
  const sampleNotices = getSampleNotices(referenceDate);

  it("renders Demo Guest Mode disclosure, session profile fields, interest toggles, and sample matches without implying persistence", () => {
    const html = renderToStaticMarkup(
      <ProfilePage
        profile={SAMPLE_STUDENT_PROFILE}
        notices={sampleNotices}
        referenceDate={referenceDate}
      />,
    );

    expect(html).toContain("Student Profile &amp; Preferences");
    expect(html).toContain("Demo Guest Mode");
    expect(html).toContain("session state only (no user accounts or database persistence)");
    expect(html).toContain("Demo Student");
    expect(html).toContain("Computer Science and Engineering");
    expect(html).toContain("Live Recommendation Preview (3)");
    expect(html).toContain("Why this matches:");
    expect(html).toContain("Hackathons");
    expect(html).toContain("Internships");
    expect(html).toContain("Workshops");
    expect(html).toContain("Scholarships");
    expect(html).toContain("Competitions");
    expect(html).toContain("Academic Circulars");
    expect(html).toContain('id="profile-study-year"');
    expect(html).toContain('aria-describedby="profile-study-year-hint"');
    expect(html).toContain("Year 2 (Second year)");
    expect(html).not.toContain("Sign out");
    expect(html).not.toContain("Saved to account");
  });

  it("updates recommendations accurately when interests, major, or study year change", () => {
    // Toggling off hackathons and toggling on scholarships changes match list dynamically
    let updated = toggleProfileInterest(SAMPLE_STUDENT_PROFILE, "hackathons");
    updated = toggleProfileInterest(updated, "scholarships");
    const changedMatches = selectRecommendedNotices(sampleNotices, updated, referenceDate);
    expect(changedMatches.map((m) => m.notice.noticeId)).toEqual([
      "sample_ntc_02",
      "sample_ntc_03",
      "sample_ntc_04",
    ]);

    const changedHtml = renderToStaticMarkup(
      <ProfilePage profile={updated} notices={sampleNotices} referenceDate={referenceDate} />,
    );
    expect(changedHtml).toContain("Live Recommendation Preview (3)");
    expect(changedHtml).toContain("Merit-Cum-Means STEM Scholarship Renewal");
    expect(changedHtml).not.toContain("Campus Innovation Challenge 2026</h3>");

    // Enabling academic at Year 2 matches 0, whereas Year 4 matches Capstone Circular
    const year4Academic: SampleStudentProfile = {
      displayName: "Senior Scholar",
      major: "Computer Science and Engineering",
      studyYear: 4,
      interests: ["academic"],
    };
    const year4Html = renderToStaticMarkup(
      <ProfilePage profile={year4Academic} notices={sampleNotices} referenceDate={referenceDate} />,
    );
    expect(year4Html).toContain("Live Recommendation Preview (1)");
    expect(year4Html).toContain("End-Semester Capstone Review Guidelines Circular");
  });

  it("handles empty preferences, validation bounds, normalization, and invalid study years safely", () => {
    const normalized = normalizeStudentProfile({
      displayName: "  Ada Lovelace  ",
      major: "  CSE ",
      studyYear: 99,
      interests: ["Hackathons", " hackathons ", ""],
    });
    expect(normalized).toEqual({
      displayName: "Ada Lovelace",
      major: "CSE",
      studyYear: 6,
      interests: ["hackathons"],
    });

    const invalidYearNormalized = normalizeStudentProfile({
      displayName: "Student",
      major: "ECE",
      studyYear: Number.NaN,
      interests: [],
    });
    expect(invalidYearNormalized.studyYear).toBe(1);

    const emptyProfileHtml = renderToStaticMarkup(
      <ProfilePage
        profile={{ displayName: "", major: "", studyYear: 1, interests: [] }}
        notices={sampleNotices}
        referenceDate={referenceDate}
      />,
    );
    expect(emptyProfileHtml).toContain("Live Recommendation Preview (0)");
    expect(emptyProfileHtml).toContain("No matching sample recommendations");
    expect(emptyProfileHtml).toContain("Reset to Sample Default");

    const overlongNameHtml = renderToStaticMarkup(
      <ProfilePage
        profile={{ ...SAMPLE_STUDENT_PROFILE, displayName: "A".repeat(81) }}
        notices={sampleNotices}
        referenceDate={referenceDate}
      />,
    );
    expect(overlongNameHtml).toContain("Display name must be 80 characters or fewer.");
  });

  it("integrates Profile route and recommendation state centrally in App across Profile, Dashboard, and Notice Detail", () => {
    const customProfile: SampleStudentProfile = {
      displayName: "Custom Session Student",
      major: "Robotics Engineering",
      studyYear: 3,
      interests: ["competitions"],
    };

    const appProfileHtml = renderToStaticMarkup(
      <App
        initialRoute="profile"
        initialProfile={customProfile}
        referenceDate={referenceDate}
      />,
    );
    expect(appProfileHtml).toContain("Student Profile &amp; Preferences");
    expect(appProfileHtml).toContain('aria-current="page"');
    expect(appProfileHtml).toContain("Autonomous Robotics Design Showcase");
    expect(appProfileHtml).not.toContain("Shell Preview");

    const appDashboardHtml = renderToStaticMarkup(
      <App
        initialRoute="dashboard"
        initialProfile={customProfile}
        referenceDate={referenceDate}
      />,
    );
    expect(appDashboardHtml).toContain("Robotics Engineering");
    expect(appDashboardHtml).toContain("Autonomous Robotics Design Showcase");
    expect(appDashboardHtml).toContain("Matches profile interest &#x27;competitions&#x27;");

    const detailFromProfileHtml = renderToStaticMarkup(
      <App
        initialRoute="notice_detail"
        initialSelectedNoticeId="sample_ntc_05"
        initialDetailReturnRoute="profile"
        referenceDate={referenceDate}
      />,
    );
    expect(detailFromProfileHtml).toContain("Back to Profile");
    expect(detailFromProfileHtml).toContain("Ask About This Notice");
  });
});
