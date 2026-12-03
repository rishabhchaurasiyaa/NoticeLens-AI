import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import {
  checkBackendConnectivity,
  type BackendConnectivityResult,
} from "../api/client";
import { Badge, Button, Card, SectionHeader, StatusIndicator } from "../components/ui";

export type ConnectivityViewState =
  | { status: "loading" }
  | { status: "connected"; data: Extract<BackendConnectivityResult, { ok: true }> }
  | { status: "error"; error: Extract<BackendConnectivityResult, { ok: false }> };

function formatMegabytes(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return Number.isInteger(mb) ? `${mb} MB` : `${mb.toFixed(1)} MB`;
}

export interface DiagnosticsPageProps {
  externalState?: ConnectivityViewState;
  onRetryExternal?: () => void;
}

export function DiagnosticsPage({ externalState, onRetryExternal }: DiagnosticsPageProps) {
  const [internalState, setInternalState] = useState<ConnectivityViewState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  const isControlled = externalState !== undefined;
  const view = isControlled ? externalState : internalState;

  const retry = useCallback(() => {
    if (onRetryExternal) {
      onRetryExternal();
      return;
    }
    setInternalState({ status: "loading" });
    setAttempt((prev) => prev + 1);
  }, [onRetryExternal]);

  useEffect(() => {
    if (isControlled) {
      return;
    }
    const controller = new AbortController();

    async function load() {
      try {
        const result = await checkBackendConnectivity({ signal: controller.signal });
        if (controller.signal.aborted) {
          return;
        }
        if (result.ok) {
          setInternalState({ status: "connected", data: result });
        } else {
          setInternalState({ status: "error", error: result });
        }
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }
        setInternalState({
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
    return () => controller.abort();
  }, [attempt, isControlled]);

  return (
    <div className="space-y-6">
      <Card tone="light">
        <div className="border-b border-glacier/60 pb-4">
          <SectionHeader
            headingId="diagnostics-heading"
            surface="light"
            title="Local Connectivity Diagnostics"
            description="Verifying Vite proxy communication with the local Express API server (/health and /api/v1/config)."
            badge={<Badge tone="glacier">Developer View</Badge>}
            action={
              <Button
                variant="primary"
                size="md"
                loading={view.status === "loading"}
                leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
                onClick={retry}
              >
                {view.status === "loading" ? "Checking..." : "Retry Check"}
              </Button>
            }
          />
        </div>

        {view.status === "loading" && (
          <div
            role="status"
            aria-live="polite"
            className="mt-5 rounded-lg border border-glacier bg-ice p-4 text-sm text-navy"
          >
            Checking local backend connectivity via <code className="font-mono">/health</code> and{" "}
            <code className="font-mono">/api/v1/config</code>...
          </div>
        )}

        {view.status === "error" && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-950"
          >
            <div className="flex flex-wrap items-center gap-2 font-semibold">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-red-600" aria-hidden="true" />
              <span>Backend Unavailable</span>
              {view.error.statusCode !== undefined && (
                <Badge tone="danger">HTTP {view.error.statusCode}</Badge>
              )}
            </div>
            <p className="mt-2 text-red-900">{view.error.errorMessage}</p>
            <p className="mt-2 text-xs text-red-800">
              Start both services with <code className="font-mono">npm.cmd run dev</code> or the
              API alone with <code className="font-mono">npm.cmd run dev:api</code>.
            </p>
            {view.error.requestId && (
              <p className="mt-2 font-mono text-xs text-red-800">
                Request ID: {view.error.requestId}
              </p>
            )}
          </div>
        )}

        {view.status === "connected" && (
          <div className="mt-5 space-y-5">
            <StatusIndicator
              tone="success"
              label={`Connected — Backend Status: ${view.data.health.status}`}
              detail={view.data.health.timestamp}
            />

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-glacier bg-ice p-4">
                <h3 className="text-xs font-semibold tracking-wide text-navy-ocean uppercase">
                  Runtime Modes
                </h3>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-navy-ocean">Auth mode</dt>
                    <dd className="font-mono font-medium text-navy">{view.data.config.authMode}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-navy-ocean">Storage mode</dt>
                    <dd className="font-mono font-medium text-navy">
                      {view.data.config.storageMode}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-navy-ocean">Demo samples</dt>
                    <dd className="font-mono font-medium text-navy">
                      {view.data.config.demoAvailable ? "enabled" : "disabled"}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-lg border border-glacier bg-ice p-4">
                <h3 className="text-xs font-semibold tracking-wide text-navy-ocean uppercase">
                  Upload Policy
                </h3>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <dt className="text-navy-ocean">Max upload size</dt>
                    <dd className="font-mono font-medium whitespace-nowrap text-navy">
                      {formatMegabytes(view.data.config.maxUploadBytes)}{" "}
                      <span className="text-xs font-normal text-navy-ocean">
                        ({view.data.config.maxUploadBytes.toLocaleString()} B)
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-navy-ocean">Allowed MIME types</dt>
                    <dd className="mt-2 flex flex-wrap gap-1.5">
                      {view.data.config.allowedMimeTypes.map((mime) => (
                        <span
                          key={mime}
                          className="rounded border border-glacier bg-pure-white px-2 py-0.5 font-mono text-xs text-navy"
                        >
                          {mime}
                        </span>
                      ))}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-glacier/50 pt-3 font-mono text-xs text-navy-ocean">
              <span>Health req: {view.data.healthRequestId}</span>
              <span>Config req: {view.data.configRequestId}</span>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
