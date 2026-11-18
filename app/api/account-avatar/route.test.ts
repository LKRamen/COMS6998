// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ getUser: vi.fn(), maybeSingle: vi.fn(), sign: vi.fn(), eq: vi.fn() }));
vi.mock("../../../lib/supabase/server", () => ({ createClient: async () => ({ auth: { getUser: mocks.getUser }, from: () => ({ select: () => ({ eq: mocks.eq }) }), storage: { from: () => ({ createSignedUrl: mocks.sign }) } }) }));
import { GET } from "./route";
describe("private account avatar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getUser.mockResolvedValue({ data: { user: { id: "owner" } }, error: null });
    mocks.eq.mockReturnValue({ maybeSingle: mocks.maybeSingle });
    mocks.maybeSingle.mockResolvedValue({ data: { avatar_path: "owner/photo.jpg" } });
    mocks.sign.mockResolvedValue({ data: { signedUrl: "https://example.com/private-photo" }, error: null });
  });
  it("requires sign-in before querying private profile data", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });
    expect((await GET()).status).toBe(401);
    expect(mocks.eq).not.toHaveBeenCalled();
  });
  it("uses the owner's uploaded photo and forbids shared caching", async () => {
    const response = await GET();
    expect(mocks.eq).toHaveBeenCalledWith("id", "owner");
    expect(mocks.sign).toHaveBeenCalledWith("owner/photo.jpg", 300);
    expect(response.headers.get("location")).toBe("https://example.com/private-photo");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });
  it("assigns a repeatable character when there is no uploaded photo", async () => {
    mocks.maybeSingle.mockResolvedValue({ data: null });
    expect(await (await GET()).text()).toBe(await (await GET()).text());
    expect((await GET()).headers.get("content-type")).toBe("image/svg+xml");
    expect(mocks.sign).not.toHaveBeenCalled();
  });
  it("never signs a different user's path", async () => {
    mocks.maybeSingle.mockResolvedValue({ data: { avatar_path: "someone-else/photo.jpg" } });
    expect((await GET()).status).toBe(200);
    expect(mocks.sign).not.toHaveBeenCalled();
  });
  it("falls back to a character if the stored photo is unavailable", async () => {
    mocks.sign.mockResolvedValue({ data: null, error: { message: "missing" } });
    expect(await (await GET()).text()).toContain("<svg");
  });
});
