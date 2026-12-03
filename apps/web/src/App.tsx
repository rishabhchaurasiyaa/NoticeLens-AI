import { useCallback, useEffect, useState } from "react";
import {
  checkBackendConnectivity,
  type BackendConnectivityResult,
} from "./api/client";

type ConnectivityViewState =
  | { status: "loading" }
  | { status: "connected"; data: Extract<BackendConnectivityResult, { ok: true }> }
  | { status: "error"; error: Extract<BackendConnectivityResult, { ok: false }> };

function formatMegabytes(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return Number.isInteger(mb) ? `${mb} MB` : `${mb.toFixed(1)} MB`;
}

export function App() {
  const [view, setView] = useState<ConnectivityViewState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => {
    setView({ status: "loading" });
    setAttempt((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const result = await checkBackendConnectivity({ signal: controller.signal });
        if (controller.signal.aborted) {
          return;
        }
        if (result.ok) {
          setView({ status: "connected", data: result });
        } else {
          setView({ status: "error", error: result });
        }
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }
        setView({
          status: "error",
          error: {
            ok: false,
            errorMessage:
              error instanceof Error ? error.message : "Failed to verify backend connectivity.",
          },
        });
      }
    }

    void load();

    return () => {
      controller.abort();
    };
  }, [attempt]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 antialiased">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wide text-indigo-600 uppercase">
              NoticeLens AI
            </p>
            <h1 className="text-lg font-semibold text-slate-900 sm:text-xl">
              Local Connectivity Diagnostics
            </h1>
          </div>
          <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
            Phase 0.5 Foundation
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
        <section
          aria-labelledby="connection-heading"
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="min-w-0">
              <h2 id="connection-heading" className="text-base font-semibold text-slate-900">
                Frontend ↔ Backend Connection
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Verifying Vite proxy communication with the local Express API server.
              </p>
            </div>
            <button
              type="button"
              onClick={retry}
              disabled={view.status === "loading"}
              className="inline-flex items-center rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {view.status === "loading" ? "Checking..." : "Retry Check"}
            </button>
          </div>

          {view.status === "loading" && (
            <div
              role="status"
              aria-live="polite"
              className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700"
            >
              Checking local backend connectivity via <code className="font-mono">/health</code>{" "}
              and <code className="font-mono">/api/v1/config</code>...
            </div>
          )}

          {view.status === "error" && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900"
            >
              <div className="flex flex-wrap items-center gap-2 font-semibold">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-red-600" aria-hidden="true" />
                <span>Backend Unavailable</span>
                {view.error.statusCode !== undefined && (
                  <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800">
                    HTTP {view.error.statusCode}
                  </span>
                )}
              </div>
              <p className="mt-2 text-red-800">{view.error.errorMessage}</p>
              <p className="mt-2 text-xs text-red-700">
                Start both services with <code className="font-mono">npm.cmd run dev</code> or the
                API alone with <code className="font-mono">npm.cmd run dev:api</code>.
              </p>
              {view.error.requestId && (
                <p className="mt-2 font-mono text-xs text-red-700">
                  Request ID: {view.error.requestId}
                </p>
              )}
            </div>
          )}

          {view.status === "connected" && (
            <div className="mt-5 space-y-5">
              <div
                role="status"
                aria-live="polite"
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
              >
                <div className="flex items-center gap-2 font-semibold">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-600"
                    aria-hidden="true"
                  />
                  <span>Connected — Backend Status: {view.data.health.status}</span>
                </div>
                <span className="font-mono text-xs text-emerald-800">
                  {view.data.health.timestamp}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    Runtime Modes
                  </h3>
                  <dl className="mt-3 space-y-2 text-sm">
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-slate-600">Auth mode</dt>
                      <dd className="font-mono font-medium text-slate-900">
                        {view.data.config.authMode}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-slate-600">Storage mode</dt>
                      <dd className="font-mono font-medium text-slate-900">
                        {view.data.config.storageMode}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-slate-600">Demo samples</dt>
                      <dd className="font-mono font-medium text-slate-900">
                        {view.data.config.demoAvailable ? "enabled" : "disabled"}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    Upload Policy
                  </h3>
                  <dl className="mt-3 space-y-2 text-sm">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <dt className="text-slate-600">Max upload size</dt>
                      <dd className="font-mono font-medium whitespace-nowrap text-slate-900">
                        {formatMegabytes(view.data.config.maxUploadBytes)}{" "}
                        <span className="text-xs font-normal text-slate-500">
                          ({view.data.config.maxUploadBytes.toLocaleString()} B)
                        </span>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-600">Allowed MIME types</dt>
                      <dd className="mt-2 flex flex-wrap gap-1.5">
                        {view.data.config.allowedMimeTypes.map((mime) => (
                          <span
                            key={mime}
                            className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-xs text-slate-700"
                          >
                            {mime}
                          </span>
                        ))}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 font-mono text-xs text-slate-500">
                <span>Health req: {view.data.healthRequestId}</span>
                <span>Config req: {view.data.configRequestId}</span>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
