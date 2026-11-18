import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";
import { isProfileComplete, readProfile } from "../../lib/auth";
import { signInWithGoogle } from "../auth/actions";
import SignInForm from "./sign-in-form";
import styles from "./login.module.css";
import AppShell from "../components/app-shell";
export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
 const client = await createClient(); const { data: { user } } = await client.auth.getUser();
 if (user) {
  let complete = false;
  try { complete = isProfileComplete(await readProfile(client, user.id)); } catch { redirect("/onboarding?error=profile"); }
  redirect(complete ? "/feed" : "/onboarding");
 }
 const { error } = await searchParams;
 if (!error) redirect("/?signin=1");
 return <AppShell signedIn={false}><main className={styles.handoff}>
  <h1>Sign-in wasn’t completed</h1><p role="alert">Please try again to sign in to Quip.</p>
  <SignInForm key={error ?? "start"} action={signInWithGoogle} autoStart={false}/>
  <Link href="/">Back to Quip</Link>
 </main></AppShell>;
}
