// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { logGenerationDiagnostic, requestFailure } from "./generation-diagnostics";
afterEach(() => vi.restoreAllMocks());
it("distinguishes timeout, cancellation, and network failure without logging messages", () => {
 const timeout = new AbortController(); timeout.abort(new DOMException("secret", "TimeoutError"));
 expect(requestFailure(new Error("secret"), timeout.signal)).toEqual({ failure: "timeout" });
 expect(requestFailure({ cause: { code: "ECONNRESET", message: "secret" } }, new AbortController().signal)).toEqual({ failure: "network", networkCode: "ECONNRESET" });
 expect(requestFailure({ code: "secret" }, new AbortController().signal)).toEqual({ failure: "network" });
});
it("only emits allowlisted fields even when extra data is supplied", () => {
 const log = vi.spyOn(console, "info").mockImplementation(() => {});
 const entry = { event: "http_response" as const, model: "gemini-3.5-flash", jobId: "46cbac00-7a45-4a8d-b671-805add3fa50f", attempt: 2, elapsedMs: 4000, httpStatus: 503, prompt: "SECRET_PROMPT", image: "SECRET_IMAGE", apiKey: "SECRET_KEY", error: new Error("SECRET_ERROR") };
 logGenerationDiagnostic(entry);
 const text = log.mock.calls[0][0]; expect(text).not.toContain("SECRET");
 expect(JSON.parse(text)).toMatchObject({ jobId: entry.jobId, attempt: 2, httpStatus: 503, scope: "quip.gemini" });
});
it("never interrupts generation if logging fails", () => {
 vi.spyOn(console, "info").mockImplementation(() => { throw new Error("logger unavailable"); });
 expect(() => logGenerationDiagnostic({ event: "completed", model: "test", attempt: 1, elapsedMs: 10 })).not.toThrow();
});
