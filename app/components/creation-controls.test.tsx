import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
const { remove, push, refresh } = vi.hoisted(() => ({ remove: vi.fn(), push: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));
vi.mock("../creations/actions", () => ({ deleteCreation: remove, cleanupPhotos: vi.fn() }));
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
