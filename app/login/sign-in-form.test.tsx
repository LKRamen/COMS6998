import { StrictMode } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import SignInForm from "./sign-in-form";
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
it("opens sign-in automatically once, even with Strict Mode effect replay", () => {
  const submit = vi.spyOn(HTMLFormElement.prototype, "requestSubmit").mockImplementation(() => {});
  render(<StrictMode><SignInForm autoStart action={vi.fn()}/></StrictMode>);
  expect(submit).toHaveBeenCalledTimes(1);
});
it("requires an explicit retry after an error instead of looping back to Google", () => {
  const submit = vi.spyOn(HTMLFormElement.prototype, "requestSubmit").mockImplementation(() => {});
  render(<SignInForm autoStart={false} action={vi.fn()}/>);
  expect(submit).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Try again" })).toBeEnabled();
});
