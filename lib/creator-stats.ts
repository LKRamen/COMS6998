import { publicCreator } from "./memes";
import { readProfile } from "./auth";
import { creatorProgress } from "./creator-progress";

export async function creatorStats(client: Parameters<typeof publicCreator>[0], id: string, handle?: string) {
  try {
    const username = handle ?? (await readProfile(client, id))?.username;
    if (!username) return null;
    const creator = await publicCreator(client, username.toLowerCase());
    if (creator?.id !== id) return null;
    return creatorProgress(Number(creator.memes), Number(creator.upvotes));
  } catch {
    // A temporarily unavailable count must never look like zero or block publishing.
    return null;
  }
}
