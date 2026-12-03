// Backend entry placeholder — endpoints and Gemini integration will be implemented in later phases.
import {
  NoticeExtractedSchema,
  QuestionRequestSchema,
  SHARED_WORKSPACE_READY,
  classifyDeadlineBucket,
  type ApiErrorResponse,
  type NoticeRecord,
} from "@noticelens/shared";

export const API_WORKSPACE_READY = SHARED_WORKSPACE_READY;
export const SHARED_CONTRACT_BINDINGS = {
  NoticeExtractedSchema,
  QuestionRequestSchema,
  classifyDeadlineBucket,
} as const;
export type { ApiErrorResponse, NoticeRecord };
