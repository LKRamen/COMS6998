import "server-only";
import { logGenerationDiagnostic, requestFailure } from "./generation-diagnostics";
import { validateCaptions } from "../caption-input";
import { GenerationError, TransientGenerationError } from "../generation-error";
export function generationSettings(model: string) {
 return { ...(model.startsWith("gemini-3") || model.startsWith("gemini-4") ? {} : { temperature: 0.9 }), maxOutputTokens: 4096, responseMimeType: "application/json", ...(model.startsWith("gemini-3") ? { thinkingConfig: { thinkingLevel: "low" } } : {}) };
}
export function geminiConfig() {
 const key = process.env.GEMINI_API_KEY?.trim(); const model = process.env.GEMINI_MODEL?.trim();
 if (!key || !model || !/^[a-zA-Z0-9._-]+$/.test(model)) throw new GenerationError("Caption generation is not configured yet. Your saved drafts are safe.");
 return { key, model };
}
export async function generateCaptions(input: { image: Buffer; systemPrompt: string; userPrompt: string; jobId?: string }, options?: { timeoutMs: number; maxAttempts: number }): Promise<string[]> {
 const { key, model } = geminiConfig();
 const signal = AbortSignal.timeout(Math.min(options?.timeoutMs ?? 90_000, 90_000));
 const maxAttempts = Math.max(1, Math.min(options?.maxAttempts ?? 3, 3));
 const started = Date.now(); let attemptNumber = 0; let attemptStarted = started; let phase: "request" | "backoff" = "request";
 const log = (entry: Omit<Parameters<typeof logGenerationDiagnostic>[0], "model" | "jobId" | "attempt" | "elapsedMs">) => logGenerationDiagnostic({ ...entry, model, jobId: input.jobId, attempt: attemptNumber, elapsedMs: Date.now() - started });
 const body = JSON.stringify({ systemInstruction: { parts: [{ text: input.systemPrompt }] }, contents: [{ role: "user", parts: [{ text: input.userPrompt }, { inlineData: { mimeType: "image/jpeg", data: input.image.toString("base64") } }] }],
  generationConfig: { ...generationSettings(model), responseSchema: { type: "OBJECT", properties: { captions: { type: "ARRAY", items: { type: "STRING" }, minItems: 3, maxItems: 3 } }, required: ["captions"] } },
 });
 for (let attempt = 0; attempt < maxAttempts; attempt++) {
  attemptNumber = attempt + 1; attemptStarted = Date.now(); phase = "request";
  const controller = new AbortController();
  const abort = () => controller.abort(signal.reason);
  signal.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(() => controller.abort(new DOMException("Attempt timed out", "TimeoutError")), 25_000);
  let retryAfter: string | null = null;
  try {
   signal.throwIfAborted();
   log({ event: "attempt_started" });
   const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, signal: controller.signal, cache: "no-store", body });
   log({ event: "http_response", httpStatus: response.status, attemptMs: Date.now() - attemptStarted });
   if ([500, 502, 503, 504].includes(response.status)) {
    retryAfter = response.headers.get("retry-after");
    await response.body?.cancel();
    if (attempt === maxAttempts - 1) throw new TransientGenerationError("The AI provider is temporarily unavailable. Your draft is saved; try again shortly.");
   } else {
    if (response.status === 429) throw new TransientGenerationError("The AI provider is temporarily at its limit. Please try again later.");
    if (!response.ok) throw new GenerationError("The AI provider could not complete this request. Please try again later.");
    let data;
    try { data = await response.json(); }
    catch (error) {
     if (controller.signal.aborted || error instanceof TypeError) throw error;
     log({ event: "response_failed", phase: "response", failure: "invalid_response" });
     throw new GenerationError("The AI did not return a valid response. Your draft is saved; try again.");
    }
    const candidate = data.candidates?.[0];
    if (data.promptFeedback?.blockReason || !candidate || candidate.finishReason !== "STOP") throw new GenerationError("The AI could not generate captions for this request. Try another photo or context.");
    try { const captions = validateCaptions(JSON.parse(candidate.content.parts.map((part: { text?: string }) => part.text ?? "").join(""))); log({ event: "completed" }); return captions; }
    catch { throw new GenerationError("The AI did not return three valid, distinct captions. Please try again."); }
   }
  } catch (error) {
   if (error instanceof GenerationError) throw error;
   log({ event: "request_failed", phase, attemptMs: Date.now() - attemptStarted, ...requestFailure(error, controller.signal) });
   if (signal.aborted || attempt === maxAttempts - 1) throw new TransientGenerationError("The AI request timed out or could not connect. Your draft is saved; try again.");
  } finally { clearTimeout(timer); signal.removeEventListener("abort", abort); }
  phase = "backoff";
  try { await backoff(retryDelay(attempt, retryAfter), signal); }
  catch (error) {
   log({ event: "request_failed", phase, ...requestFailure(error, signal) });
   throw new TransientGenerationError("The AI request timed out or could not connect. Your draft is saved; try again.");
  }
 }
 throw new TransientGenerationError("The AI provider is temporarily unavailable. Your draft is saved; try again shortly.");
}

/** Exponential spacing with jitter; the shared deadline still bounds the entire request. */
export function retryDelay(retryIndex: number, retryAfter: string | null): number {
 const base = 3000 * 2 ** retryIndex;
 const jittered = base + Math.floor(Math.random() * base * 0.5);
 const seconds = retryAfter && /^\d+(\.\d+)?$/.test(retryAfter.trim()) ? Number(retryAfter) : NaN;
 const requested = Number.isFinite(seconds) ? seconds * 1000 : retryAfter ? Date.parse(retryAfter) - Date.now() : 0;
 return Math.min(90_000, Math.max(jittered, Number.isFinite(requested) ? requested : 0));
}

function backoff(milliseconds: number, signal: AbortSignal): Promise<void> {
 return new Promise((resolve, reject) => {
  if (signal.aborted) { reject(signal.reason); return; }
  const timer = setTimeout(() => { signal.removeEventListener("abort", abort); resolve(); }, milliseconds);
  function abort() { clearTimeout(timer); reject(signal.reason); }
  signal.addEventListener("abort", abort, { once: true });
 });
}
