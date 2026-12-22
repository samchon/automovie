import { FILM_FPS, UNSTAGED_ENTITY_LAWS } from "@automovie/gallery";
import { AutoMovieRenderFrameGrid } from "@automovie/render";
import assert from "node:assert/strict";
import { test } from "vitest";

import { deck } from "../../build/profile-entities/deck";
import { type IProfileEntityPlan, ProfileEntityRefusal, profileEntityFixtures } from "../../build/profileEntityFixtures";
import { profileMotionTracks } from "../../build/profileMotionTracks";
import { profileCompilerFixtures } from "../../build/profileCompilerFixtures";

/** Snapshot numbers immediately so a mutable result cannot mask a stale read. */
function channels(value: unknown): number[] {
  if (typeof value === "number") return [value];
  if (value === null || typeof value !== "object") return [];
  return Object.values(value).flatMap(channels);
}

const fixtures = profileEntityFixtures();
const compiler = new Map(profileCompilerFixtures.flatMap(({ motions, prepare }) =>
  motions.map((name) => [name, prepare] as const)));

// Both archive operations share one recorded and replayed walk, as in the profile.
const TRACKS: readonly string[] = ["AutoMovieCompilerMotion.query.record", "AutoMovieCompilerMotion.query.replay"];

for (const name of new Set([
  ...Object.keys(UNSTAGED_ENTITY_LAWS),
  ...fixtures.keys(),
  ...compiler.keys(),
  "AutoMovieMotionMachine.stroke:piston",
  "AutoMovieMotionMachine.stroke:bridge",
  "AutoMovieMotionMachine.stroke:wheel",
  "AutoMovieMotionMachine.pickAndPlace:crane",
]))
  if (!TRACKS.includes(name))
    test(name + " produces motion and replays after out-of-order seeks", async () => {
      const prepare = fixtures.get(name) ?? compiler.get(name);
      assert.ok(prepare, "Missing native input for " + name);
      await replays(name, prepare);
    });

test("AutoMovieMotionProp.toppled negative control: a heavy 1 kg pin does not topple", (): void => {
  const plan: IProfileEntityPlan = deck.standingPin();
  const late = plan.read(plan.duration);
  assert.ok(late && typeof late === "object" && "pins" in late);
  assert.deepEqual(late.pins, []);
});

test(TRACKS.join(" and ") + " produce motion and replay after out-of-order seeks", async () => {
  const plan: IProfileEntityPlan = profileMotionTracks();
  const last: number = AutoMovieRenderFrameGrid.last(plan.duration, FILM_FPS);
  assert.throws(() => plan.read(-0.1), ProfileEntityRefusal);
  assert.throws(() => plan.read(plan.duration + 1), ProfileEntityRefusal);
  await replays(TRACKS.join(" and "), () => plan, (duration: number): number =>
    AutoMovieRenderFrameGrid.time(Math.floor(0.37 * last), duration, FILM_FPS));
});

/** Read a plan's end, middle, start and end again, and check it moves and repeats. */
async function replays(
  name: string,
  prepare: () => IProfileEntityPlan | Promise<IProfileEntityPlan>,
  middleOf: (duration: number) => number = (duration: number): number => 0.37 * duration,
): Promise<void> {
  const plan = await prepare();
  assert.ok(Number.isFinite(plan.duration) && plan.duration > 0);
  const late = plan.read(plan.duration);
  const last = channels(late);
  const middle = channels(plan.read(middleOf(plan.duration)));
  const start = plan.read(0);
  const first = channels(start);
  const again = channels(plan.read(plan.duration));
  for (const frame of [first, middle, last, again]) {
    assert.ok(frame.length > 0, "No sampled channels");
    assert.ok(frame.every(Number.isFinite), "Non-finite SDK sample");
  }
  // Absolute round-off allowance on the same input, in SDK channel units.
  assert.equal(again.length, last.length);
  assert.ok(last.every((n, i) => Math.abs(n - again[i]!) < 1e-12), "History-dependent endpoint");
  assert.ok([middle, last].some((frame) =>
    frame.some((n, i) => i < first.length && Math.abs(n - first[i]!) > 1e-12),
  ), "The sampled channels never moved");

  // These observers must see the cache event, not just the moving body.
  if (name === "AutoMovieMotionProp.pocketed") {
    assert.ok(start && typeof start === "object" && "pocket" in start && start.pocket === null);
    assert.ok(late && typeof late === "object" && "pocket" in late && late.pocket === "catch");
  }
  if (name === "AutoMovieMotionProp.toppled") {
    assert.ok(start && typeof start === "object" && "pins" in start && start.pins === null);
    assert.ok(late && typeof late === "object" && "pins" in late);
    assert.deepEqual(late.pins, ["pin"]);
  }
  if (name === "AutoMovieMotionProp.goals") {
    assert.ok(start && typeof start === "object" && "scored" in start && start.scored === false);
    assert.ok(late && typeof late === "object" && "scored" in late && late.scored === true);
  }
  if (name === "AutoMovieMotionGarmentClosures.prepare") {
    assert.ok(start && typeof start === "object" && "contacts" in start && start.contacts === 0);
    assert.ok(late && typeof late === "object" && "contacts" in late && late.contacts === 3);
  }
  // The one button that the stroke works is shut, and its neighbours stay open.
  if (name === "AutoMovieMotionGarmentClosures.prepare:buttons") {
    assert.ok(start && typeof start === "object" && "contacts" in start && start.contacts === 0);
    assert.ok(late && typeof late === "object" && "contacts" in late && late.contacts === 1);
  }
  if (name === "AutoMovieMotionGarmentDressing.prepare") {
    for (const [time, owners] of [[5, ["grip", "wearer"]], [6, ["wearer"]], [12, ["hanger"]]] as const) {
      const sample = plan.read(time);
      assert.ok(sample && typeof sample === "object" && "owners" in sample);
      assert.deepEqual(sample.owners, owners);
    }
  }
}
