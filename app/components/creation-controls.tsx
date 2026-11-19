"use client";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { Trash } from "@phosphor-icons/react/dist/csr/Trash";
import { cleanupPhotos, deleteCreation } from "../creations/actions";
import styles from "./creation-controls.module.css";
export default function CreationControls({ id }: { id?: string }) {
 const router = useRouter(); const dialog = useRef<HTMLDialogElement>(null); const titleId = useId(); const descriptionId = useId();
 const [cleanupDone, setCleanupDone] = useState(false);
 const [pending, setPending] = useState(false); const [message, setMessage] = useState(""); const busy = useRef(false);
 async function remove() {
  if (busy.current) return;
  busy.current = true; setPending(true); setMessage("");
  try { const result = id ? await deleteCreation(id) : await cleanupPhotos(); setMessage(result.ok ? result.message ?? "Removed." : result.error); if (result.ok && id) { dialog.current?.close(); router.push("/creations"); router.refresh(); } else if (result.ok && !id && result.cleanupPending === false) { setCleanupDone(true); router.refresh(); } }
  catch { setMessage("That action could not be completed. Please try again."); } finally { busy.current = false; setPending(false); }
 }
 return <div className="creation-controls">{id ? <>
  <button type="button" className={styles.trash} aria-label="Delete creation" title="Delete creation" onClick={() => { setMessage(""); dialog.current?.showModal(); }}><Trash size={20} aria-hidden="true"/></button>
  <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId} aria-describedby={descriptionId} onCancel={event => { if (pending) event.preventDefault(); }}>
   <h2 id={titleId}>Delete this creation?</h2><p id={descriptionId}>This removes the creation and its saved captions. This cannot be undone.</p>
   {message && <p role="alert">{message}</p>}
   <div className={styles.actions}><button type="button" className="secondary-button" disabled={pending} onClick={() => dialog.current?.close()}>Cancel</button><button type="button" className={styles.danger} disabled={pending} onClick={() => void remove()}>{pending ? "Deleting…" : "Delete creation"}</button></div>
  </dialog>
 </> : <>{!cleanupDone && <button type="button" className="text-button" disabled={pending} onClick={() => void remove()}>Retry pending photo cleanup</button>}{message && <p role="status">{message}</p>}</>}</div>;
}
