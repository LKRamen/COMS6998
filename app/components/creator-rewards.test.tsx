import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { creatorProgress } from "../../lib/creator-progress";
import { FirstPost, PublishedReward, Rewards } from "./creator-rewards";

afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); });

it("dismisses the CTA only for this account", () => {
  render(<FirstPost creator="one"/>);
  expect(screen.getByRole("link")).toHaveAttribute("href","/create");
  fireEvent.click(screen.getByRole("button"));
  cleanup();
  render(<FirstPost creator="one"/>);
  expect(screen.queryByRole("link")).toBeNull();
  render(<FirstPost creator="two"/>);
  expect(screen.getByRole("link")).toBeVisible();
});

it("celebrates publication and shows the next goal", () => {
  render(<PublishedReward post="post1" stats={creatorProgress(1,0)}/>);
  expect(screen.getByRole("status")).toHaveTextContent("Icebreaker unlocked");
  expect(screen.getByRole("progressbar")).toHaveAttribute("value","70");
  expect(screen.getByText("30 XP to level 2")).toBeVisible();
});

it("separates locked milestones from earned ones", () => {
  render(<Rewards stats={creatorProgress(5,9)}/>);
  expect(screen.getAllByText("Unlocked")).toHaveLength(2);
  expect(screen.getByText("9/10 likes")).toBeVisible();
});
