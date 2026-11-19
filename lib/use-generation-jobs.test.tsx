import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { announceGenerationChange, announceGenerationStarting, useGenerationJobs } from "./use-generation-jobs";
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
it("suppresses stale status until each subscriber receives the accepted retry", async () => {
 const old = { id: "old", moment_id: "draft", state: "failed" };
 const fetcher = vi.fn().mockImplementation(async () => Response.json({ jobs: [old] }));
 vi.stubGlobal("fetch", fetcher);
 const hook = renderHook(() => useGenerationJobs());
 await waitFor(() => expect(hook.result.current.jobs).toHaveLength(1));
 act(() => announceGenerationStarting("draft"));
 expect(hook.result.current.startingMomentIds).toEqual(["draft"]);
 act(() => { announceGenerationStarting("draft", "new"); announceGenerationChange(); });
 await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(2));
 expect(hook.result.current.startingMomentIds).toEqual(["draft"]);
 fetcher.mockImplementation(async () => Response.json({ jobs: [{ ...old, id: "new", state: "pending" }, old] }));
 act(() => announceGenerationChange());
 await waitFor(() => expect(hook.result.current.startingMomentIds).toEqual([]));
 expect(hook.result.current.jobs[0].id).toBe("new");
});
it("clears starting state if the new request cannot be started", async () => {
 vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ jobs: [] })));
 const hook = renderHook(() => useGenerationJobs());
 act(() => announceGenerationStarting("draft"));
 expect(hook.result.current.startingMomentIds).toEqual(["draft"]);
 act(() => announceGenerationStarting("draft", false));
 expect(hook.result.current.startingMomentIds).toEqual([]);
 await waitFor(() => expect(hook.result.current.jobs).toEqual([]));
});
