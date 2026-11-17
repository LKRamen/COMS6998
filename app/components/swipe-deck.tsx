"use client";
import Link from "next/link";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { ArrowLeft } from "@phosphor-icons/react/dist/csr/ArrowLeft";
import { ArrowRight } from "@phosphor-icons/react/dist/csr/ArrowRight";
import { ArrowUpRight } from "@phosphor-icons/react/dist/csr/ArrowUpRight";
import { X } from "@phosphor-icons/react/dist/csr/X";
import { Heart } from "@phosphor-icons/react/dist/csr/Heart";
import { ArrowClockwise } from "@phosphor-icons/react/dist/csr/ArrowClockwise";
import { Sparkle } from "@phosphor-icons/react/dist/csr/Sparkle";
import type { Meme } from "../../lib/memes";
import { loadSwipeMemes, voteSwipeMeme } from "../brainrot/actions";
import MemeMedia from "./meme-media";
import CreatorLink from "./creator-link";
import ShareButton from "./share-button";
import { notifySwipeVoteSaved } from "./vote-navigation-refresh";

type CardHandle = { exit: (direction: -1 | 1) => Promise<void>; reset: () => void };
const SwipeCard = forwardRef<CardHandle, { post: Meme; active: boolean; pending: boolean; onRate: (value: -1 | 1) => void }>(function SwipeCard({ post, active, pending, onRate }, ref) {
 const x = useMotionValue(0), rotation = useTransform(x, [-250, 250], [-15, 15]);
 const positive = useTransform(x, [30, 110], [0, 1]), negative = useTransform(x, [-110, -30], [1, 0]);
 const reduced = useReducedMotion();
 const reset = useCallback(() => { void animate(x, 0, { type: "spring", stiffness: 430, damping: 30, duration: reduced ? 0 : undefined }); }, [x, reduced]);
 useImperativeHandle(ref, () => ({ exit: async direction => { await animate(x, direction * Math.max(window.innerWidth, 650), { duration: reduced ? 0 : 0.22, ease: "easeIn" }); }, reset }), [x, reduced, reset]);
 return <motion.article className={active ? "swipe-card" : "deck-back-card"} aria-label={active ? "Current meme" : undefined} aria-hidden={active ? undefined : true} inert={!active} style={{ x, rotate: rotation }} initial={false} animate={{ scale: active ? 1 : 0.96, y: active ? 0 : 12, opacity: 1 }} transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 32 }} drag={active && !pending ? "x" : false} dragMomentum={false} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.85}
  onDragEnd={(_event, info) => { if (Math.abs(info.offset.x) > 100) onRate(info.offset.x > 0 ? 1 : -1); else reset(); }}>
  <div className="swipe-card-image"><MemeMedia src={`${post.photo_url}?source=1`} caption={post.text} eager fetchPriority={active ? "high" : "low"}/>
   <motion.div className="reaction-stamp positive" style={{ opacity: positive }}>IT HITS</motion.div><motion.div className="reaction-stamp negative" style={{ opacity: negative }}>NOT IT</motion.div>
   <Link className="meme-detail-shortcut" aria-label="Open meme details" href={`/meme/${post.id}`} onPointerDown={event => event.stopPropagation()}><ArrowUpRight size={20}/></Link>
  </div>
  <div className="swipe-card-meta" onPointerDown={event => event.stopPropagation()}><CreatorLink username={post.username} name={post.author_name} avatar={post.avatar_path}/><span className="style-tag"><Sparkle size={12}/>{post.style}</span><ShareButton path={`/meme/${post.id}`}/></div>
 </motion.article>;
});

export default function SwipeDeck({ initialPosts, signedIn, preview = false }: { initialPosts: Meme[]; signedIn: boolean; preview?: boolean }) {
 const [queue, setQueue] = useState(initialPosts), [pending, setPending] = useState(false), [loading, setLoading] = useState(false);
 const [error, setError] = useState(""), [authNeeded, setAuthNeeded] = useState(false), [rated, setRated] = useState(0);
 const [hasMore, setHasMore] = useState(initialPosts.length === 20 && !preview);
 const busy = useRef(false), fetching = useRef(false), seen = useRef(new Set(initialPosts.map(p => p.id)));
 const completed = useRef(new Set<string>());
 const warmedImages = useRef(new Set<string>());
 const mounted = useRef(true), activeCard = useRef<CardHandle>(null);
 const current = queue[0];
 useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
 useEffect(() => {
  // The first two cards are already mounted. Warm only three more, at low priority.
  for (const post of queue.slice(2, 5)) {
   const src = `${post.photo_url}?source=1`;
   if (warmedImages.current.has(src)) continue;
   warmedImages.current.add(src);
   const image = new Image(); image.fetchPriority = "low";
   image.onerror = () => { warmedImages.current.delete(src); };
   image.src = src;
  }
 }, [queue]);
 const fetchMore = useCallback(async () => {
  if (fetching.current || !hasMore || seen.current.size >= 2000) return;
  fetching.current = true; setLoading(true);
  try {
   const result = await loadSwipeMemes([...seen.current]);
   if (!mounted.current) return;
   if (!result.ok) throw new Error(result.error);
   for (const post of result.posts) seen.current.add(post.id);
   setQueue(items => [...new Map([...items, ...result.posts].map(post => [post.id, post])).values()]);
   setHasMore(result.posts.length === 20);
  } catch (error) { if (mounted.current) setError(error instanceof Error ? error.message : "More memes couldn’t be loaded. Try again."); }
  finally { fetching.current = false; if (mounted.current) setLoading(false); }
 }, [hasMore]);
 useEffect(() => { if (queue.length <= 5) void fetchMore(); }, [queue.length, fetchMore]);
 const rate = useCallback(async (value: -1 | 1) => {
  if (!current || busy.current || completed.current.has(current.id)) return;
  if (!signedIn) { setAuthNeeded(true); activeCard.current?.reset(); return; }
  const card = activeCard.current;
  if (!card) return;
  busy.current = true; setPending(true); setError("");
  try {
   const [result] = await Promise.all([
    voteSwipeMeme(current.caption_id, value).then(result => { if (result.ok) notifySwipeVoteSaved(); return result; }).catch(() => ({ ok: false as const, error: "Your vote couldn’t be saved. Try again." })),
    card.exit(value).then(() => { if (mounted.current) setQueue(items => items.filter(post => post.id !== current.id)); }),
   ]);
   if (!mounted.current) return;
   if (!result.ok) { if ("login" in result && result.login) setAuthNeeded(true); throw new Error(result.error); }
   completed.current.add(current.id);
   setRated(count => count + 1);
  } catch (error) {
   if (!mounted.current) return;
   card.reset();
   setQueue(items => [current, ...items.filter(post => post.id !== current.id)]);
   setError(error instanceof Error ? error.message : "Your vote couldn’t be saved. Try again.");
  } finally { busy.current = false; if (mounted.current) setPending(false); }
 }, [current, signedIn]);
 // Switch the keyboard callback in the same commit as the visible card, before another key can target it.
 useLayoutEffect(() => {
  if (preview) return;
  const keyboard = (event: KeyboardEvent) => {
   if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
   const target = event.target;
   if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="dialog"],[role="slider"],[role="spinbutton"],[role="combobox"],[role="listbox"],[role="menu"],[role="tablist"],[role="tree"],[role="radiogroup"]'))) return;
   if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); void rate(event.key === "ArrowRight" ? 1 : -1); }
  };
  window.addEventListener("keydown", keyboard); return () => window.removeEventListener("keydown", keyboard);
 }, [rate, preview]);
 function previewNext() { if (!busy.current) setQueue(items => items.length > 1 ? [...items.slice(1), items[0]] : items); }
 return <div className={`swipe-experience${preview ? " is-preview" : ""}`}>
  <div className="deck-feedback" aria-live="polite">{authNeeded && <div className="auth-nudge"><p>Sign in to save your votes.</p><div className="auth-nudge-actions"><Link className="button" href="/login">Sign in to vote <ArrowRight size={16}/></Link><button aria-label="Dismiss sign-in message" className="icon-button" onClick={() => setAuthNeeded(false)}><X size={17}/></button></div></div>}{error && <p className="form-message" role="alert">{error}</p>}{!current && hasMore && !loading && <button className="secondary-button" onClick={() => { setError(""); void fetchMore(); }}><ArrowClockwise size={17}/>Try loading more</button>}{rated > 0 && <span className="sr-only" role="status">Vote saved. {rated} memes rated.</span>}</div>
  {preview ? <div className="deck-topline"><span><span className="live-dot"/> FROM THE COMMUNITY</span><span>REAL MEMES. REAL PEOPLE.</span></div> : <>
   <div className="swipe-guide" aria-label="Swipe left to dislike, swipe right to like">
    <span className="swipe-guide-dislike"><ArrowLeft size={20} aria-hidden="true"/><X size={20} weight="bold" aria-hidden="true"/><span>Swipe left <strong>Dislike</strong></span></span>
    <span className="swipe-guide-like"><span>Swipe right <strong>Like</strong></span><Heart size={20} weight="fill" aria-hidden="true"/><ArrowRight size={20} aria-hidden="true"/></span>
   </div>
   <span className="sr-only" role="status">{rated} rated this session</span>
  </>}
  <div className="deck-stage">
   {current ? queue.slice(0, 2).map((post, index) => <SwipeCard key={post.id} ref={index === 0 ? activeCard : undefined} post={post} active={index === 0} pending={pending} onRate={value => void rate(value)}/>) : <section className="deck-empty"><span className="empty-symbol"><Sparkle size={40}/></span><h2>{pending ? "Saving your vote…" : loading ? "Finding your next meme…" : "You’re all caught up."}</h2><p>{pending || loading ? "Hang tight for a moment." : "The internet can wait. Make something funny, or revisit the community’s favorites."}</p><Link className="button" href={signedIn ? "/create" : "/login"}>Create a meme <ArrowUpRight size={17}/></Link><Link href="/explore" className="subtle-link">Explore the gallery</Link></section>}
  </div>
  {current && <><div className="swipe-actions"><div><button className="swipe-vote down" onClick={() => void rate(-1)} disabled={pending} aria-label="Downvote meme"><X size={29} weight="bold"/></button><span>Dislike <kbd>←</kbd></span></div>
   {preview ? <button className="preview-next" onClick={previewNext}>Next preview <ArrowRight size={16}/></button> : null}
   <div><button className="swipe-vote up" onClick={() => void rate(1)} disabled={pending} aria-label="Upvote meme"><Heart size={29} weight="fill"/></button><span>Like <kbd>→</kbd></span></div></div>
   <p className={preview || pending || !signedIn ? "deck-help" : "sr-only"}>{pending ? "Saving your vote…" : signedIn ? "Drag a card, tap a button, or use your arrow keys." : "Browse freely. Sign in when you’re ready to vote."}</p></>}
  {!preview && <Link className="deck-explore-link" href="/explore" prefetch={false}>Explore memes <ArrowRight size={15}/></Link>}
 </div>;
}
