import { FirstPost } from "../components/creator-rewards";
import { creatorStats } from "../../lib/creator-stats";
import { createClient } from "../../lib/supabase/server";
import { discover, type Meme } from "../../lib/memes";
import AppShell from "../components/app-shell";
import SwipeDeck from "../components/swipe-deck";
import { preload } from "react-dom";
export const dynamic = "force-dynamic";
export default async function Feed() {
 let challenge = "";
 let posts: Meme[] = [], signedIn = false, failed = false;
 try { const client = await createClient(); const [auth, memes] = await Promise.all([client.auth.getUser(), discover(client, { sort: "swipe" })]); signedIn = Boolean(auth.data.user); posts = memes;
 if (auth.data.user && (await creatorStats(client, auth.data.user.id))?.posts === 0) challenge = auth.data.user.id; } catch { failed = true; }
 if (posts[0]) preload(`${posts[0].photo_url}?source=1`, { as: "image", fetchPriority: "high" });
 return <AppShell signedIn={signedIn} current="feed"><main className="feed-page"><h1 className="sr-only">Meme feed</h1>
  {challenge && <FirstPost creator={challenge}/>}
  {failed ? <section className="state-panel" role="alert"><h2>Memes couldn&apos;t load. Try refreshing.</h2><p>Memes couldn’t be loaded. Refresh the page to try again.</p></section> : <SwipeDeck initialPosts={posts} signedIn={signedIn}/>}
 </main></AppShell>;
}
