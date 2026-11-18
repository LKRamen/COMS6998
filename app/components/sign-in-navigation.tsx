"use client";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { prepareGoogleSignIn } from "../auth/actions";
import styles from "./sign-in-navigation.module.css";

const SignInContext = createContext<{ active: string | null; start: (id: string) => void } | null>(null);

export function SignInNavigation({ children, autoStart = false }: { children: ReactNode; autoStart?: boolean }) {
  const [active, setActive] = useState<string | null>(null);
  const [error, setError] = useState("");
  const busy = useRef(false);
  const started = useRef(false);
  const start = useCallback(async (id: string) => {
    if (busy.current) return;
    busy.current = true;
    setActive(id); setError("");
    try {
      const result = await prepareGoogleSignIn();
      if ("error" in result) throw new Error(result.error);
      window.location.assign(result.url);
    } catch {
      busy.current = false; setActive(null);
      setError("Sign-in couldn’t start. Please try again.");
    }
  }, []);
  useEffect(() => {
    const reset = (event: PageTransitionEvent) => { if (event.persisted) { busy.current = false; setActive(null); } };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);
  useEffect(() => {
    if (autoStart && !started.current) {
      started.current = true;
      const url = new URL(window.location.href);
      url.searchParams.delete("signin");
      window.history.replaceState(window.history.state, "", url);
      void start("automatic");
    }
  }, [autoStart, start]);
  return <SignInContext.Provider value={{ active, start }}>
    {children}
    {(error || active === "automatic") && <div className={styles.notice} role={error ? "alert" : "status"}>{error || <><span className={styles.spinner} aria-hidden="true"/>Opening sign-in…</>}</div>}
  </SignInContext.Provider>;
}

export default function SignInLink({ href, children, onClick, ...props }: ComponentProps<typeof Link>) {
  const context = useContext(SignInContext);
  const id = useId();
  const login = href === "/login";
  const pending = login && context?.active === id;
  return <Link {...props} href={href} prefetch={login ? false : props.prefetch}
    aria-busy={pending || undefined} aria-disabled={login && Boolean(context?.active) || undefined}
    onClick={event => {
      onClick?.(event);
      if (!context || !login || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || (props.target && props.target !== "_self")) return;
      event.preventDefault();
      context.start(id);
    }}>
    {children}{pending && <><span className={styles.spinner} aria-hidden="true"/><span className="sr-only" role="status">Opening sign-in…</span></>}
  </Link>;
}
