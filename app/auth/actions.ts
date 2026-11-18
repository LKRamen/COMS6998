"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";
import { resolveOAuthOrigin } from "../../lib/oauth-origin";

export async function prepareGoogleSignIn(): Promise<{ url: string } | { error: string }> {
  const requestOrigin = (await headers()).get("origin");
  if (!requestOrigin) return { error: "Sign-in couldn’t start. Please try again." };
  const productionOrigin = "https://coms-6998-theta.vercel.app";
  const origin = resolveOAuthOrigin(requestOrigin, productionOrigin, process.env.VERCEL_URL, process.env.NODE_ENV === "development");
  // Keep the verifier cookie and callback on this exact, trusted deployment.
  if (!origin) return { url: `${productionOrigin}/login` };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/callback` },
  });
  if (error || !data.url) return { error: "Sign-in couldn’t start. Please try again." };
  return { url: data.url };
}

export async function signInWithGoogle() {
  const result = await prepareGoogleSignIn();
  redirect("url" in result ? result.url : "/login?error=signin");
}

export async function signOut() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  if (error) redirect("/profile?error=signout");
  redirect("/");
}
