// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { generateOpenAICaptions } from "./openai";
const input = { image: Buffer.from("photo"), systemPrompt: "rules", userPrompt: "context" };
beforeEach(() => { vi.stubEnv("OPENAI_API_KEY", "test-secret"); vi.stubEnv("OPENAI_MODEL", ""); });
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
function response(content: unknown[], status = "completed") { return Response.json({ status, output: [{ type: "message", content }] }); }
it("sends image and strict caption schema without storing the response", async () => {
 const fetcher = vi.fn().mockResolvedValue(response([{ type: "output_text", text: JSON.stringify({ captions: ["One", "Two", "Three"] }) }])); vi.stubGlobal("fetch", fetcher);
 expect(await generateOpenAICaptions(input)).toEqual(["One", "Two", "Three"]);
 const [url, options] = fetcher.mock.calls[0]; const body = JSON.parse(options.body);
 expect(url).toBe("https://api.openai.com/v1/responses");
 expect(body).toMatchObject({ model: "gpt-6-luna", store: false, reasoning: { effort: "none" }, text: { format: { type: "json_schema", strict: true } } });
 expect(body.input[0].content[1].image_url).toBe("data:image/jpeg;base64," + input.image.toString("base64"));
 expect(options.headers.Authorization).toBe("Bearer test-secret");
});
it.each([401, 429, 503])("sanitizes HTTP %s errors", async status => {
 vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("secret provider details", { status })));
 await expect(generateOpenAICaptions(input)).rejects.toThrow("draft is saved");
});
it.each([
 [{ type: "refusal", refusal: "private refusal" }],
 [{ type: "output_text", text: "invalid JSON" }],
 [{ type: "output_text", text: JSON.stringify({ captions: ["Same", "Same", "Same"] }) }],
])("rejects refusals, malformed and duplicate captions", async content => {
 vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response([content])));
 await expect(generateOpenAICaptions(input)).rejects.toThrow();
});
it("rejects incomplete responses even if partial text parses", async () => {
 vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response([{ type: "output_text", text: JSON.stringify({ captions: ["One", "Two", "Three"] }) }], "incomplete")));
 await expect(generateOpenAICaptions(input)).rejects.toThrow();
});
it("bounds the full request including reading its body", async () => {
 const signal = new AbortController().signal; const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(signal);
 vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("private network error")));
 await expect(generateOpenAICaptions(input)).rejects.toThrow("draft is saved");
 expect(timeout).toHaveBeenCalledWith(40000);
});
