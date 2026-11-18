"use client";
/* eslint-disable @next/next/no-img-element -- Session-protected avatar with a local illustrated fallback. */
import { useState } from "react";
import { avatarDataUrl } from "../../lib/avatar-presets";

export default function AccountAvatar({ version = "current", size = 34 }: { version?: string; size?: number }) {
  const src = `/api/account-avatar?v=${encodeURIComponent(version)}`;
  const [failed, setFailed] = useState<string | null>(null);
  return <img ref={image => { if (image?.complete && image.naturalWidth === 0 && failed !== src) setFailed(src); }} src={failed === src ? avatarDataUrl("fox") : src} onError={() => setFailed(src)} alt="" width={size} height={size} style={{ borderRadius: "50%", objectFit: "cover", display: "block", flexShrink: 0 }}/>;
}
