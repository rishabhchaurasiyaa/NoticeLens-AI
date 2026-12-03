import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { SHARED_WORKSPACE_READY } from "@noticelens/shared";
import "./index.css";

const rootEl = document.getElementById("root");
if (rootEl && SHARED_WORKSPACE_READY) {
  createRoot(rootEl).render(
    <StrictMode>
      <div className="min-h-screen bg-slate-50 text-slate-900 p-6 font-sans">
        NoticeLens AI workspace ready.
      </div>
    </StrictMode>,
  );
}
