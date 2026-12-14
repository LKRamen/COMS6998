import "server-only";
import { cache } from "react";
import { createAdminClient } from "./supabase/admin";
import { publicRanks, type Publication, type ReceivedLike } from "./public-ranks";

// Request-local only. Keep IDs and individual vote timestamps on the server.
export const loadPublicRanks = cache(async () => {
  try {
    const client = createAdminClient();
    const posts: Publication[] = [];
    const likes: ReceivedLike[] = [];
    const size = 500;
    for (let offset = 0; ; offset += size) {
      const { data, error } = await client.from("moments")
        .select("creator_id,selected_caption_id,creator:profiles!moments_creator_id_fkey!inner(username)")
        .eq("status", "published").order("id").range(offset, offset + size - 1)
        .returns<Publication[]>();
      if (error) throw error;
      posts.push(...data);
      if (data.length < size) break;
    }
    for (let start = 0; start < posts.length; start += 100) {
      const ids = posts.slice(start, start + 100).map(p => p.selected_caption_id);
      for (let offset = 0; ; offset += size) {
        const { data, error } = await client.from("caption_votes")
          .select("caption_id,user_id,updated_at").eq("value", 1).in("caption_id", ids)
          .order("caption_id").order("user_id").range(offset, offset + size - 1);
        if (error) throw error;
        likes.push(...data);
        if (data.length < size) break;
      }
    }
    return publicRanks(posts, likes, Date.now());
  } catch {
    // Keep the feed and gallery usable even if the optional ranking fails.
    return null;
  }
});
