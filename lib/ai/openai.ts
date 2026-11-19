import "server-only";
import { validateCaptions } from "../caption-input";
import { GenerationError } from "../generation-error";
import { logGenerationDiagnostic, requestFailure } from "./generation-diagnostics";

export type CaptionRequest = { image: Buffer; systemPrompt: string; userPrompt: string; jobId?: string };
export function openaiConfig() {
 const key = process.env.OPENAI_API_KEY?.trim();
 if (!key) return null;
 const model = process.env.OPENAI_MODEL?.trim() || "gpt-6-luna";
 if (!/^[a-zA-Z0-9._-]{1,100}$/.test(model)) throw new GenerationError("The backup AI configuration needs attention. Your draft is saved.");
 return { key, model };
}

/** Server-only backup. No SDK retries, response storage, raw error logs, or browser-visible key. */
export async function generateOpenAICaptions(input: CaptionRequest): Promise<string[]> {
 const config = openaiConfig();
 if (!config) throw new GenerationError("The backup AI is not configured. Your draft is saved.");
 const { key, model } = config;
 const started = Date.now(), signal = AbortSignal.timeout(40_000);
 const log = (entry: Omit<Parameters<typeof logGenerationDiagnostic>[0], "provider" | "model" | "jobId" | "attempt" | "elapsedMs">) => logGenerationDiagnostic({ ...entry, provider: "openai", model, jobId: input.jobId, attempt: 1, elapsedMs: Date.now() - started });
 try {
  log({ event: "attempt_started" });
  const response = await fetch("https://api.openai.com/v1/responses", {
   method: "POST", cache: "no-store", signal,
   headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
   body: JSON.stringify({
    model, store: false, max_output_tokens: 2048, reasoning: { effort: "none" },
    instructions: input.systemPrompt,
    input: [{ role: "user", content: [
     { type: "input_text", text: input.userPrompt },
     { type: "input_image", image_url: `data:image/jpeg;base64,${input.image.toString("base64")}`, detail: "auto" },
    ] }],
    text: { format: { type: "json_schema", name: "meme_captions", strict: true, schema: {
     type: "object", additionalProperties: false, required: ["captions"],
     properties: { captions: { type: "array", minItems: 3, maxItems: 3, items: { type: "string" } } },
    } } },
   }),
  });
  log({ event: "http_response", httpStatus: response.status });
  if (!response.ok) {
   await response.body?.cancel();
   throw new GenerationError("The backup AI could not complete this request. Your draft is saved; try again shortly.");
  }
  const data = await response.json();
  if (data.status !== "completed" || !Array.isArray(data.output)) throw new GenerationError("The backup AI did not finish its response. Your draft is saved; try again.");
  const content = data.output.filter((item: { type?: string }) => item?.type === "message").flatMap((item: { content?: unknown[] }) => item.content ?? []);
  if (content.some((item: { type?: string }) => item?.type === "refusal")) throw new GenerationError("The AI could not generate captions for this request. Try another photo or context.");
  const output = content.filter((item: { type?: string }) => item?.type === "output_text").map((item: { text?: string }) => item.text ?? "").join("");
  const captions = validateCaptions(JSON.parse(output));
  log({ event: "completed" });
  return captions;
 } catch (error) {
  if (error instanceof GenerationError) throw error;
  if (signal.aborted || error instanceof TypeError) log({ event: "request_failed", phase: "request", ...requestFailure(error, signal) });
  else log({ event: "response_failed", phase: "response", failure: "invalid_response" });
  throw new GenerationError("The backup AI could not return valid captions. Your draft is saved; try again.");
 }
}
