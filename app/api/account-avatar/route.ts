import { NextResponse } from "next/server";
import { createClient } from "../../../lib/supabase/server";
import { avatarSvg, defaultAvatarId } from "../../../lib/avatar-presets";

export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  const headers = { "Cache-Control": "private, no-store", "Vary": "Cookie" };
  if (error || !user) return new NextResponse(null, { status: 401, headers });
  const { data: profile } = await supabase.from("profiles").select("avatar_path").eq("id", user.id).maybeSingle();
  if (profile?.avatar_path?.startsWith(`${user.id}/`)) {
    // The user's session, not an admin client, authorizes this private read.
    const { data, error: storageError } = await supabase.storage.from("avatars").createSignedUrl(profile.avatar_path, 300);
    if (!storageError && data) return NextResponse.redirect(data.signedUrl, { headers });
  }
  return new NextResponse(avatarSvg(defaultAvatarId(user.id)), { headers: { ...headers, "Content-Type": "image/svg+xml", "X-Content-Type-Options": "nosniff" } });
}
