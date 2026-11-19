import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
const { remove, push, refresh, cleanPhotos } = vi.hoisted(() => ({ cleanPhotos: vi.fn(), remove: vi.fn(), push: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));
vi.mock("../creations/actions", () => ({ deleteCreation: remove, cleanupPhotos: cleanPhotos }));
import CreationControls from "./creation-controls";
beforeEach(() => {
 cleanup(); vi.clearAllMocks();
 HTMLDialogElement.prototype.showModal = function() { this.setAttribute("open", ""); };
 HTMLDialogElement.prototype.close = function() { this.removeAttribute("open"); };
});
it("opens confirmation without deleting and allows cancellation", () => {
 render(<CreationControls id="owned-post"/>);
 fireEvent.click(screen.getByRole("button", { name: "Delete creation" }));
 expect(screen.getByRole("dialog")).toBeInTheDocument();
 expect(remove).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
 expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
 expect(remove).not.toHaveBeenCalled();
});
it("deletes only after confirmation and returns to creations", async () => {
 remove.mockResolvedValue({ ok: true }); render(<CreationControls id="owned-post"/>);
 fireEvent.click(screen.getByRole("button", { name: "Delete creation" }));
 fireEvent.click(screen.getByRole("dialog").querySelectorAll("button")[1]);
 await waitFor(() => expect(push).toHaveBeenCalledWith("/creations"));
 expect(remove).toHaveBeenCalledExactlyOnceWith("owned-post"); expect(refresh).toHaveBeenCalled();
});
it("keeps errors in the dialog and permits retry", async () => {
 remove.mockResolvedValue({ ok: false, error: "Could not delete." }); render(<CreationControls id="owned-post"/>);
 fireEvent.click(screen.getByRole("button", { name: "Delete creation" }));
 fireEvent.click(screen.getByRole("dialog").querySelectorAll("button")[1]);
 expect(await screen.findByRole("alert")).toHaveTextContent("Could not delete.");
 expect(push).not.toHaveBeenCalled(); expect(screen.getByRole("button", { name: "Cancel" })).toBeEnabled();
});

it("hides retry after cleanup succeeds, but keeps it when files remain", async () => {
 cleanPhotos.mockResolvedValueOnce({ ok: true, cleanupPending: true, message: "Try again." }).mockResolvedValueOnce({ ok: true, cleanupPending: false, message: "Photo cleanup complete." });
 render(<CreationControls/>);
 fireEvent.click(screen.getByRole("button", { name: "Retry pending photo cleanup" }));
 await screen.findByText("Try again.");
 fireEvent.click(screen.getByRole("button", { name: "Retry pending photo cleanup" }));
 await screen.findByText("Photo cleanup complete.");
 expect(screen.queryByRole("button", { name: "Retry pending photo cleanup" })).not.toBeInTheDocument();
 expect(refresh).toHaveBeenCalled();
});
