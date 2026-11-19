import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
const { publish, push, refresh } = vi.hoisted(() => ({ publish: vi.fn(), push: vi.fn(), refresh: vi.fn() }));
vi.mock("../brainrot/actions", () => ({ publishMeme: publish }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));
import PublishDraft from "./publish-draft";
beforeEach(() => { vi.clearAllMocks(); });
afterEach(cleanup);
it("publishes the saved caption and opens the public meme", async () => {
 publish.mockResolvedValue({ ok: true, id: "draft" });
 render(<PublishDraft id="draft" captionId="selected" caption="My saved edit"/>);
 fireEvent.click(screen.getByRole("button", { name: "Publish meme" }));
 await waitFor(() => expect(push).toHaveBeenCalledWith("/meme/draft?published=1"));
 expect(publish).toHaveBeenCalledWith("draft", "selected", "My saved edit");
 expect(refresh).toHaveBeenCalledOnce();
});
it("prevents publishing until a caption has been selected", () => {
 render(<PublishDraft id="draft" captionId={null} caption=""/>);
 expect(screen.getByRole("button", { name: "Publish meme" })).toBeDisabled();
 expect(screen.getByText("Choose a caption in the editor first.")).toBeInTheDocument();
 expect(publish).not.toHaveBeenCalled();
});
it("blocks duplicate clicks and keeps a failed draft available to retry", async () => {
 let finish!: (value: { ok: false; error: string }) => void;
 publish.mockReturnValue(new Promise(resolve => { finish = resolve; }));
 render(<PublishDraft id="draft" captionId="selected" caption="Saved caption"/>);
 const button = screen.getByRole("button", { name: "Publish meme" });
 fireEvent.click(button); fireEvent.click(button);
 expect(publish).toHaveBeenCalledOnce();
 expect(button).toBeDisabled();
 finish({ ok: false, error: "Please try again." });
 expect(await screen.findByRole("alert")).toHaveTextContent("Please try again.");
 expect(button).toBeEnabled(); expect(push).not.toHaveBeenCalled();
});
