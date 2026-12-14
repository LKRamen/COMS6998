import Link from "next/link";
import { Trophy } from "@phosphor-icons/react/dist/ssr/Trophy";
import { Medal } from "@phosphor-icons/react/dist/ssr/Medal";
import { creatorProgress } from "../../lib/creator-progress";
import { loadPublicRanks } from "../../lib/public-ranks-server";
import s from "./public-awards.module.css";

export function Showcase({ posts, likes }: { posts: number; likes: number }) {
  const earned = creatorProgress(posts, likes).badges.filter(b => b.unlocked);
  if (!earned.length) return null;
  return <section className={s.panel} aria-label="Creator achievements">
    <h2>Achievements</h2>
    <ul className={s.shelf}>{earned.map(b => <li key={b.name}>
      <Medal size={24} weight="fill" aria-hidden="true"/>
      <span><strong>{b.name}</strong><small>{b.goal} {b.unit}{b.unit === "likes" ? " received" : " published"}</small></span>
    </li>)}</ul>
  </section>;
}

export async function TopCreators() {
  const ranks = await loadPublicRanks();
  return <section className={s.panel} aria-label="Top creators">
    <div className={s.head}><h2><Trophy size={21} weight="fill" aria-hidden="true"/>Top creators</h2>
      <span>Likes received · Last 7 days</span></div>
    {!ranks ? <p>Rankings are temporarily unavailable.</p> :
      !ranks.leaders.length ? <p>No likes yet this week. Vote on a meme below to get things started.</p> :
      <ol className={s.ranks}>{ranks.leaders.map(({ username, weekly, badge }, _index, rows) =>
        <li key={username}><Link href={`/profile/${username}`}>
          <b>#{rows.findIndex(row => row.weekly === weekly) + 1}</b>
          <span><strong>@{username}</strong><small>{badge}</small></span>
          <span>{weekly} {weekly === 1 ? "like" : "likes"}</span>
        </Link></li>
      )}</ol>}
  </section>;
}
