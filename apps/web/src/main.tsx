import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import {
  ApiConfigSchema,
  NoticeRecordSchema,
  SHARED_WORKSPACE_READY,
  classifyDeadlineBucket,
  isSafeHttpUrl,
  type NoticeExtracted,
  type QuestionResponse,
} from "@noticelens/shared";
import "./index.css";

const sharedContractCheck =
  Boolean(ApiConfigSchema) &&
  Boolean(NoticeRecordSchema) &&
  typeof classifyDeadlineBucket === "function" &&
  typeof isSafeHttpUrl === "function";

type SharedTypesCheck = {
  extracted?: NoticeExtracted;
  qa?: QuestionResponse;
};

const _typeCheckHint: SharedTypesCheck = {};
void _typeCheckHint;

const rootEl = document.getElementById("root");
if (rootEl && SHARED_WORKSPACE_READY && sharedContractCheck) {
  createRoot(rootEl).render(
    <StrictMode>
      <div className="min-h-screen bg-slate-50 text-slate-900 p-6 font-sans">
        NoticeLens AI workspace ready.
      </div>
    </StrictMode>,
  );
}
