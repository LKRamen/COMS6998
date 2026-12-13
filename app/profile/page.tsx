import { Rewards } from "../components/creator-rewards";
import { creatorStats } from "../../lib/creator-stats";
import Link from "next/link";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr/ArrowUpRight";
import { Folder } from "@phosphor-icons/react/dist/ssr/Folder";
import { FloppyDisk } from "@phosphor-icons/react/dist/ssr/FloppyDisk";
import styles from "./profile.module.css";
import SignOutControl from "./sign-out-control";
import { requireUser, isProfileComplete } from "../../lib/auth";
import { signOut } from "../auth/actions";
import { saveCreatorProfile } from "./creator-actions";
import AvatarPicker from "./avatar-picker";
import AccountAvatar from "../components/account-avatar";
import AppShell from "../components/app-shell";
const errors: Record<string, string> = { fields: "Use a username of 3–40 letters, numbers or underscores, a display name up to 80 characters, and a bio up to 240 characters.", username: "That username is already taken. Try another.", photo: "Choose a still JPEG, PNG or WebP avatar under 2 MB.", upload: "Your avatar couldn’t be uploaded. Try again.", visibility: "Select Display my avatar publicly to save a new photo or animal.", save: "Your profile couldn’t be saved. Please try again.", signout: "Sign-out failed. Please try again." };
export default async function ProfileSettings({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
 const { supabase, user } = await requireUser(); const { error, saved } = await searchParams;
 const result = await supabase.from("profiles").select("id,username,display_name,username_claimed,bio,avatar_path,public_avatar_path").eq("id", user.id).maybeSingle();
 if (result.error) throw new Error("Your profile couldn’t be loaded. Please try again.");
 const profile = result.data; const complete = isProfileComplete(profile);
 const stats = complete && profile?.username ? await creatorStats(supabase, user.id, profile.username) : null;
 return <AppShell signedIn current="profile" avatarVersion={profile?.avatar_path ?? user.id}><main className="creator-settings"><header className="section-heading"><div><p className="overline">YOUR CORNER OF THE INTERNET</p><h1>{profile?.display_name || "Your profile"}</h1></div></header>
 {stats ? <Rewards stats={stats}/> : complete && <p role="status">Creator progress is unavailable. Refresh to retry.</p>}
 <div className="settings-layout"><aside className="settings-aside"><div className="profile-avatar-large"><AccountAvatar version={profile?.avatar_path ?? user.id} size={90}/></div><h2>{profile?.display_name || "Your profile"}</h2><p>{user.email}</p><nav aria-label="Account links">{profile?.username && <Link href={`/profile/${profile.username}`}><ArrowUpRight size={15}/>Public profile</Link>}<Link href="/creations"><Folder size={15}/>My creations & drafts</Link></nav></aside><section>
  {error && <p className="form-message" role="alert">{errors[error] ?? errors.save}</p>}{saved && <p className="form-message success" role="status">Profile saved. Your corner looks good.</p>}{!complete && <p className="studio-note">Choose your public username to finish setting up your account. You can change it later. <Link href="/feed">Keep browsing for now</Link>.</p>}
  <form id="profile-settings-form" action={saveCreatorProfile} className="settings-form"><label>Display name<input name="display_name" defaultValue={profile?.display_name || (typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : "")} maxLength={80} required autoComplete="nickname" placeholder="What should we call you?"/></label><label>Username<input name="username" defaultValue={profile?.username ?? ""} pattern="[a-zA-Z0-9_]{3,40}" minLength={3} maxLength={40} required autoComplete="username" placeholder="your_handle"/><span className="field-help">Your public @handle. Letters, numbers and underscores. You can change it later.</span></label><label>Bio <span className="optional">Optional</span><textarea name="bio" defaultValue={profile?.bio ?? ""} maxLength={240} rows={3} placeholder="An extremely accurate description of your sense of humor."/></label><AvatarPicker key={profile?.avatar_path ?? user.id} userId={user.id} avatarPath={profile?.avatar_path ?? null}/><label className="checkbox-label"><span><input type="checkbox" name="show_avatar" defaultChecked={Boolean(profile?.public_avatar_path) || !profile?.avatar_path}/> Display my avatar publicly</span><span className="field-help">Your display name, username, bio and published memes are public. Your email, drafts and generation prompts stay private.</span></label></form><div className={styles.actions}><button className="button" type="submit" form="profile-settings-form">{complete ? "Save changes" : "Create my profile"}<FloppyDisk size={19} aria-hidden="true"/></button><SignOutControl action={signOut}/></div>
 </section></div></main></AppShell>;
}
