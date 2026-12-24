import { FILM_FPS, UNSTAGED_ENTITY_LAWS } from "@automovie/gallery";
import { AutoMovieRenderFrameGrid } from "@automovie/render";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertProfileReplay } from "./assertProfileReplay";
import { deck } from "./entities/deck";
import { type IProfileEntityPlan, ProfileEntityRefusal, profileEntityFixtures } from "./profileEntityFixtures";
import { PROFILE_MOTION_TRACKS } from "./PROFILE_MOTION_TRACKS";
import { profileMotionTracks } from "./profileMotionTracks";
import { profileCompilerFixtures } from "./profileCompilerFixtures";

const fixtures = profileEntityFixtures();
const compiler = new Map(profileCompilerFixtures.flatMap(({ motions, prepare }) =>
  motions.map((name) => [name, prepare] as const)));

for (const name of new Set([
  ...Object.keys(UNSTAGED_ENTITY_LAWS),
  ...fixtures.keys(),
  ...compiler.keys(),
]))
  // Both archive operations share one recorded and replayed walk, as in the profile.
  if (!PROFILE_MOTION_TRACKS.includes(name))
    test(name + " produces motion and replays after out-of-order seeks", async () => {
      const prepare = fixtures.get(name) ?? compiler.get(name);
      assert.ok(prepare, "Missing native input for " + name);
      await assertProfileReplay(prepare);
    });

test(PROFILE_MOTION_TRACKS.join(" and ") + " produce motion and replay after out-of-order seeks", async () => {
  const plan: IProfileEntityPlan = profileMotionTracks();
  const last: number = AutoMovieRenderFrameGrid.last(plan.duration, FILM_FPS);
  assert.throws(() => plan.read(-0.1), ProfileEntityRefusal);
  assert.throws(() => plan.read(plan.duration + 1), ProfileEntityRefusal);
  await assertProfileReplay(() => plan, (duration: number): number =>
    AutoMovieRenderFrameGrid.time(Math.floor(0.37 * last), duration, FILM_FPS));
});

// @todo The facts below belong to single motions. They go once the tests of
//   `motions` hold a pin too heavy to topple, count the closed fastenings and
//   read who holds a piece while it is put on.
test("a pin too heavy to topple is not reported", (): void => {
  const plan: IProfileEntityPlan = deck.standingPin();
  const late = plan.read(plan.duration);
  assert.ok(late && typeof late === "object" && "pins" in late);
  assert.deepEqual(late.pins, []);
});

test("a zipper meets every tooth, a button closes alone, and a piece passes from the hand to the wearer to the hanger", async () => {
  async function read(name: string): Promise<IProfileEntityPlan> {
    const prepare = fixtures.get(name);
    assert.ok(prepare, name);
    return prepare();
  }
  for (const [name, closed] of [
    ["AutoMovieMotionGarmentClosures.prepare", 3],
    ["AutoMovieMotionGarmentClosures.prepare:buttons", 1],
  ] as const) {
    const plan: IProfileEntityPlan = await read(name);
    for (const [time, contacts] of [[plan.duration, closed], [0, 0]] as const) {
      const sample = plan.read(time);
      assert.ok(sample && typeof sample === "object" && "contacts" in sample);
      assert.equal(sample.contacts, contacts, name);
    }
  }
  const dressing: IProfileEntityPlan = await read("AutoMovieMotionGarmentDressing.prepare");
  for (const [time, owners] of [[5, ["grip", "wearer"]], [6, ["wearer"]], [12, ["hanger"]]] as const) {
    const sample = dressing.read(time);
    assert.ok(sample && typeof sample === "object" && "owners" in sample);
    assert.deepEqual(sample.owners, owners);
  }
});
