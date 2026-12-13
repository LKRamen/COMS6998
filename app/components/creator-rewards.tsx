"use client";
import Link from "next/link";
import { useState, useEffect, useRef, useSyncExternalStore } from "react";
import { Trophy } from "@phosphor-icons/react/dist/ssr/Trophy";
import type { Progress } from "../../lib/creator-progress";
import s from "./creator-rewards.module.css";

function subscribeDismissal(notify: () => void) {
  window.addEventListener("storage", notify);
  return () => window.removeEventListener("storage", notify);
}

export function FirstPost({ creator }: { creator: string }) {
  const [hidden, setHidden] = useState(false);
  const key = "quip:first-post:" + creator;
  const dismissed = useSyncExternalStore(subscribeDismissal, () => {
    try { return localStorage.getItem(key) === "1"; } catch { return false; }
  }, () => false);
  if (hidden || dismissed) return null;
  return <aside className={s.challenge} aria-label="First post challenge">
    <Trophy size={24} weight="fill" aria-hidden="true"/>
    <div><strong>Unlock Icebreaker</strong><small>First post · 20 XP + 50 bonus XP</small></div>
    <Link href="/create">Create my first meme →</Link>
    <button type="button" aria-label="Dismiss first post challenge" onClick={() => {
      setHidden(true);
      try { localStorage.setItem(key, "1"); } catch { /* Still dismiss this visit. */ }
    }}>×</button>
  </aside>;
}

function Level({ stats }: { stats: Progress }) {
  return <div className={s.level}>
    <strong>Level {stats.level} · {stats.xp} XP</strong>
    <progress aria-label="Creator level progress" max={100} value={stats.progress}/>
    <small>{100 - stats.progress} XP to level {stats.level + 1}</small>
  </div>;
}

export function Rewards({ stats }: { stats: Progress }) {
  return <section className={s.card} aria-label="Creator progress">
    <h2>Creator progress</h2>
    <Level stats={stats}/>
    <ul>{stats.badges.map(b => <li key={b.name} className={b.unlocked ? s.earned : undefined}>
      <Trophy weight={b.unlocked ? "fill" : "regular"} size={22} aria-hidden="true"/>
      <strong>{b.name}</strong>
      <small>{b.unlocked ? "Unlocked" : b.count + "/" + b.goal + " " + b.unit}</small>
    </li>)}</ul>
    <details><summary>How XP works</summary>
      <p>{stats.posts} published × 20 XP · {stats.likes} likes received × 5 XP · 50 bonus XP with your first live post. Every 100 XP adds a level. Badges and XP reflect current public posts and likes, so removing either can lower progress. Drafts earn no XP.</p>
    </details>
  </section>;
}

export function PublishedReward({ stats, post }: { stats: Progress; post: string }) {
  const confetti = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const key = "quip:celebrated:" + post;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch { /* Animation is optional. */ }
    if (confetti.current) confetti.current.hidden = false;
  }, [post]);
  return <section className={s.card} aria-label="Publication reward">
    <div hidden ref={confetti} className={s.confetti} aria-hidden="true">{Array.from({length: 18}, (_,i) =>
      <i key={i} style={{left: (3+i*5.5)+"%", animationDelay: ((i*7)%11)*0.05+"s"}}/>)}</div>
    <div role="status"><strong>{stats.posts === 1 ? "Icebreaker unlocked! Your first meme is live." : "Published! Your meme is live."}</strong>
    <small>{stats.posts === 1 ? "70 XP · 20 for publishing + 50 first-post bonus" : "20 XP for this post"}
    {stats.posts === 5 && " · On a Roll unlocked!"}{stats.posts === 25 && " · Campus Legend unlocked!"}</small></div>
    <Level stats={stats}/>
    <Link href="/profile">View badges</Link> · <Link href="/create">Create another</Link>
  </section>;
}
