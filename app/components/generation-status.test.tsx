import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { GenerationJob } from "../../lib/generation-jobs";
const { status, route } = vi.hoisted(() => ({ status: vi.fn(), route: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: route }));
vi.mock("../../lib/use-generation-jobs", () => ({ useGenerationJobs: status }));
import GenerationStatus from "./generation-status";
const job: GenerationJob = { id: "my-job", moment_id: "my-draft", photo_revision: "revision", state: "pending", run_id: null, created_at: "2026-10-15T12:00:00Z", lease_expires_at: "2026-10-15T12:05:00Z" };
beforeEach(() => { localStorage.clear(); route.mockReturnValue("/feed"); status.mockReturnValue({ jobs: [job], error: "" }); });
afterEach(cleanup);
it("shows an existing pending generation after returning to another page", () => {
 const page = render(<GenerationStatus/>);
 expect(screen.getByRole("status")).toHaveTextContent("Generating your captions");
 expect(screen.getByRole("link", { name: /Go to Feed/ })).toHaveAttribute("href", "/feed");
 page.unmount(); render(<GenerationStatus/>);
 expect(screen.getByRole("status")).toHaveTextContent("Browse the feed");
});
it("links to saved results and remembers dismissal across navigation", () => {
 status.mockReturnValue({ jobs: [{ ...job, state: "succeeded", run_id: "run" }], error: "" });
 const page = render(<GenerationStatus/>);
 expect(screen.getByRole("link", { name: /See captions/ })).toHaveAttribute("href", "/creations/my-draft");
 fireEvent.click(screen.getByRole("button", { name: "Dismiss generation notice" }));
 expect(screen.queryByRole("status")).not.toBeInTheDocument();
 page.unmount(); render(<GenerationStatus/>); expect(screen.queryByRole("status")).not.toBeInTheDocument();
});
it("provides a recovery path for an expired worker without showing a permanent spinner", () => {
 status.mockReturnValue({ jobs: [{ ...job, state: "expired" }], error: "" });
 render(<GenerationStatus/>);
 expect(screen.getByRole("status")).toHaveTextContent("needs another try");
 expect(screen.getByRole("complementary")).toHaveClass("generation-notice-error");
 expect(screen.getByRole("link", { name: /Retry in studio/ })).toHaveAttribute("href", "/creations/my-draft");
});
it("explains a safely persisted provider failure", () => {
 status.mockReturnValue({ jobs: [{ ...job, state: "failed", error_message: "The AI provider is temporarily unavailable. Your draft is saved; try again shortly." }], error: "" });
 render(<GenerationStatus/>);
 expect(screen.getByRole("status")).toHaveTextContent("temporarily unavailable");
 expect(screen.getByRole("complementary")).toHaveClass("generation-notice-error");
 expect(screen.getByRole("link", { name: /Retry in studio/ })).toBeInTheDocument();
});

it("hides pending notice after going to Feed and restores it for completion", () => {
 const page = render(<GenerationStatus/>);
 fireEvent.click(screen.getByRole("link", { name: /Go to Feed/ }));
 expect(screen.queryByRole("status")).not.toBeInTheDocument();
 page.unmount(); const next = render(<GenerationStatus/>);
 expect(screen.queryByRole("status")).not.toBeInTheDocument();
 status.mockReturnValue({ jobs: [{ ...job, state: "succeeded", run_id: "run" }], error: "" });
 next.rerender(<GenerationStatus/>);
 expect(screen.getByRole("link", { name: /See captions/ })).toHaveAttribute("href", "/creations/my-draft");
});
it("restores a hidden pending notice when generation fails", () => {
 localStorage.setItem("brainrot:generation-notice-dismissed", "pending:my-job");
 status.mockReturnValue({ jobs: [{ ...job, state: "failed" }], error: "" });
 render(<GenerationStatus/>);
 expect(screen.getByRole("link", { name: /Retry in studio/ })).toBeInTheDocument();
});

it("only makes the retry action clickable in the error banner", () => {
 status.mockReturnValue({ jobs: [{ ...job, state: "failed" }], error: "" });
 render(<GenerationStatus/>);
 expect(screen.getByRole("link", { name: "Retry in studio" })).toHaveAttribute("href", "/creations/my-draft");
 expect(screen.getByRole("status").closest("a")).toBeNull();
 fireEvent.click(screen.getByRole("status"));
 expect(screen.getByRole("status")).toBeInTheDocument();
});

it("only makes See captions clickable in the ready banner", () => {
 status.mockReturnValue({ jobs: [{ ...job, state: "succeeded" }], error: "" });
 render(<GenerationStatus/>);
 expect(screen.getByRole("link", { name: "See captions" })).toHaveAttribute("href", "/creations/my-draft");
 expect(screen.getByRole("status").closest("a")).toBeNull();
});
it("hides ready notification on its draft and restores it when navigating away", () => {
 status.mockReturnValue({ jobs: [{ ...job, state: "succeeded" }], error: "" });
 route.mockReturnValue("/creations/my-draft");
 const page = render(<GenerationStatus/>);
 expect(screen.queryByRole("status")).not.toBeInTheDocument();
 route.mockReturnValue("/creations/my-draft/"); page.rerender(<GenerationStatus/>);
 expect(screen.queryByRole("status")).not.toBeInTheDocument();
 route.mockReturnValue("/creations/another-draft"); page.rerender(<GenerationStatus/>);
 expect(screen.getByRole("link", { name: "See captions" })).toBeInTheDocument();
 route.mockReturnValue("/feed"); page.rerender(<GenerationStatus/>);
 expect(screen.getByRole("link", { name: "See captions" })).toBeInTheDocument();
});

it("dismisses the ready notification after opening captions, including after remount", () => {
 status.mockReturnValue({ jobs: [{ ...job, state: "succeeded" }], error: "" });
 const page = render(<GenerationStatus/>);
 fireEvent.click(screen.getByRole("link", { name: "See captions" }));
 expect(screen.queryByRole("status")).not.toBeInTheDocument();
 page.unmount(); render(<GenerationStatus/>);
 expect(screen.queryByRole("status")).not.toBeInTheDocument();
 status.mockReturnValue({ jobs: [{ ...job, id: "new-job", state: "succeeded" }], error: "" });
 cleanup(); render(<GenerationStatus/>);
 expect(screen.getByRole("link", { name: "See captions" })).toBeInTheDocument();
});

it("only makes Go to Feed clickable while generating", () => {
 render(<GenerationStatus/>);
 expect(screen.getByRole("link", { name: "Go to Feed" })).toHaveAttribute("href", "/feed");
 expect(screen.getByRole("status").closest("a")).toBeNull();
 fireEvent.click(screen.getByRole("status"));
 expect(screen.getByRole("status")).toBeInTheDocument();
});

it("does not revive an older failure when the newer pending notice was dismissed", () => {
 localStorage.setItem("brainrot:generation-notice-dismissed", "pending:new-job");
 status.mockReturnValue({ jobs: [{ ...job, id: "new-job", created_at: "2026-10-15T12:01:00Z" }, { ...job, state: "failed" }], error: "" });
 render(<GenerationStatus/>);
 expect(screen.queryByRole("status")).not.toBeInTheDocument();
});
it("hides stale errors while a retry is starting or waiting for its first status", () => {
 status.mockReturnValue({ jobs: [{ ...job, state: "failed" }], startingMomentIds: [job.moment_id], error: "" });
 render(<GenerationStatus/>);
 expect(screen.queryByRole("status")).not.toBeInTheDocument();
});
it("does not revive older failures after the latest success is dismissed", () => {
 localStorage.setItem("brainrot:generation-notice-dismissed", "new-job");
 status.mockReturnValue({ jobs: [{ ...job, state: "failed" }, { ...job, id: "new-job", state: "succeeded", created_at: "2026-10-15T12:01:00Z" }], error: "" });
 render(<GenerationStatus/>);
 expect(screen.queryByRole("status")).not.toBeInTheDocument();
});
