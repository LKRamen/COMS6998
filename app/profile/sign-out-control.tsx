"use client";
import { useRef } from "react";
import { useFormStatus } from "react-dom";
import { SignOut } from "@phosphor-icons/react/dist/ssr/SignOut";
import styles from "./sign-out-control.module.css";

function ConfirmationButtons({ close }: { close: () => void }) {
  const { pending } = useFormStatus();
  return <div className={styles.actions}>
    <button type="button" className="secondary-button" onClick={close} disabled={pending}>Cancel</button>
    <button type="submit" className={styles.danger} disabled={pending}>{pending ? "Signing out…" : "Sign out"}</button>
  </div>;
}

export default function SignOutControl({ action }: { action: () => Promise<void> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return <div className={styles.footer}>
    <button type="button" className={styles.danger} onClick={() => dialog.current?.showModal()}><SignOut size={18}/>Sign out</button>
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="sign-out-title" aria-describedby="sign-out-description">
      <h2 id="sign-out-title">Sign out of Quip?</h2>
      <p id="sign-out-description">You’ll need to sign in again to vote or create memes. Any unsaved profile changes will be lost.</p>
      <form action={action}><ConfirmationButtons close={() => dialog.current?.close()}/></form>
    </dialog>
  </div>;
}
