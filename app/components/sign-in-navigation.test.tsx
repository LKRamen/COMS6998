import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
const { prepare } = vi.hoisted(() => ({ prepare: vi.fn() }));
vi.mock("../auth/actions", () => ({ prepareGoogleSignIn: prepare }));
import SignInLink, { SignInNavigation } from "./sign-in-navigation";
afterEach(() => { cleanup(); vi.resetAllMocks(); });
it("keeps the current page mounted while sign-in loads and blocks duplicate requests", async () => {
  let complete!: (value: { error: string }) => void;
  prepare.mockImplementation(() => new Promise(resolve => { complete = resolve; }));
  render(<SignInNavigation><h1>Home page</h1><SignInLink href="/login">Log in</SignInLink><SignInLink href="/login">Create</SignInLink></SignInNavigation>);
  fireEvent.click(screen.getByRole("link", { name: "Log in" }));
  expect(screen.getByRole("heading", { name: "Home page" })).toBeVisible();
  expect(screen.getByRole("link", { name: /Log in/ })).toHaveAttribute("aria-busy", "true");
  fireEvent.click(screen.getByRole("link", { name: "Create" }));
  expect(prepare).toHaveBeenCalledTimes(1);
  complete({ error: "unavailable" });
  await screen.findByRole("alert");
  expect(screen.getByRole("link", { name: "Log in" })).not.toHaveAttribute("aria-disabled");
});
it("reports failures on the same page and allows retry", async () => {
  prepare.mockRejectedValue(new Error("network"));
  render(<SignInNavigation><SignInLink href="/login">Log in</SignInLink></SignInNavigation>);
  fireEvent.click(screen.getByRole("link", { name: "Log in" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Please try again");
  fireEvent.click(screen.getByRole("link", { name: "Log in" }));
  await waitFor(() => expect(prepare).toHaveBeenCalledTimes(2));
  await screen.findByRole("alert");
});
