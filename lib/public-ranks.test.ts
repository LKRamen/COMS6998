import { expect, it } from "vitest";
import { publicRanks } from "./public-ranks";

const now = Date.parse("2026-12-13T20:00:00Z");
const post = (name:string, id:string) => ({creator_id:name+"-id", creator:{username:name},selected_caption_id:id});
const like = (id:string, days:number, voter="voter") => ({caption_id:id,user_id:voter,updated_at:new Date(now-days*86400000).toISOString()});

it("ranks recent likes across posts, excluding self, old, future and unpublished votes", () => {
  const result = publicRanks([post("sam","a"),post("sam","b"),post("kim","c")],
    [like("a",7),like("b",1),like("c",0),like("c",7.01),like("c",2,"kim-id"),like("c",-1),like("hidden",0)],now);
  expect(result.leaders).toEqual([{username:"sam",weekly:2,badge:"Icebreaker"},{username:"kim",weekly:1,badge:"Icebreaker"}]);
});
it("preserves earned milestones when the week is quiet", () => {
  const r=publicRanks(Array.from({length:25},(_,i)=>post("sam",String(i))),[],now);
  expect(r.badges.get("sam")).toBe("Campus Legend");
  expect(r.leaders).toEqual([]);
});
it("limits the board to five with deterministic ordering for ties", () => {
  const names=["zed","tom","kim","max","cam","amy"];
  expect(publicRanks(names.map(n=>post(n,n)),names.map(n=>like(n,1)),now).leaders.map(r=>r.username))
    .toEqual(["amy","cam","kim","max","tom"]);
});
