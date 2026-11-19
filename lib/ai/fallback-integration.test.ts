// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { generateWithFallback } from "./fallback";
const input = { image: Buffer.from("photo"), systemPrompt: "rules", userPrompt: "context" };
const backupResponse = () => Response.json({ status: "completed", output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify({ captions: ["One", "Two", "Three"] }) }] }] });
beforeEach(() => {
 vi.stubEnv("GEMINI_API_KEY", "gemini-secret"); vi.stubEnv("GEMINI_MODEL", "gemini-3.5-flash");
 vi.stubEnv("OPENAI_API_KEY", "openai-secret"); vi.stubEnv("OPENAI_MODEL", "");
 vi.spyOn(console, "info").mockImplementation(() => {});
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
it("recovers from two actual Gemini 503 responses using one OpenAI call", async () => {
 vi.useFakeTimers(); vi.spyOn(Math, "random").mockReturnValue(0);
 const fetcher = vi.fn().mockResolvedValueOnce(new Response("private overload", { status: 503 })).mockResolvedValueOnce(new Response("private overload", { status: 503 })).mockResolvedValueOnce(backupResponse());
 vi.stubGlobal("fetch", fetcher);
 const result = generateWithFallback(input);
 await vi.advanceTimersByTimeAsync(3000);
 expect(await result).toMatchObject({ provider: "openai", captions: ["One", "Two", "Three"] });
 expect(fetcher).toHaveBeenCalledTimes(3);
 expect(fetcher.mock.calls[2][0]).toBe("https://api.openai.com/v1/responses");
 const logs = JSON.stringify(vi.mocked(console.info).mock.calls);
 expect(logs).toContain("quip.openai"); expect(logs).not.toMatch(/private overload|gemini-secret|openai-secret|context/);
});
it("hands off at 45 seconds even when both Gemini requests stall", async () => {
 vi.useFakeTimers(); vi.spyOn(Math, "random").mockReturnValue(0);
 vi.spyOn(AbortSignal, "timeout").mockImplementation(ms => {
  const controller = new AbortController(); setTimeout(() => controller.abort(new DOMException("Timeout", "TimeoutError")), ms); return controller.signal;
 });
 const fetcher = vi.fn().mockImplementation((url: string, init: RequestInit) => {
  if (url.includes("api.openai.com")) return Promise.resolve(backupResponse());
  return new Promise((_, reject) => init.signal!.addEventListener("abort", () => reject(init.signal!.reason), { once: true }));
 });
 vi.stubGlobal("fetch", fetcher);
 const result = generateWithFallback(input);
 await vi.advanceTimersByTimeAsync(44999); expect(fetcher).toHaveBeenCalledTimes(2);
 await vi.advanceTimersByTimeAsync(1);
 expect(await result).toMatchObject({ provider: "openai" }); expect(fetcher).toHaveBeenCalledTimes(3);
});
it("falls back on Gemini quota exhaustion without retrying the exhausted provider", async () => {
 const fetcher = vi.fn().mockResolvedValueOnce(new Response("quota", { status: 429 })).mockResolvedValueOnce(backupResponse());
 vi.stubGlobal("fetch", fetcher);
 expect(await generateWithFallback(input)).toMatchObject({ provider: "openai" }); expect(fetcher).toHaveBeenCalledTimes(2);
});
it("never sends a Gemini-blocked image to OpenAI", async () => {
 const fetcher = vi.fn().mockResolvedValue(Response.json({ promptFeedback: { blockReason: "SAFETY" } }));
 vi.stubGlobal("fetch", fetcher);
 await expect(generateWithFallback(input)).rejects.toThrow("could not generate"); expect(fetcher).toHaveBeenCalledOnce();
});
