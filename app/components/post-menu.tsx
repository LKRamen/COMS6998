"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { DotsThree } from "@phosphor-icons/react/dist/csr/DotsThree";
import { Article } from "@phosphor-icons/react/dist/csr/Article";
import { User } from "@phosphor-icons/react/dist/csr/User";
import styles from "./post-menu.module.css";

export default function PostMenu({ postId, username }: { postId: string; username: string }) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  useEffect(() => {
    if (!open) return;
    const close = () => panel.current?.hidePopover();
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close);
    return () => { window.removeEventListener("resize", close); window.removeEventListener("scroll", close); };
  }, [open]);
  function place() {
    const rect = trigger.current?.getBoundingClientRect();
    if (!rect) return;
    setPosition({ left: Math.max(12, Math.min(rect.right - 210, window.innerWidth - 222)), top: Math.max(12, rect.bottom + 122 > window.innerHeight ? rect.top - 114 : rect.bottom + 8) });
  }
  return <>
    <button ref={trigger} type="button" className={`icon-button ${styles.trigger}`} aria-label="Post options" aria-haspopup="menu" aria-expanded={open} popoverTarget={id} onClick={place}
      onKeyDown={event => { if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); event.stopPropagation(); place(); panel.current?.showPopover(); } }}>
      <DotsThree size={25} weight="bold"/>
    </button>
    <div ref={panel} id={id} popover="auto" role="menu" aria-label="Post options" className={styles.menu} style={position}
      onToggle={event => { const expanded = event.newState === "open"; setOpen(expanded); if (expanded) panel.current?.querySelector<HTMLAnchorElement>("a")?.focus(); }}
      onKeyDown={event => {
        event.stopPropagation();
        const items = [...(panel.current?.querySelectorAll<HTMLAnchorElement>("a") ?? [])];
        const index = items.indexOf(document.activeElement as HTMLAnchorElement);
        if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
          event.preventDefault();
          const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : (index + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
          items[next]?.focus();
        } else if (event.key === "Tab") panel.current?.hidePopover();
      }}>
      <Link role="menuitem" href={`/meme/${postId}`}><Article size={18}/>Go to post</Link>
      <Link role="menuitem" href={`/profile/${username}`}><User size={18}/>Go to author</Link>
    </div>
  </>;
}
