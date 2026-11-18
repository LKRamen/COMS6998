export const avatarPresets = [
  { id: "fox", name: "Fox", background: "#ffd784" },
  { id: "bear", name: "Bear", background: "#b5dec6" },
  { id: "cat", name: "Cat", background: "#d2c0f3" },
  { id: "frog", name: "Frog", background: "#abd9ef" },
  { id: "bunny", name: "Bunny", background: "#f5bfc4" },
  { id: "penguin", name: "Penguin", background: "#bce6df" },
] as const;

export function defaultAvatarId(seed: string) {
  let hash = 0;
  for (const character of seed) hash = (Math.imul(hash, 31) + character.charCodeAt(0)) >>> 0;
  return avatarPresets[hash % avatarPresets.length].id;
}

export function isAvatarPreset(value: unknown): value is typeof avatarPresets[number]["id"] {
  return avatarPresets.some(preset => preset.id === value);
}

// Artwork and palette are fixed; user input is never interpolated into markup.
export function avatarSvg(id: string) {
  const p = avatarPresets.find(preset => preset.id === id) ?? avatarPresets[0];
  const faces: Record<typeof avatarPresets[number]["id"], string> = {
    fox: '<path d="M23 49L20 17 43 33H57L80 17 77 49Q77 74 50 85Q23 74 23 49" fill="#e68142"/><path d="M25 26L28 43 38 35M75 26L72 43 62 35" fill="#633a34"/><path d="M25 51Q39 49 50 65Q61 49 75 51Q76 73 50 82Q24 73 25 51" fill="#fff0d5"/><path d="M44 65Q50 61 56 65L50 72Z" fill="#443138"/>',
    bear: '<g fill="#996b50"><circle cx="28" cy="30" r="14"/><circle cx="72" cy="30" r="14"/><ellipse cx="50" cy="57" rx="32" ry="31"/></g><g fill="#d5a57f"><circle cx="28" cy="30" r="7"/><circle cx="72" cy="30" r="7"/><ellipse cx="50" cy="66" rx="17" ry="13"/></g><ellipse cx="50" cy="61" rx="7" ry="5" fill="#443138"/><path d="M50 65V70M43 71Q50 76 57 71" fill="none" stroke="#443138" stroke-width="2.5" stroke-linecap="round"/>',
    cat: '<path d="M22 49L22 19 43 32H57L78 19 78 49Q89 84 50 85Q11 84 22 49" fill="#8a82bb"/><path d="M27 28L29 44 38 36M73 28L71 44 62 36" fill="#ecb9c7"/><ellipse cx="50" cy="66" rx="17" ry="12" fill="#eee7f6"/><path d="M45 61H55L50 67Z" fill="#bd758f"/><g stroke="#53466c" stroke-width="2" stroke-linecap="round"><path d="M50 67Q45 74 41 68M50 67Q55 74 59 68M17 58L33 61M17 68H33M67 61L83 58M67 68H83" fill="none"/></g>',
    frog: '<g fill="#6caf7e"><ellipse cx="50" cy="61" rx="34" ry="26"/><circle cx="31" cy="36" r="16"/><circle cx="69" cy="36" r="16"/></g><g fill="#fff8df"><circle cx="31" cy="36" r="10"/><circle cx="69" cy="36" r="10"/><ellipse cx="50" cy="69" rx="22" ry="11"/></g><g fill="#30473d"><circle cx="33" cy="36" r="4"/><circle cx="67" cy="36" r="4"/></g><path d="M35 62Q50 74 65 62" fill="none" stroke="#30473d" stroke-width="3" stroke-linecap="round"/><g fill="#e8a8a0"><ellipse cx="25" cy="57" rx="6" ry="4"/><ellipse cx="75" cy="57" rx="6" ry="4"/></g>',
    bunny: '<g fill="#fff3e8"><ellipse cx="35" cy="30" rx="11" ry="24" transform="rotate(-12 35 30)"/><ellipse cx="65" cy="30" rx="11" ry="24" transform="rotate(12 65 30)"/><ellipse cx="50" cy="62" rx="31" ry="26"/></g><g fill="#e9adbb"><ellipse cx="35" cy="27" rx="5" ry="16" transform="rotate(-12 35 27)"/><ellipse cx="65" cy="27" rx="5" ry="16" transform="rotate(12 65 27)"/><ellipse cx="30" cy="67" rx="6" ry="4"/><ellipse cx="70" cy="67" rx="6" ry="4"/><path d="M45 64H55L50 70Z"/></g><path d="M50 70Q45 77 42 71M50 70Q55 77 58 71" fill="none" stroke="#775764" stroke-width="2" stroke-linecap="round"/>',
    penguin: '<ellipse cx="50" cy="54" rx="31" ry="37" fill="#3f5268"/><path d="M26 55Q22 31 40 32Q50 32 50 43Q50 32 60 32Q78 31 74 55L76 66Q76 86 50 87Q24 86 24 66Z" fill="#fff6e6"/><path d="M41 61Q50 55 59 61L50 70Z" fill="#eca74f"/><g fill="#ecb3a7"><ellipse cx="29" cy="62" rx="6" ry="4"/><ellipse cx="71" cy="62" rx="6" ry="4"/></g>',
  };
  const eyes = p.id === "frog" ? "" : `<g fill="#35313d"><circle cx="37" cy="${p.id === "bunny" ? 57 : 52}" r="3"/><circle cx="63" cy="${p.id === "bunny" ? 57 : 52}" r="3"/></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="50" fill="${p.background}"/>${faces[p.id]}${eyes}</svg>`;
}

export function avatarDataUrl(id: string) {
  return `data:image/svg+xml,${encodeURIComponent(avatarSvg(id))}`;
}
