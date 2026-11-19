import "server-only";
import { generateCaptions, geminiConfig } from "./gemini";
import { generateOpenAICaptions, openaiConfig, type CaptionRequest } from "./openai";
import { TransientGenerationError } from "../generation-error";

export async function generateWithFallback(input: CaptionRequest) {
 const backup = openaiConfig();
 const primary = geminiConfig();
 try {
  // Reserve 40 seconds for the backup, plus time to save within the 120-second lease.
  const captions = await generateCaptions(input, backup ? { timeoutMs: 45_000, maxAttempts: 2 } : undefined);
  return { captions, provider: "gemini" as const, model: primary.model };
 } catch (error) {
  if (!backup || !(error instanceof TransientGenerationError)) throw error;
  const captions = await generateOpenAICaptions(input);
  return { captions, provider: "openai" as const, model: backup.model };
 }
}
