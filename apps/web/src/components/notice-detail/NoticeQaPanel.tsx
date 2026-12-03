import { useState, type FormEvent } from "react";
import type { QuestionResponse } from "@noticelens/shared";
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  MessageSquare,
  Quote,
  RotateCcw,
  Send,
} from "lucide-react";
import type { SampleNoticeItem } from "../../data";
import { Badge, Button, Card, SectionHeader } from "../ui";
import {
  SUGGESTED_NOTICE_QUESTIONS,
  answerSampleNoticeQuestion,
  validateNoticeQuestionInput,
} from "./sampleQa";

export interface NoticeQaEntry {
  readonly id: string;
  readonly question: string;
  readonly response: QuestionResponse;
}

export interface NoticeQaPanelProps {
  notice: SampleNoticeItem;
  initialQuestionInput?: string;
  initialValidationError?: string | null;
  initialEntries?: readonly NoticeQaEntry[];
}

export function NoticeQaPanel({
  notice,
  initialQuestionInput = "",
  initialValidationError = null,
  initialEntries = [],
}: NoticeQaPanelProps) {
  const [questionInput, setQuestionInput] = useState(initialQuestionInput);
  const [validationError, setValidationError] = useState<string | null>(initialValidationError);
  const [entries, setEntries] = useState<NoticeQaEntry[]>([...initialEntries]);

  const trimmedLength = questionInput.trim().length;

  const submitQuestion = (rawQuestion: string) => {
    const validated = validateNoticeQuestionInput(rawQuestion);
    if (!validated.ok) {
      setValidationError(validated.message);
      return;
    }

    const { question, response } = answerSampleNoticeQuestion(notice, validated.question);
    setValidationError(null);
    setEntries((prev) => [
      {
        id: `${notice.noticeId}-${prev.length + 1}-${question.slice(0, 16)}`,
        question,
        response,
      },
      ...prev,
    ]);
    setQuestionInput("");
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitQuestion(questionInput);
  };

  return (
    <Card tone="light" className="min-w-0 space-y-4">
      <SectionHeader
        headingId="detail-qa-heading"
        surface="light"
        title="Ask About This Notice"
        description="Explore grounded Q&A previews built strictly from this sample notice's extracted fields and evidence."
        badge={<Badge tone="lemon">Sample Demo Preview</Badge>}
        action={
          entries.length > 0 ? (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() => {
                setEntries([]);
                setValidationError(null);
              }}
            >
              Clear Q&amp;A
            </Button>
          ) : undefined
        }
      />

      {/* Phase 3 Live Gemini Disclosure */}
      <div
        role="note"
        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-glacier bg-ice px-3.5 py-2.5 text-xs text-navy-ocean"
      >
        <span>
          <strong className="font-semibold text-navy">Sample Demo Preview:</strong> Responses use
          validated sample fixtures only — live Gemini-grounded Q&amp;A will be implemented in
          Phase 3.
        </span>
        <Badge tone="navy" size="sm">
          Phase 3 Live Gemini
        </Badge>
      </div>

      {/* Suggested Question Chips */}
      <div className="space-y-2 border-t border-glacier/50 pt-4">
        <p className="text-xs font-semibold tracking-wide text-navy uppercase">
          Suggested questions
        </p>
        <div role="group" aria-label="Suggested notice questions" className="flex flex-wrap gap-2">
          {SUGGESTED_NOTICE_QUESTIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => submitQuestion(item.question)}
              className={[
                "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy",
                item.expectedUnsupported
                  ? "border-[#D8CA3E] bg-lemon/35 text-navy hover:bg-lemon/60"
                  : "border-glacier bg-pure-white text-navy hover:bg-ice",
              ].join(" ")}
            >
              {item.expectedUnsupported ? (
                <HelpCircle className="h-3.5 w-3.5 shrink-0 text-navy" aria-hidden="true" />
              ) : (
                <MessageSquare className="h-3.5 w-3.5 shrink-0 text-navy-ocean" aria-hidden="true" />
              )}
              <span>{item.question}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Custom Question Composer */}
      <form onSubmit={handleSubmit} noValidate className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={`qa-question-${notice.noticeId}`} className="text-xs font-semibold text-navy">
            Ask a question scoped to this notice
          </label>
          <span
            className={[
              "font-mono text-[11px] tabular-nums",
              trimmedLength > 1000 ? "font-semibold text-red-700" : "text-navy-ocean",
            ].join(" ")}
          >
            {`${trimmedLength.toLocaleString("en-US")} / 1,000`}
          </span>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-stretch">
          <input
            id={`qa-question-${notice.noticeId}`}
            type="text"
            value={questionInput}
            onChange={(event) => {
              setQuestionInput(event.target.value);
              if (validationError) {
                setValidationError(null);
              }
            }}
            placeholder="e.g. What is the registration deadline or who is eligible?"
            aria-invalid={validationError ? "true" : undefined}
            aria-describedby={validationError ? `qa-error-${notice.noticeId}` : undefined}
            className="h-10 min-w-0 flex-1 rounded-lg border border-glacier bg-pure-white px-3.5 text-sm text-navy placeholder:text-navy-ocean/60 focus-visible:outline-2 focus-visible:outline-navy"
          />
          <Button
            type="submit"
            variant="primary"
            size="md"
            leftIcon={<Send className="h-4 w-4" aria-hidden="true" />}
          >
            Ask Notice Q&amp;A
          </Button>
        </div>

        {validationError && (
          <p
            id={`qa-error-${notice.noticeId}`}
            role="alert"
            className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-900"
          >
            {validationError}
          </p>
        )}
      </form>

      {/* Answer Cards */}
      {entries.length > 0 && (
        <div aria-live="polite" className="space-y-3 border-t border-glacier/50 pt-4">
          {entries.map((entry) => {
            const isAnswerable = entry.response.answerable;

            return (
              <article
                key={entry.id}
                aria-label={`Sample Q&A response for ${entry.question}`}
                className={[
                  "space-y-3 rounded-xl border p-4",
                  isAnswerable
                    ? "border-glacier bg-ice"
                    : "border-[#D8CA3E] bg-lemon/20",
                ].join(" ")}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="min-w-0 flex-1 text-xs font-semibold wrap-break-word text-navy sm:text-sm">
                    Q: {entry.question}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone="ice" size="sm">
                      Sample Demo Preview
                    </Badge>
                    <Badge
                      tone={isAnswerable ? "glacier" : "lemon"}
                      size="sm"
                      icon={
                        isAnswerable ? (
                          <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                        )
                      }
                    >
                      {isAnswerable ? "Answerable" : "Not mentioned in this notice"}
                    </Badge>
                  </div>
                </div>

                {!isAnswerable && (
                  <p className="text-xs font-bold tracking-wide text-navy uppercase">
                    Not mentioned in this notice
                  </p>
                )}

                <p className="text-sm leading-relaxed text-navy">{entry.response.answer}</p>

                {/* Supporting Evidence Snippets */}
                <div className="space-y-2 border-t border-glacier/50 pt-3">
                  <p className="text-[11px] font-semibold tracking-wide text-navy-ocean uppercase">
                    Supporting evidence ({entry.response.evidence.length})
                  </p>

                  {entry.response.evidence.length > 0 ? (
                    <ul className="space-y-2">
                      {entry.response.evidence.map((snippet, idx) => (
                        <li
                          key={`${entry.id}-ev-${snippet.field}-${idx}`}
                          className="rounded-lg border border-glacier bg-pure-white p-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <Badge tone="glacier" size="sm">
                              {snippet.field}
                            </Badge>
                            <span className="font-mono text-[11px] font-medium text-navy-ocean">
                              {snippet.page !== null ? `Page ${snippet.page}` : "Page unspecified"}
                            </span>
                          </div>
                          <blockquote className="mt-2 flex items-start gap-2 text-xs leading-relaxed text-navy">
                            <Quote
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-navy-ocean"
                              aria-hidden="true"
                            />
                            <span>&ldquo;{snippet.text}&rdquo;</span>
                          </blockquote>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="rounded-lg border border-dashed border-glacier bg-pure-white/80 px-3 py-2 text-xs text-navy-ocean">
                      No supporting source snippet establishes this claim in the sample notice.
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </Card>
  );
}
