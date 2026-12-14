import { creatorProgress } from "./creator-progress";

export type Publication = {
  creator_id: string;
  selected_caption_id: string;
  creator: { username: string | null };
};
export type ReceivedLike = { caption_id: string; user_id: string; updated_at: string };

export function publicRanks(posts: Publication[], likes: ReceivedLike[], now: number) {
  const creators = new Map<string, { username: string; posts: number; likes: number; weekly: number }>();
  const authors = new Map<string, string>();
  for (const post of posts) {
    const username = post.creator?.username;
    if (!username || authors.has(post.selected_caption_id)) continue;
    authors.set(post.selected_caption_id, post.creator_id);
    const row = creators.get(post.creator_id) ?? { username, posts: 0, likes: 0, weekly: 0 };
    row.posts++;
    creators.set(post.creator_id, row);
  }
  const cutoff = now - 7 * 86400000;
  for (const like of likes) {
    const id = authors.get(like.caption_id);
    if (!id) continue;
    const row = creators.get(id)!;
    row.likes++;
    const at = Date.parse(like.updated_at);
    if (id !== like.user_id && at >= cutoff && at <= now) row.weekly++;
  }
  const badges = new Map<string, string>();
  for (const row of creators.values()) {
    const earned = creatorProgress(row.posts, row.likes).badges.filter(b => b.unlocked);
    const featured = earned.at(-1);
    if (featured) badges.set(row.username, featured.name);
  }
  const leaders = [...creators.values()].filter(row => row.weekly > 0)
    .sort((a,b) => b.weekly - a.weekly || a.username.localeCompare(b.username))
    .slice(0,5)
    .map(({ username, weekly }) => ({ username, weekly, badge: badges.get(username) }));
  return { badges, leaders };
}
