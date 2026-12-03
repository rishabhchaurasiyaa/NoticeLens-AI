# NoticeLens AI — UI/UX Brief

**Version:** 1.0  
**Design direction:** Premium, focused, student-friendly AI productivity product.

## 1. Experience principles

1. Clarity over decoration: students should identify deadlines and actions immediately.
2. Trust through evidence: show original source and extracted content together.
3. Calm hierarchy: avoid overwhelming students with too many cards or alerts.
4. AI transparency: label AI-generated content and uncertainty.
5. Responsive by default: desktop-first for the demo, fully usable on mobile.
6. Accessible: keyboard navigation, semantic controls, readable contrast and visible focus.

## 2. Visual identity

- Product name: NoticeLens AI.
- Tagline: Your campus, decoded. Your opportunities, discovered.
- Tone: intelligent, reliable, helpful, not childish or overly futuristic.
- Primary palette: deep navy / ink, electric indigo, soft violet accent, neutral light surfaces.
- Status colors: green for confirmed/success, amber for needs attention, red for error/overdue; never rely on color alone.
- Typography: modern sans-serif such as Inter or Geist; clear numeric typography for dates.
- Shape language: medium-radius cards, subtle borders, restrained shadows.
- Avoid excessive gradients, glass effects, neon glow and generic AI sparkles.

## 3. Layout system

### Desktop
- Left sidebar: Dashboard, Discover, Saved, Deadlines, Profile.
- Top bar: page title, search, notifications placeholder, profile/demo indicator.
- Main content: constrained content width, consistent spacing grid.
- Optional right rail on notice detail: quick actions and deadline summary.

### Mobile
- Compact top bar.
- Bottom navigation for primary destinations.
- Single-column cards.
- Upload and ask actions remain easy to reach.
- Document preview collapses above extracted details.

## 4. Required screens

### Screen 1: Landing / welcome
- Clear headline and one-line value proposition.
- “Analyze a notice” primary CTA.
- “Try demo” secondary CTA.
- Three-step explanation: Upload → Understand → Act.
- Privacy note: uploads are processed for analysis; explain storage/retention accurately.

### Screen 2: Dashboard
- Greeting and concise overview.
- KPI cards: Processed notices, Saved opportunities, Upcoming deadlines.
- “Recommended for you” only when profile exists; otherwise show setup prompt.
- Recent notices list.
- Upcoming deadline panel.
- Empty state with upload CTA.

### Screen 3: Upload
- Large dropzone.
- Supported formats and maximum size from backend config.
- File list with remove action.
- Analyze button.
- Progress indicator with meaningful stages.
- Clear error recovery.

### Screen 4: Notice review/detail
- Header with title, category and source status.
- Original document preview.
- Extracted facts in scannable sections.
- Distinguish Event date, Registration deadline and Other dates.
- Eligibility and required actions as lists.
- “AI-extracted — verify against source” notice.
- Save, edit and delete actions.
- Ask Gemini panel.

### Screen 5: Ask Gemini
- Conversation area scoped to the current notice.
- Suggested questions:
  - What is the registration deadline?
  - Who is eligible?
  - What do I need to submit?
- Evidence snippets shown below answers.
- Unsupported answer state is explicit and helpful.

### Screen 6: Saved notices
- Search and category filters.
- Saved cards with title, deadline and organizer.
- Remove saved action.
- Empty state.

### Screen 7: Deadline tracker
- Upcoming / Due soon / Past / Date unknown groupings.
- Clear date labels and source links.
- No fabricated countdowns for uncertain dates.
- Calendar-style visualization is optional, not required.

### Screen 8: Profile/preferences
- Major/course, study year and interests.
- Explain why these fields are used.
- Edit and clear controls.
- No unnecessary sensitive personal fields.

## 5. Core components

- AppShell / Sidebar / MobileNav.
- SearchBar.
- StatCard.
- NoticeCard.
- CategoryBadge.
- DeadlineBadge.
- UploadDropzone.
- ProcessingStepper.
- DocumentPreview.
- ExtractedField.
- EvidenceSnippet.
- GroundedAnswer.
- EmptyState.
- ErrorBanner.
- ConfirmDialog.
- Toast/notification.

## 6. Content and microcopy rules

Prefer:
- “Registration deadline”
- “Not specified in this notice”
- “AI-extracted — verify with the original”
- “Why this matches”
- “Could not confirm from the source”

Avoid:
- “100% accurate”
- “Guaranteed eligible”
- “Officially verified” unless a real verification workflow has approved the source
- “Gemini knows everything”
- Invented confidence percentages.

## 7. Interaction and accessibility

- All actions keyboard accessible.
- Focus states visible.
- Inputs have labels and helpful error messages.
- Use semantic headings and landmarks.
- Dialogs trap focus and restore focus on close.
- Respect reduced-motion preference.
- Minimum readable contrast.
- Do not use color as the only status indicator.
- Provide loading text for screen readers.
- Ensure upload errors identify how to fix the issue.

## 8. Motion

- Short, subtle transitions for navigation and card state.
- Processing stepper advances only when backend confirms a stage.
- Avoid fake progress percentages.
- No animation that delays user interaction.

## 9. Responsive breakpoints

Use standard responsive CSS breakpoints (e.g. 640, 768, 1024, 1280 px) and validate at:
- 360 px mobile.
- 768 px tablet.
- 1366 px laptop.
- 1440 px desktop.

## 10. Visual quality acceptance checklist

- Consistent spacing, type scale and icon style.
- No overflowing tables/cards.
- Clear hierarchy for deadline and eligibility.
- Document preview usable on narrow screens.
- All controls have hover, focus, disabled and loading states.
- Empty/error states are designed, not browser defaults.
- Demo data looks realistic and is clearly marked as sample content.
