// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ old: vi.fn(), upload: vi.fn(), remove: vi.fn(), rpc: vi.fn(), normalize: vi.fn() }));
vi.mock("../../lib/auth", () => ({ requireUser: async () => ({ user: { id: "owner" }, supabase: { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: mocks.old }) }) }), storage: { from: () => ({ upload: mocks.upload, remove: mocks.remove }) }, rpc: mocks.rpc } }) }));
vi.mock("../../lib/caption-photo", () => ({ normalizePhoto: mocks.normalize }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: (url: string) => { throw new Error(url); } }));
import { saveCreatorProfile } from "./creator-actions";
function form(preset = "keep") {
  const data = new FormData();
  for (const [key, value] of Object.entries({ username: "tester", display_name: "Test", bio: "", show_avatar: "on", avatar_preset: preset })) data.set(key, value);
  return data;
}
describe("avatar selection saving", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.old.mockResolvedValue({ data: { avatar_path: "owner/existing.jpg" }, error: null });
    mocks.upload.mockResolvedValue({ error: null });
    mocks.rpc.mockResolvedValue({ error: null });
    mocks.normalize.mockResolvedValue(Buffer.from("normalized-photo"));
  });
  it("retains the existing photo when no replacement is chosen", async () => {
    await expect(saveCreatorProfile(form())).rejects.toThrow("/profile?saved=1");
    expect(mocks.upload).not.toHaveBeenCalled();
    expect(mocks.rpc.mock.calls[0][1].p_avatar_path).toBe("owner/existing.jpg");
  });
  it("renders a selected animal as a real JPEG and saves the owned path", async () => {
    await expect(saveCreatorProfile(form("bear"))).rejects.toThrow("/profile?saved=1");
    const [path, bytes] = mocks.upload.mock.calls[0];
    expect(path).toMatch(/^owner\/.+\.jpg$/);
    expect([...bytes.subarray(0, 2)]).toEqual([255, 216]);
    expect(mocks.rpc.mock.calls[0][1].p_avatar_path).toBe(path);
  });
  it("lets a new photo take precedence over a animal", async () => {
    const data = form("bear");
    data.set("photo", new File(["photo"], "photo.png", { type: "image/png" }));
    await expect(saveCreatorProfile(data)).rejects.toThrow("/profile?saved=1");
    expect(mocks.normalize).toHaveBeenCalledOnce();
    expect(mocks.upload.mock.calls[0][1].toString()).toBe("normalized-photo");
  });
  it("respects public visibility consent before uploading a replacement", async () => {
    const data = form("bear"); data.delete("show_avatar");
    await expect(saveCreatorProfile(data)).rejects.toThrow("/profile?error=visibility");
    expect(mocks.upload).not.toHaveBeenCalled();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("cleans up a newly uploaded avatar if profile saving fails", async () => {
    mocks.rpc.mockResolvedValue({ error: { code: "23505" } });
    await expect(saveCreatorProfile(form("bear"))).rejects.toThrow("/profile?error=username");
    expect(mocks.remove).toHaveBeenCalledWith([mocks.upload.mock.calls[0][0]]);
  });
  it("rejects unknown presets without uploading", async () => {
    await expect(saveCreatorProfile(form("<script>"))).rejects.toThrow("/profile?error=fields");
    expect(mocks.upload).not.toHaveBeenCalled();
  });
});
