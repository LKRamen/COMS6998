import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import SignOutControl from "./sign-out-control";
const originalShow = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "showModal");
const originalClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "close");
beforeEach(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value: function (this: HTMLDialogElement) { this.open = true; } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value: function (this: HTMLDialogElement) { this.open = false; } });
});
afterEach(() => {
  cleanup();
  for (const [name, descriptor] of [["showModal", originalShow], ["close", originalClose]] as const) {
    if (descriptor) Object.defineProperty(HTMLDialogElement.prototype, name, descriptor);
    else Reflect.deleteProperty(HTMLDialogElement.prototype, name);
  }
});
it("opening and canceling confirmation never signs the user out", () => {
  const action = vi.fn().mockResolvedValue(undefined);
  render(<SignOutControl action={action}/>);
  fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
  const dialog = screen.getByRole("dialog", { name: "Sign out of Quip?" });
  expect(action).not.toHaveBeenCalled();
  fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(action).not.toHaveBeenCalled();
});
it("submits sign-out only after explicit confirmation", async () => {
  const action = vi.fn().mockResolvedValue(undefined);
  render(<SignOutControl action={action}/>);
  fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Sign out" }));
  await waitFor(() => expect(action).toHaveBeenCalledTimes(1));
});
