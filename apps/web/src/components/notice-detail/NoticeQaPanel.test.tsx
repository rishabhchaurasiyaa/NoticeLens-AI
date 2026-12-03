import { QuestionRequestSchema, QuestionResponseSchema } from "@noticelens/shared";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { getSampleNotices } from "../../data";
import {
  NoticeQaPanel,
  SUGGESTED_NOTICE_QUESTIONS,
  answerSampleNoticeQuestion,
  validateNoticeQuestionInput,
} from "./index";

describe("Phase 1.3C-3 sampleQa & NoticeQaPanel", () => {
  const referenceDate = "2026-12-03";
  const sampleNotices = getSampleNotices(referenceDate);
  const hackathonNotice = sampleNotices[0]!;
  const capstoneUndatedNotice = sampleNotices[5]!;

  it("validates question input with trimmed 1 to 1000 character schema bounds", () => {
    expect(validateNoticeQuestionInput("")).toMatchObject({ ok: false });
    expect(validateNoticeQuestionInput("     ")).toMatchObject({ ok: false });
    expect(validateNoticeQuestionInput("  x  ")).toEqual({ ok: true, question: "x" });

    const maxValid = ` ${"a".repeat(1000)} `;
    const maxResult = validateNoticeQuestionInput(maxValid);
    expect(maxResult).toEqual({ ok: true, question: "a".repeat(1000) });
    expect(QuestionRequestSchema.safeParse({ question: maxValid }).success).toBe(true);

    const overMax = "a".repeat(1001);
    expect(validateNoticeQuestionInput(overMax)).toMatchObject({ ok: false });
    expect(QuestionRequestSchema.safeParse({ question: overMax }).success).toBe(false);
    expect(() => answerSampleNoticeQuestion(hackathonNotice, "   ")).toThrow(RangeError);
  });

  it("produces grounded schema-validated answerable responses with verbatim sample EvidenceSnippets", () => {
    const deadlineResult = answerSampleNoticeQuestion(
      hackathonNotice,
      "  What is the registration deadline?  ",
    );
    expect(QuestionResponseSchema.safeParse(deadlineResult.response).success).toBe(true);
    expect(deadlineResult.response.answerable).toBe(true);
    expect(deadlineResult.response.answer).toContain("Dec 7, 2026");
    expect(deadlineResult.response.evidence.length).toBeGreaterThan(0);
    expect(deadlineResult.response.evidence[0]?.field).toBe("registrationDeadline");
    expect(deadlineResult.response.evidence[0]?.page).toBe(1);

    const eligibilityResult = answerSampleNoticeQuestion(hackathonNotice, "Who is eligible?");
    expect(eligibilityResult.response.answerable).toBe(true);
    expect(eligibilityResult.response.answer).toContain("Teams of 2 to 4 members");
    expect(eligibilityResult.response.evidence[0]?.field).toBe("eligibility");
    expect(eligibilityResult.response.evidence[0]?.text).toContain("teams of 2 to 4");

    const submitResult = answerSampleNoticeQuestion(
      sampleNotices[2]!,
      "What do I need to submit?",
    );
    expect(submitResult.response.answerable).toBe(true);
    expect(submitResult.response.answer).toContain("Reserve a lab seat");
    expect(submitResult.response.evidence[0]?.field).toBe("requiredActions");
  });

  it("returns explicit unsupported answerable=false with 'Not mentioned in this notice' for unknown or ungrounded questions", () => {
    const winResult = answerSampleNoticeQuestion(hackathonNotice, "Will I definitely win?");
    expect(QuestionResponseSchema.safeParse(winResult.response).success).toBe(true);
    expect(winResult.response.answerable).toBe(false);
    expect(winResult.response.answer).toContain("Not mentioned in this notice");
    expect(winResult.response.evidence).toEqual([]);

    // Undated capstone notice has registrationDeadline: null and must return answerable: false
    const undatedDeadline = answerSampleNoticeQuestion(
      capstoneUndatedNotice,
      "What is the registration deadline?",
    );
    expect(undatedDeadline.response.answerable).toBe(false);
    expect(undatedDeadline.response.answer).toContain("Not mentioned in this notice");
    expect(undatedDeadline.response.evidence[0]?.field).toBe("uncertainties");

    const unrelated = answerSampleNoticeQuestion(
      hackathonNotice,
      "What prizes or catering menu will be served?",
    );
    expect(unrelated.response.answerable).toBe(false);
    expect(unrelated.response.answer).toContain("Not mentioned in this notice");
    expect(unrelated.response.evidence).toEqual([]);
  });

  it("renders suggested question chips, validation alert, grounded answer, unsupported state, and Phase 3 disclosure", () => {
    const idleHtml = renderToStaticMarkup(<NoticeQaPanel notice={hackathonNotice} />);
    expect(idleHtml).toContain("Ask About This Notice");
    expect(idleHtml).toContain("Sample Demo Preview");
    expect(idleHtml).toContain("live Gemini-grounded Q&amp;A will be implemented in Phase 3");
    for (const suggestion of SUGGESTED_NOTICE_QUESTIONS) {
      const escapedQuestion = suggestion.question.replaceAll("&", "&amp;");
      expect(idleHtml).toContain(escapedQuestion);
    }

    const errorHtml = renderToStaticMarkup(
      <NoticeQaPanel
        notice={hackathonNotice}
        initialQuestionInput="   "
        initialValidationError="Enter a question between 1 and 1,000 characters after trimming spaces."
      />,
    );
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('aria-invalid="true"');

    const answeredEntry = answerSampleNoticeQuestion(hackathonNotice, "Who is eligible?");
    const unsupportedEntry = answerSampleNoticeQuestion(hackathonNotice, "Will I definitely win?");

    const populatedHtml = renderToStaticMarkup(
      <NoticeQaPanel
        notice={hackathonNotice}
        initialEntries={[
          { id: "q1", ...answeredEntry },
          { id: "q2", ...unsupportedEntry },
        ]}
      />,
    );

    expect(populatedHtml).toContain("Sample Demo Preview");
    expect(populatedHtml).toContain("Answerable");
    expect(populatedHtml).toContain("eligibility");
    expect(populatedHtml).toContain("Page 1");
    expect(populatedHtml).toContain("Not mentioned in this notice");
    expect(populatedHtml).toContain("No supporting source snippet establishes this claim");
    expect(populatedHtml).not.toContain("Processed by Gemini");
  });
});
