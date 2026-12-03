import {
  QuestionRequestSchema,
  QuestionResponseSchema,
  type EvidenceSnippet,
  type QuestionResponse,
} from "@noticelens/shared";
import { NOTICE_MODE_LABELS, formatDisplayDate, type SampleNoticeItem } from "../../data";

export interface SuggestedNoticeQuestion {
  readonly id: string;
  readonly label: string;
  readonly question: string;
  readonly expectedUnsupported?: boolean;
}

export const SUGGESTED_NOTICE_QUESTIONS: readonly SuggestedNoticeQuestion[] = [
  {
    id: "deadline",
    label: "Registration deadline",
    question: "What is the registration deadline?",
  },
  {
    id: "eligibility",
    label: "Eligibility",
    question: "Who is eligible?",
  },
  {
    id: "actions",
    label: "What to submit",
    question: "What do I need to submit?",
  },
  {
    id: "venue_mode",
    label: "Venue & mode",
    question: "Where is it held and what is the event mode?",
  },
  {
    id: "unsupported_win",
    label: "Test unsupported",
    question: "Will I definitely win?",
    expectedUnsupported: true,
  },
];

export type QuestionInputValidationResult =
  | { readonly ok: true; readonly question: string }
  | { readonly ok: false; readonly message: string };

/**
 * Validates and trims a notice Q&A question against QuestionRequestSchema (1..1000 characters).
 */
export function validateNoticeQuestionInput(rawQuestion: string): QuestionInputValidationResult {
  const parsed = QuestionRequestSchema.safeParse({ question: rawQuestion });
  if (!parsed.success) {
    const trimmedLength = rawQuestion.trim().length;
    if (trimmedLength === 0) {
      return {
        ok: false,
        message: "Enter a question between 1 and 1,000 characters after trimming spaces.",
      };
    }
    return {
      ok: false,
      message: "Question must be 1,000 characters or fewer after trimming.",
    };
  }
  return { ok: true, question: parsed.data.question };
}

function selectNoticeEvidenceForFields(
  notice: SampleNoticeItem,
  preferredFields: readonly string[],
  fallbackSnippet?: EvidenceSnippet,
): EvidenceSnippet[] {
  const matched = notice.extracted.evidenceSnippets.filter((snippet) =>
    preferredFields.includes(snippet.field),
  );
  if (matched.length > 0) {
    return matched;
  }
  return fallbackSnippet ? [fallbackSnippet] : [];
}

/**
 * Resolves a curated, schema-validated QuestionResponse grounded strictly in the notice's own fields and evidence snippets.
 */
export function answerSampleNoticeQuestion(
  notice: SampleNoticeItem,
  rawQuestion: string,
): { readonly question: string; readonly response: QuestionResponse } {
  const validatedInput = validateNoticeQuestionInput(rawQuestion);
  if (!validatedInput.ok) {
    throw new RangeError(validatedInput.message);
  }

  const question = validatedInput.question;
  const normalized = question.toLowerCase();
  const { extracted } = notice;

  // Explicit unanswerable / speculative / out-of-scope checks
  if (
    /\b(definitely|guarantee\w*|win|winning|selected|chances|odds|percent\w*|score)\b/.test(
      normalized,
    )
  ) {
    const response = QuestionResponseSchema.parse({
      answerable: false,
      answer: `Not mentioned in this notice. The sample notice "${extracted.title}" states rules, dates, and documented criteria only and cannot establish selection outcomes or guarantee winning.`,
      evidence: [],
    });
    return { question, response };
  }

  // 1. Registration deadline
  if (/\b(deadlines?|last date|register by|registration date|closing|due)\b/.test(normalized)) {
    if (extracted.registrationDeadline === null) {
      const uncertaintyDetail =
        extracted.uncertainties.length > 0 ? ` ${extracted.uncertainties.join(" ")}` : "";
      const response = QuestionResponseSchema.parse({
        answerable: false,
        answer: `Not mentioned in this notice. No registration deadline is specified in "${extracted.title}".${uncertaintyDetail}`,
        evidence: selectNoticeEvidenceForFields(notice, ["uncertainties", "registrationDeadline"]),
      });
      return { question, response };
    }

    const formatted = formatDisplayDate(extracted.registrationDeadline);
    const response = QuestionResponseSchema.parse({
      answerable: true,
      answer: `Registration deadline for "${extracted.title}" is ${formatted} (${extracted.registrationDeadline}).`,
      evidence: selectNoticeEvidenceForFields(notice, ["registrationDeadline"], {
        field: "registrationDeadline",
        text: `Documented registrationDeadline: ${extracted.registrationDeadline} (${formatted}).`,
        page: notice.extracted.evidenceSnippets[0]?.page ?? null,
      }),
    });
    return { question, response };
  }

  // 2. Eligibility criteria
  if (/\b(eligib\w*|who can|qualif\w*|cgpa|branch|year|students?|teams?|prerequisites?|criteria)\b/.test(normalized)) {
    if (extracted.eligibility.length === 0) {
      const response = QuestionResponseSchema.parse({
        answerable: false,
        answer: `Not mentioned in this notice. Eligibility requirements are not specified in "${extracted.title}".`,
        evidence: selectNoticeEvidenceForFields(notice, ["uncertainties"]),
      });
      return { question, response };
    }

    const response = QuestionResponseSchema.parse({
      answerable: true,
      answer: `Documented eligibility for "${extracted.title}": ${extracted.eligibility.join("; ")}.`,
      evidence: selectNoticeEvidenceForFields(notice, ["eligibility"], {
        field: "eligibility",
        text: extracted.eligibility.join("; "),
        page: notice.extracted.evidenceSnippets[0]?.page ?? null,
      }),
    });
    return { question, response };
  }

  // 3. Required actions / submission steps
  if (/\b(submit\w*|submission\w*|need to do|actions?|apply\w*|applications?|steps?|upload\w*|documents?|forms?|reserve)\b/.test(normalized)) {
    if (extracted.requiredActions.length === 0) {
      const response = QuestionResponseSchema.parse({
        answerable: false,
        answer: `Not mentioned in this notice. No required student submission actions are documented in "${extracted.title}".`,
        evidence: selectNoticeEvidenceForFields(notice, ["uncertainties"]),
      });
      return { question, response };
    }

    const response = QuestionResponseSchema.parse({
      answerable: true,
      answer: `Documented required steps for "${extracted.title}": ${extracted.requiredActions.join("; ")}.`,
      evidence: selectNoticeEvidenceForFields(notice, ["requiredActions"], {
        field: "requiredActions",
        text: extracted.requiredActions.join("; "),
        page: notice.extracted.evidenceSnippets[0]?.page ?? null,
      }),
    });
    return { question, response };
  }

  // 4. Venue & event mode
  if (/\b(where|venue|locations?|rooms?|halls?|auditorium|mode|online|in person|hybrid)\b/.test(normalized)) {
    if (!extracted.venue && extracted.mode === "unknown") {
      const response = QuestionResponseSchema.parse({
        answerable: false,
        answer: `Not mentioned in this notice. Neither venue nor event mode is specified in "${extracted.title}".`,
        evidence: [],
      });
      return { question, response };
    }

    const venueText = extracted.venue ?? "Venue not specified in notice";
    const modeLabel = NOTICE_MODE_LABELS[extracted.mode];
    const response = QuestionResponseSchema.parse({
      answerable: true,
      answer: `"${extracted.title}" mode is ${modeLabel}; venue: ${venueText}.`,
      evidence: selectNoticeEvidenceForFields(notice, ["venue"], {
        field: "venue",
        text: `${venueText} (${modeLabel}).`,
        page: notice.extracted.evidenceSnippets[0]?.page ?? null,
      }),
    });
    return { question, response };
  }

  // 5. Event dates / schedule
  if (/\b(event date|when|start|end|schedule|dates?)\b/.test(normalized)) {
    if (!extracted.eventStart) {
      const response = QuestionResponseSchema.parse({
        answerable: false,
        answer: `Not mentioned in this notice. Event start and end dates are not specified in "${extracted.title}".`,
        evidence: selectNoticeEvidenceForFields(notice, ["uncertainties"]),
      });
      return { question, response };
    }

    const startText = formatDisplayDate(extracted.eventStart);
    const endText = extracted.eventEnd ? ` to ${formatDisplayDate(extracted.eventEnd)}` : "";
    const response = QuestionResponseSchema.parse({
      answerable: true,
      answer: `Event date documented for "${extracted.title}": ${startText}${endText}.`,
      evidence: selectNoticeEvidenceForFields(notice, ["eventStart"], {
        field: "eventStart",
        text: `${extracted.eventStart}${extracted.eventEnd ? ` to ${extracted.eventEnd}` : ""}`,
        page: notice.extracted.evidenceSnippets[0]?.page ?? null,
      }),
    });
    return { question, response };
  }

  // 6. Organizer
  if (/\b(organizer|organized by|who is hosting|host|cell|department)\b/.test(normalized)) {
    if (!extracted.organizer) {
      const response = QuestionResponseSchema.parse({
        answerable: false,
        answer: `Not mentioned in this notice. No organizer is specified in "${extracted.title}".`,
        evidence: [],
      });
      return { question, response };
    }

    const response = QuestionResponseSchema.parse({
      answerable: true,
      answer: `Organizer documented for "${extracted.title}": ${extracted.organizer}.`,
      evidence: [
        {
          field: "organizer",
          text: extracted.organizer,
          page: notice.extracted.evidenceSnippets[0]?.page ?? null,
        },
      ],
    });
    return { question, response };
  }

  // Explicit unsupported fallback for anything absent from sample notice fields
  const response = QuestionResponseSchema.parse({
    answerable: false,
    answer: `Not mentioned in this notice. The sample notice "${extracted.title}" does not contain verified details answering "${question}". Live full-document Gemini Q&A will activate in Phase 3.`,
    evidence: [],
  });
  return { question, response };
}
