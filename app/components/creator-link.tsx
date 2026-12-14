/* eslint-disable @next/next/no-img-element -- Private avatar projections bypass image caches. */
import styles from "./public-awards.module.css";
import { Medal } from "@phosphor-icons/react/dist/ssr/Medal";
import Link from "next/link";
export default function CreatorLink({ username, name, avatar, badge, compact = false }: { username: string; name: string; avatar?: string | null; badge?: string; compact?: boolean }) {
 return <Link className={`creator-link${compact ? " compact" : ""}`} href={`/profile/${username}`}>
  <span className="creator-avatar">{avatar ? <img src={`/api/avatar/${username}`} alt="" width="36" height="36"/> : name.slice(0, 1).toUpperCase()}</span>
  <span><strong>{name}</strong><span className={styles.byline}><small>@{username}</small>{badge && <span className={styles.mark} title={badge} aria-label={badge} role="img"><Medal size={15} weight="fill" aria-hidden="true"/><span>{badge}</span></span>}</span></span>
 </Link>;
}
