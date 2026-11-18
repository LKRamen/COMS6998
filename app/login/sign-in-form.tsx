"use client";
import { useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";

function SubmitButton({ retry }: { retry: boolean }) {
  const { pending } = useFormStatus();
  return <button type="submit" className="button" disabled={pending}>{pending ? "Opening sign-in…" : retry ? "Try again" : "Continue to Google"}</button>;
}

export default function SignInForm({ action, autoStart }: { action: () => Promise<void>; autoStart: boolean }) {
  const form = useRef<HTMLFormElement>(null);
  const started = useRef(false);
  useEffect(() => {
    if (autoStart && !started.current) {
      started.current = true;
      form.current?.requestSubmit();
    }
  }, [autoStart]);
  return <form ref={form} action={action}><SubmitButton retry={!autoStart}/></form>;
}
