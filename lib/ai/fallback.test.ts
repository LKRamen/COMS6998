// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
const { gemini, openai } = vi.hoisted(() => ({ gemini: vi.fn(), openai: vi.fn() }));
vi.mock("./gemini", () => ({ generateCaptions: gemini, geminiConfig: () => ({ model: "gemini-primary" }) }));
vi.mock("./openai", () => ({ generateOpenAICaptions: openai, openaiConfig: () => process.env.OPENAI_API_KEY ? { model: "gpt-6-luna" } : null }));
import { generateWithFallback } from "./fallback";
import { GenerationError, TransientGenerationError } from "../generation-error";
const input = { image: Buffer.from("photo"), systemPrompt: "rules", userPrompt: "context" };
beforeEach(() => { vi.clearAllMocks(); vi.stubEnv("OPENAI_API_KEY", "test"); });
afterEach(() => vi.unstubAllEnvs());
it("keeps Gemini first and never calls OpenAI on success", async () => {
 gemini.mockResolvedValue(["One", "Two", "Three"]);
 expect(await generateWithFallback(input)).toMatchObject({ provider: "gemini", model: "gemini-primary", captions: ["One", "Two", "Three"] });
 expect(openai).not.toHaveBeenCalled();
 expect(gemini).toHaveBeenCalledWith(input, { timeoutMs: 45000, maxAttempts: 2 });
});
it("uses identical input on transient failure and records the actual provider", async () => {
 gemini.mockRejectedValue(new TransientGenerationError("unavailable"));
 openai.mockResolvedValue(["Four", "Five", "Six"]);
 expect(await generateWithFallback(input)).toMatchObject({ provider: "openai", model: "gpt-6-luna", captions: ["Four", "Five", "Six"] });
 expect(openai).toHaveBeenCalledWith(input);
});
it("does not bypass safety refusals or invalid output", async () => {
 gemini.mockRejectedValue(new GenerationError("refused"));
 await expect(generateWithFallback(input)).rejects.toThrow("refused");
 expect(openai).not.toHaveBeenCalled();
});
it("preserves the original retry budget with no OpenAI key", async () => {
 vi.stubEnv("OPENAI_API_KEY", ""); gemini.mockRejectedValue(new TransientGenerationError("unavailable"));
 await expect(generateWithFallback(input)).rejects.toThrow("unavailable");
 expect(gemini).toHaveBeenCalledWith(input, undefined); expect(openai).not.toHaveBeenCalled();
});
it("propagates a safe failure when both providers fail", async () => {
 gemini.mockRejectedValue(new TransientGenerationError("unavailable")); openai.mockRejectedValue(new GenerationError("Your draft is saved; try again."));
 await expect(generateWithFallback(input)).rejects.toThrow("Your draft is saved");
});
