"use client";
/* eslint-disable @next/next/no-img-element -- Local SVG presets and a temporary browser upload preview. */
import { useEffect, useRef, useState } from "react";
import { avatarDataUrl, avatarPresets, defaultAvatarId } from "../../lib/avatar-presets";
import styles from "./avatar-picker.module.css";

export default function AvatarPicker({ userId, avatarPath }: { userId: string; avatarPath: string | null }) {
  const [choice, setChoice] = useState("keep");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => () => { if (photoUrl) URL.revokeObjectURL(photoUrl); }, [photoUrl]);
  const current = avatarPath ? `/api/account-avatar?v=${encodeURIComponent(avatarPath)}` : avatarDataUrl(defaultAvatarId(userId));
  return <fieldset className={styles.picker}><legend>Profile picture</legend>
    <div className={styles.preview}><img src={photoUrl || (choice === "keep" ? current : avatarDataUrl(choice))} alt="Profile picture preview" width="72" height="72"/><span>Choose an animal or upload a photo.</span></div>
    <div className={styles.choices}>
      {[{ id: "keep", name: "Current", src: current }, ...avatarPresets.map(p => ({ ...p, src: avatarDataUrl(p.id) }))].map(p => <label key={p.id} className={styles.option}>
        <input type="radio" name="avatar_preset" value={p.id} checked={!photoUrl && choice === p.id} onChange={() => { setChoice(p.id); setPhotoUrl(null); if (input.current) input.current.value = ""; }}/>
        <img src={p.src} alt="" width="52" height="52"/><span>{p.name}</span>
      </label>)}
    </div>
    <label>Upload a photo<input ref={input} type="file" name="photo" accept="image/jpeg,image/png,image/webp" onChange={event => { const file = event.target.files?.[0]; setPhotoUrl(file ? URL.createObjectURL(file) : null); }}/><span className="field-help">JPEG, PNG or WebP, up to 2 MB. Save changes to apply your picture.</span></label>
  </fieldset>;
}
