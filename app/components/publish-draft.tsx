"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { UploadSimple } from "@phosphor-icons/react/dist/csr/UploadSimple";
import { publishMeme } from "../brainrot/actions";
import styles from "./publish-draft.module.css";

export default function PublishDraft({ id, captionId, caption }: { id: string; captionId: string | null; caption: string }) {
 const router = useRouter();
 const busy = useRef(false);
 const [pending, setPending] = useState(false);
 const [error, setError] = useState("");
 const ready = Boolean(captionId && caption.trim());
 async function publish() {
  if (busy.current || !captionId || !ready) return;
  busy.current = true; setPending(true); setError("");
  try {
   const result = await publishMeme(id, captionId, caption);
   if (!result.ok) { setError(result.error); return; }
   router.push(`/meme/${result.id}?published=1`); router.refresh();
  } catch { setError("Publishing failed. Your saved draft is safe; try again."); }
  finally { busy.current = false; setPending(false); }
 }
 return <div className={styles.control}>
  <button type="button" className={`button ${styles.publish}`} disabled={!ready || pending} onClick={() => void publish()}>
   <UploadSimple size={18} aria-hidden="true"/>{pending ? "Publishing…" : "Publish meme"}
  </button>
  {!ready && <p className={styles.hint}>Choose a caption in the editor first.</p>}
  {error && <p className={styles.error} role="alert">{error}</p>}
 </div>;
}
