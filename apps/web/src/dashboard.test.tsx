import {
  DeadlineRecordSchema,
  NoticeCategorySchema,
  NoticeExtractedSchema,
  NoticeModeSchema,
  NoticeSourceSchema,
} from "@noticelens/shared";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { App } from "./App";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  IconButton,
  Input,
  LoadingState,
  SearchInput,
  SectionHeader,
  StatusIndicator,
} from "./components/ui";
import { buildNoticeDeadlines, getSampleNotices } from "./data";
import { DashboardPage } from "./pages/DashboardPage";

describe("Phase 1.1 design system primitives", () => {
  it("renders accessible UI primitives with expected roles and attributes", () => {
    const html = renderToStaticMarkup(
      <div>
        <Button loading>Saving</Button>
        <IconButton aria-label="Bookmark notice">B</IconButton>
        <Card>Card body</Card>
        <Badge tone="glacier" dot>
          Hackathon
        </Badge>
        <Input id="sample-input" label="Course" error="Course is required" />
        <SearchInput id="sample-search" value="hackathon" onChange={() => undefined} />
        <SectionHeader title="Section" description="Subtitle" />
        <EmptyState title="Nothing here" description="Try clearing filters" />
        <LoadingState label="Loading items" cards={2} />
        <StatusIndicator tone="success" label="API Connected" />
      </div>,
    );

    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('aria-label="Bookmark notice"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain("Course is required");
    expect(html).toContain('aria-label="Clear search"');
    expect(html).toContain('role="status"');
    expect(html).toContain("Loading items");
    expect(html).toContain("API Connected");
  });
});

describe("Phase 1.1 & 1.2 sample data and Dashboard", () => {
  it("keeps sample notices and deadlines valid against @noticelens/shared without claiming Gemini processing", () => {
    const referenceDate = "2026-12-03";
    const notices = getSampleNotices(referenceDate);
    const deadlines = buildNoticeDeadlines(notices, referenceDate);

    expect(notices.length).toBeGreaterThanOrEqual(6);
    for (const notice of notices) {
      expect(NoticeSourceSchema.safeParse(notice.source).success).toBe(true);
      expect(NoticeExtractedSchema.safeParse(notice.extracted).success).toBe(true);
      expect(NoticeCategorySchema.safeParse(notice.extracted.category).success).toBe(true);
      expect(NoticeModeSchema.safeParse(notice.extracted.mode).success).toBe(true);
      expect(notice.isSample).toBe(true);
      expect(notice.ai).toBeNull();
    }

    const undatedNotice = notices.find((n) => n.extracted.registrationDeadline === null);
    expect(undatedNotice).toBeDefined();

    for (const item of deadlines) {
      expect(DeadlineRecordSchema.safeParse(item.record).success).toBe(true);
      expect(item.record.status).toBe("active");
    }

    expect(deadlines.some((d) => d.displayState === "due_soon")).toBe(true);
    expect(deadlines.some((d) => d.displayState === "upcoming")).toBe(true);
    expect(deadlines.some((d) => d.displayState === "undated")).toBe(true);
  });

  it("renders AppShell navigation, Dashboard KPIs, sample notices, deadlines, and recommendations", () => {
    const html = renderToStaticMarkup(<App />);

    for (const navLabel of [
      "Dashboard",
      "Discover",
      "Upload",
      "Saved",
      "Deadlines",
      "Profile",
      "Backend Diagnostics",
    ]) {
      expect(html).toContain(navLabel);
    }

    expect(html).toContain("Your campus, decoded. Your opportunities, discovered.");
    expect(html).toContain("Total notices");
    expect(html).toContain("Upcoming deadlines");
    expect(html).toContain("Saved opportunities");
    expect(html).toContain("New opportunities");
    expect(html).toContain("Recent Campus Notices");
    expect(html).toContain("Recommended Opportunities");
    expect(html).toContain("Sample Demo");
    expect(html).toContain("Date unknown");
    expect(html).toContain("Not specified in notice");
    expect(html).not.toContain("Processed by Gemini");
  });

  it("renders loading, search-empty, preview-empty, and error dashboard states cleanly", () => {
    const emptySearchHtml = renderToStaticMarkup(
      <DashboardPage
        searchQuery="nonexistent-keyword-xyz"
        onClearSearch={() => undefined}
        savedIds={new Set<string>(["sample_ntc_01"])}
        onToggleSave={() => undefined}
        onNavigate={() => undefined}
        referenceDate="2026-12-03"
      />,
    );
    expect(emptySearchHtml).toContain("No matching sample notices");
    expect(emptySearchHtml).toContain("Reset filters");

    const loadingHtml = renderToStaticMarkup(
      <DashboardPage
        searchQuery=""
        onClearSearch={() => undefined}
        savedIds={new Set<string>()}
        onToggleSave={() => undefined}
        onNavigate={() => undefined}
        initialPreviewState="loading"
        referenceDate="2026-12-03"
      />,
    );
    expect(loadingHtml).toContain("Loading sample campus notices and deadlines");

    const errorHtml = renderToStaticMarkup(
      <DashboardPage
        searchQuery=""
        onClearSearch={() => undefined}
        savedIds={new Set<string>()}
        onToggleSave={() => undefined}
        onNavigate={() => undefined}
        initialPreviewState="error"
        referenceDate="2026-12-03"
      />,
    );
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain("Restore Sample View");

    const emptyPreviewHtml = renderToStaticMarkup(
      <DashboardPage
        searchQuery=""
        onClearSearch={() => undefined}
        savedIds={new Set<string>(["sample_ntc_01", "sample_ntc_02"])}
        onToggleSave={() => undefined}
        onNavigate={() => undefined}
        initialPreviewState="empty"
        referenceDate="2026-12-03"
      />,
    );
    expect(emptyPreviewHtml).toContain("No matching sample notices");
    expect(emptyPreviewHtml).toContain("No sample deadlines");
    expect(emptyPreviewHtml).toContain("No sample recommendations");
  });

  it("synchronizes search filtering, saved KPI count, and unknown-date rendering", () => {
    const html = renderToStaticMarkup(
      <DashboardPage
        searchQuery="Scholarship"
        onClearSearch={() => undefined}
        savedIds={new Set<string>(["sample_ntc_01", "sample_ntc_02", "sample_ntc_04"])}
        onToggleSave={() => undefined}
        onNavigate={() => undefined}
        referenceDate="2026-12-03"
      />,
    );

    expect(html).toContain("Merit-Cum-Means STEM Scholarship Renewal");
    expect(html).not.toContain("Autonomous Robotics Design Showcase</h3>");
    expect(html).toContain("Remove Merit-Cum-Means STEM Scholarship Renewal from saved opportunities");
    expect(html).toContain("Saved opportunities");
    expect(html).toContain(">3</p>");
    expect(html).toContain("Not specified in notice");
    expect(html).toContain("Date unknown");
  });
});
