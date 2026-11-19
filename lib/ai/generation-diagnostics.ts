import "server-only";

type Diagnostic = {
 provider?: "gemini" | "openai";
 event: "attempt_started" | "http_response" | "request_failed" | "response_failed" | "completed";
 model: string;
 jobId?: string;
 attempt: number;
 elapsedMs: number;
 attemptMs?: number;
 httpStatus?: number;
 phase?: "request" | "backoff" | "response";
 failure?: "timeout" | "aborted" | "network" | "invalid_response";
 networkCode?: string;
};
const networkCodes = new Set(["ECONNRESET", "ECONNREFUSED", "ENOTFOUND", "EAI_AGAIN", "ETIMEDOUT", "UND_ERR_CONNECT_TIMEOUT", "UND_ERR_HEADERS_TIMEOUT", "UND_ERR_BODY_TIMEOUT", "UND_ERR_SOCKET"]);
export function requestFailure(error: unknown, signal: AbortSignal): Pick<Diagnostic, "failure" | "networkCode"> {
 const e = error as { name?: string; code?: string; cause?: { code?: string } } | null;
 const code = e?.cause?.code ?? e?.code;
 const timeout = signal.reason?.name === "TimeoutError" || e?.name === "TimeoutError";
 return { failure: timeout ? "timeout" : signal.aborted ? "aborted" : "network", ...(code && networkCodes.has(code) ? { networkCode: code } : {}) };
}
/** Allowlisted operational metadata only: never serialize errors, headers, bodies or prompts. */
export function logGenerationDiagnostic(entry: Diagnostic) {
 try {
  const record = { scope: entry.provider === "openai" ? "quip.openai" : "quip.gemini", event: entry.event,
   model: /^[a-zA-Z0-9._-]{1,100}$/.test(entry.model) ? entry.model : "unknown",
   ...(entry.jobId && /^[0-9a-f-]{36}$/i.test(entry.jobId) ? { jobId: entry.jobId } : {}),
   attempt: entry.attempt, elapsedMs: entry.elapsedMs,
   ...(entry.attemptMs !== undefined ? { attemptMs: entry.attemptMs } : {}),
   ...(entry.httpStatus !== undefined ? { httpStatus: entry.httpStatus } : {}),
   ...(entry.phase ? { phase: entry.phase } : {}), ...(entry.failure ? { failure: entry.failure } : {}),
   ...(entry.networkCode && networkCodes.has(entry.networkCode) ? { networkCode: entry.networkCode } : {}),
  };
  console.info(JSON.stringify(record));
 } catch { /* Observability must never break generation. */ }
}
