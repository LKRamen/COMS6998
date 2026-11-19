// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { generateCaptions, generationSettings, retryDelay } from "./gemini";
describe("Gemini captions", () => {
 afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
 it("requires server configuration", async () => {
  vi.stubEnv("GEMINI_API_KEY", ""); vi.stubEnv("GEMINI_MODEL", "");
  await expect(generateCaptions({ image: Buffer.from("image"), systemPrompt: "s", userPrompt: "u" })).rejects.toThrow("not configured");
 });
 it("uses low reasoning for Gemini 3 without unsupported settings on older models", () => {
  expect(generationSettings("gemini-3.8-flash")).toMatchObject({ thinkingConfig: { thinkingLevel: "low" }, maxOutputTokens: 4096 });
  expect(generationSettings("gemini-2.5-flash")).not.toHaveProperty("thinkingConfig");
 });
 it("omits unsupported temperature on modern Flash models", () => {
  expect(generationSettings("gemini-3.8-flash")).not.toHaveProperty("temperature");
  expect(generationSettings("gemini-3.5-flash")).not.toHaveProperty("temperature");
 });
 it("spaces retries exponentially with jitter and honors Retry-After", () => {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  expect(retryDelay(0, null)).toBe(3750);
  expect(retryDelay(1, null)).toBe(7500);
  expect(retryDelay(0, "12")).toBe(12000);
  expect(retryDelay(0, "invalid")).toBe(3750);
  vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-11-19T05:00:00Z"));
  expect(retryDelay(0, "Thu, 19 Nov 2026 05:00:10 GMT")).toBe(10000);
 });
 it("sanitizes malformed provider response bodies", async () => {
  vi.stubEnv("GEMINI_API_KEY", "test"); vi.stubEnv("GEMINI_MODEL", "gemini-3.8-flash");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("private provider body", { status: 200 })));
  await expect(generateCaptions({ image: Buffer.from("i"), systemPrompt: "s", userPrompt: "u" })).rejects.toThrow("valid response");
 });
 it("requests image understanding and validates the returned text", async () => {
  vi.stubEnv("GEMINI_API_KEY", "test-key"); vi.stubEnv("GEMINI_MODEL", "test-model");
  const fetcher = vi.fn().mockResolvedValue(Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify({ captions: ["One", "Two", "Three"] }) }] } }] }));
  vi.stubGlobal("fetch", fetcher);
  expect(await generateCaptions({ image: Buffer.from("image"), systemPrompt: "s", userPrompt: "u" })).toEqual(["One", "Two", "Three"]);
  const body = JSON.parse(fetcher.mock.calls[0][1].body);
  expect(body.contents[0].parts[1].inlineData).toEqual({ mimeType: "image/jpeg", data: Buffer.from("image").toString("base64") });
  expect(fetcher.mock.calls[0][0]).not.toContain("test-key");
 });
 it("handles quota and safety blocks without passing raw provider messages", async () => {
  vi.stubEnv("GEMINI_API_KEY", "test"); vi.stubEnv("GEMINI_MODEL", "test-model");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("private provider message", { status: 429 })));
  await expect(generateCaptions({ image: Buffer.from("i"), systemPrompt: "s", userPrompt: "u" })).rejects.toThrow("temporarily at its limit");
  expect(fetch).toHaveBeenCalledOnce();
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ promptFeedback: { blockReason: "SAFETY" } })));
  await expect(generateCaptions({ image: Buffer.from("i"), systemPrompt: "s", userPrompt: "u" })).rejects.toThrow("could not generate");
 });
 it("retries transient provider overload with the same image, prompt and shared deadline", async () => {
  vi.useFakeTimers(); vi.spyOn(Math, "random").mockReturnValue(0); vi.stubEnv("GEMINI_API_KEY", "test"); vi.stubEnv("GEMINI_MODEL", "test-model");
  const signal = new AbortController().signal; const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(signal);
  const fetcher = vi.fn().mockResolvedValueOnce(new Response("private overload body", { status: 503 })).mockResolvedValueOnce(Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify({ captions: ["One", "Two", "Three"] }) }] } }] }));
  vi.stubGlobal("fetch", fetcher);
  const result = generateCaptions({ image: Buffer.from("image"), systemPrompt: "s", userPrompt: "u" });
  const completed = expect(result).resolves.toEqual(["One", "Two", "Three"]);
  await vi.advanceTimersByTimeAsync(2999); expect(fetcher).toHaveBeenCalledOnce();
  await vi.advanceTimersByTimeAsync(1); await completed;
  expect(fetcher).toHaveBeenCalledTimes(2); expect(timeout).toHaveBeenCalledExactlyOnceWith(90000);
  expect(fetcher.mock.calls[1][1].signal).not.toBe(fetcher.mock.calls[0][1].signal);
  expect(fetcher.mock.calls[1][1].body).toBe(fetcher.mock.calls[0][1].body);
 });
 it("waits for the provider Retry-After header before retrying", async () => {
  vi.useFakeTimers(); vi.spyOn(Math, "random").mockReturnValue(0);
  vi.stubEnv("GEMINI_API_KEY", "test"); vi.stubEnv("GEMINI_MODEL", "test-model");
  const fetcher = vi.fn().mockResolvedValueOnce(new Response("busy", { status: 503, headers: { "Retry-After": "12" } })).mockResolvedValueOnce(Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify({ captions: ["One", "Two", "Three"] }) }] } }] }));
  vi.stubGlobal("fetch", fetcher);
  const result = generateCaptions({ image: Buffer.from("i"), systemPrompt: "s", userPrompt: "u" });
  await vi.advanceTimersByTimeAsync(11999); expect(fetcher).toHaveBeenCalledOnce();
  await vi.advanceTimersByTimeAsync(1);
  expect(await result).toEqual(["One", "Two", "Three"]);
  expect(fetcher).toHaveBeenCalledTimes(2);
 });
 it("bounds overload retries and never exposes the raw provider body", async () => {
  vi.useFakeTimers(); vi.spyOn(Math, "random").mockReturnValue(0); vi.stubEnv("GEMINI_API_KEY", "test"); vi.stubEnv("GEMINI_MODEL", "test-model");
  const fetcher = vi.fn().mockImplementation(async () => new Response("private provider failure with secrets", { status: 503 })); vi.stubGlobal("fetch", fetcher);
  const result = generateCaptions({ image: Buffer.from("i"), systemPrompt: "s", userPrompt: "u" });
  const failed = expect(result).rejects.toThrow("temporarily unavailable");
  await vi.advanceTimersByTimeAsync(9000); await failed;
  expect(fetcher).toHaveBeenCalledTimes(3);
 });
 it("counts backoff against the original deadline instead of starting a new timeout", async () => {
  vi.useFakeTimers(); vi.spyOn(Math, "random").mockReturnValue(0); vi.stubEnv("GEMINI_API_KEY", "test"); vi.stubEnv("GEMINI_MODEL", "test-model");
  const controller = new AbortController();
  vi.spyOn(AbortSignal, "timeout").mockImplementation(milliseconds => { setTimeout(() => controller.abort(), milliseconds); return controller.signal; });
  const fetcher = vi.fn().mockImplementation(async () => new Response("overloaded", { status: 503, headers: { "retry-after": "120" } }));
  vi.stubGlobal("fetch", fetcher);
  const result = generateCaptions({ image: Buffer.from("i"), systemPrompt: "s", userPrompt: "u" }).then(value => ({ value, error: null }), error => ({ value: null, error }));
  await vi.advanceTimersByTimeAsync(90000);
  expect((await result).error).toHaveProperty("message", expect.stringContaining("timed out"));
  expect(fetcher).toHaveBeenCalledOnce();
 });
 it("retries a stalled request with a fresh attempt timeout", async () => {
  vi.useFakeTimers(); vi.spyOn(Math, "random").mockReturnValue(0);
  vi.stubEnv("GEMINI_API_KEY", "test"); vi.stubEnv("GEMINI_MODEL", "test-model");
  const fetcher = vi.fn().mockImplementationOnce((_url, { signal }) => new Promise((_resolve, reject) => signal.addEventListener("abort", () => reject(signal.reason)))).mockResolvedValueOnce(Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify({ captions: ["One", "Two", "Three"] }) }] } }] }));
  vi.stubGlobal("fetch", fetcher);
  const result = generateCaptions({ image: Buffer.from("i"), systemPrompt: "s", userPrompt: "u" });
  await vi.advanceTimersByTimeAsync(27999); expect(fetcher).toHaveBeenCalledOnce();
  await vi.advanceTimersByTimeAsync(1); expect(await result).toEqual(["One", "Two", "Three"]);
  expect(fetcher).toHaveBeenCalledTimes(2);
 });
 it("correlates failed attempts without exposing request secrets", async () => {
  vi.useFakeTimers(); vi.spyOn(Math, "random").mockReturnValue(0);
  vi.stubEnv("GEMINI_API_KEY", "PRIVATE_KEY"); vi.stubEnv("GEMINI_MODEL", "test-model");
  const log = vi.spyOn(console, "info").mockImplementation(() => {});
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(Object.assign(new Error("PRIVATE_PROVIDER_ERROR"), { cause: { code: "ECONNRESET" } })));
  const failure = expect(generateCaptions({ jobId: "46cbac00-7a45-4a8d-b671-805add3fa50f", image: Buffer.from("PRIVATE_IMAGE"), systemPrompt: "PRIVATE_SYSTEM", userPrompt: "PRIVATE_USER" })).rejects.toThrow("could not connect");
  await vi.advanceTimersByTimeAsync(9000); await failure;
  const records = log.mock.calls.map(([line]) => JSON.parse(line));
  expect(records.at(-1)).toMatchObject({ event: "request_failed", attempt: 3, jobId: "46cbac00-7a45-4a8d-b671-805add3fa50f", failure: "network", networkCode: "ECONNRESET" });
  expect(JSON.stringify(records)).not.toContain("PRIVATE");
 });

});
