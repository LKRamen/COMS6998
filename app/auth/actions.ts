"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";
import { resolveOAuthOrigin } from "../../lib/oauth-origin";

export async function signInWithGoogle() {
  const requestOrigin = (await headers()).get("origin");
  if (!requestOrigin) redirect("/login?error=signin");
  const productionOrigin = "https://coms-6998-theta.vercel.app";
  const origin = resolveOAuthOrigin(requestOrigin, productionOrigin, process.env.VERCEL_URL, process.env.NODE_ENV === "development");
  // Keep the verifier cookie and callback on this exact, trusted deployment.
  if (!origin) redirect(`${productionOrigin}/login`);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/callback` },
  });
  if (error || !data.url) redirect("/login?error=signin");
  redirect(data.url);
}

export async function signOut() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  if (error) redirect("/profile?error=signout");
  redirect("/");
}
