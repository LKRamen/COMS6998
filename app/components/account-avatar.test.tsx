import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import AccountAvatar from "./account-avatar";
afterEach(cleanup);
it("uses a local animal if the photo fails and retries when the saved picture changes", () => {
  const { container, rerender } = render(<AccountAvatar version="first-photo"/>);
  const image = container.querySelector("img")!;
  expect(image.src).toContain("/api/account-avatar?v=first-photo");
  fireEvent.error(image);
  expect(image.src).toContain("data:image/svg+xml,");
  rerender(<AccountAvatar version="second-photo"/>);
  expect(image.src).toContain("/api/account-avatar?v=second-photo");
});
