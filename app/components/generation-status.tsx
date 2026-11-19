"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Stack } from "@phosphor-icons/react/dist/ssr/Stack";
import { CheckCircle } from "@phosphor-icons/react/dist/ssr/CheckCircle";
import { WarningCircle } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { X } from "@phosphor-icons/react/dist/ssr/X";
import { useState, useSyncExternalStore } from "react";
import { useGenerationJobs } from "../../lib/use-generation-jobs";
const storageKey = "brainrot:generation-notice-dismissed";
function subscribe(listener: () => void) { window.addEventListener("brainrot-notice", listener); return () => window.removeEventListener("brainrot-notice", listener); }
export default function GenerationStatus() {
 const { jobs } = useGenerationJobs();
 const pathname = usePathname();
 const [dismissed, setDismissed] = useState<string[]>([]);
 const stored = useSyncExternalStore(subscribe, () => { try { return localStorage.getItem(storageKey) ?? ""; } catch { return ""; } }, () => "");
 const noticeKey = (id: string, state: string) => state === "pending" ? `pending:${id}` : id;
 const job = jobs.find(job => job.moment_id && !(job.state === "succeeded" && pathname?.replace(/\/$/, "") === `/creations/${job.moment_id}`) && !dismissed.includes(noticeKey(job.id, job.state)) && !stored.split(",").includes(noticeKey(job.id, job.state)));
 if (!job) return null;
 const pending = job.state === "pending", succeeded = job.state === "succeeded";
 function dismiss() {
  const key = noticeKey(job!.id, job!.state);
  setDismissed(ids => [...ids, key]);
  try { localStorage.setItem(storageKey, [...stored.split(",").filter(Boolean), key].slice(-40).join(",")); window.dispatchEvent(new Event("brainrot-notice")); } catch { /* The current page still dismisses the notice. */ }
 }
 const isError = !pending && !succeeded;
 const content = <>
  {pending ? <Stack size={28} aria-hidden="true"/> : succeeded ? <CheckCircle size={28} aria-hidden="true"/> : <WarningCircle size={28} aria-hidden="true"/>}
  <div role="status"><strong>{pending ? "Generating your captions" : succeeded ? "Your captions are ready." : "That generation needs another try."}</strong><span>{pending ? "Browse the feed. We’ll let you know when they’re ready." : succeeded ? "Choose your favorite and make it a meme." : job.error_message || "Your photo and draft are saved."}</span></div>
 </>;
 return <aside className={`generation-notice${isError ? " generation-notice-error" : ""}`} aria-label="Your caption generation">
  {!pending ? <div className="generation-notice-content">{content}<Link className={`generation-notice-action generation-notice-button${isError ? " generation-notice-retry" : ""}`} href={`/creations/${job.moment_id}`} onClick={succeeded ? dismiss : undefined}>{succeeded ? "See captions" : "Retry in studio"}</Link></div> :
   <Link className="generation-notice-link" href={pending ? "/feed" : `/creations/${job.moment_id}`} onClick={event => { if (pending && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) dismiss(); }}>
    {content}<span className="generation-notice-action">{pending ? "Go to Feed" : "See captions"}</span>
   </Link>}
  {!pending && <button type="button" className="generation-notice-dismiss" aria-label="Dismiss generation notice" onClick={dismiss}><X size={20} aria-hidden="true"/></button>}
 </aside>;
}
