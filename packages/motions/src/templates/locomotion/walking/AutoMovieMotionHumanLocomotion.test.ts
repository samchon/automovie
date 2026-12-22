import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanLocomotion } from "./AutoMovieMotionHumanLocomotion";

/** What a stated time leaves after its first part. */
const rest = <Of>(of: Of, lead: number) => ({ type: "split", exact: true, take: "rest", of, lead }) as const;

test("a braced walker loads both grips, plants the tip and unloads before the pause", () => {
  const play = AutoMovieMotionHumanLocomotion.aidWalk({
    kind: "walker", prop: "frame", trail: "right", clearance: 0.03, reach: 0.4,
    stations: [{
      x: 0, z: 0.2, duration: 1, pause: 0.5,
      brace: { advance: 0.25, settle: 0.125, lead: 0.25, load: 0.2 },
    }],
  });
  assert.deepEqual(play.binding?.timing?.phases.map(({ length }) => length),
    [0.4, 0.25, 0.125, 0.25, rest(rest(rest(1, 0.25), 0.125), 0.25), 0.5]);
  assert.equal(play.binding?.groups?.hands?.length, 2);
  const plants = play.binding?.operands?.plants;
  assert.ok(plants && plants.type === "support");
  const load = (plants.props.contacts ?? []).find((contact) => contact.load !== undefined);
  assert.deepEqual(load?.effector, { type: "held", prop: "frame", site: "tip" });
  assert.deepEqual(load?.load, { start: "aidLoad1", end: "aidPause1", share: 0.2 });
  assert.equal(load?.lift, 0.03);
});

test("a cane travels with the opposite foot and the trail starts at the first landing", () => {
  const play = AutoMovieMotionHumanLocomotion.aidWalk({
    kind: "cane", prop: "stick", hand: "left", clearance: 0.025, footLift: 0.03, reach: 0.2,
    stations: [{ x: 0, z: 0.3, duration: 1, plantAt: 0.25, stepAt: 0.125, trailAt: 0.5 }],
  });
  assert.deepEqual(play.binding?.timing?.phases.map(({ length }) => length),
    [0.2, 0.125, rest(0.25, 0.125), rest(0.5, 0.25), rest(1, 0.5)]);
  const plants = play.binding?.operands?.plants;
  assert.ok(plants && plants.type === "support");
  const contacts = plants.props.contacts ?? [];
  assert.deepEqual(contacts[0], { effector: { type: "foot", side: "right" }, end: "step1" });
  assert.equal(contacts[1]?.start, "trail1");
  assert.equal(contacts[1]?.lift, 0.03);
  assert.equal(contacts[2]?.end, "trail1");
  assert.equal(contacts[3]?.lift, 0.03);
});

test("windowed travel keeps the wait and hold outside the moving interval", () => {
  const play = AutoMovieMotionHumanLocomotion.travel({
    seconds: 2, wait: 0.1, hold: 0.5, mode: "backpedal", path: [{ x: 0, y: 0, z: -1 }],
  });
  assert.deepEqual(play.binding?.timing?.phases.map(({ length }) => length), [0.1, 2, 0.5]);
  assert.deepEqual(play.binding?.timing?.names, { hold: "arrive" });
  const route = play.binding?.operands?.route;
  assert.ok(route && route.type === "stepLocomote");
  assert.deepEqual([route.props.start, route.props.end, route.props.mode], ["move", "hold", "backpedal"]);
  const stop = AutoMovieMotionHumanLocomotion.routeWithStop({
    target: { type: "world", transform: { position: { x: 0, y: 0, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    stop: { type: "world", transform: { position: { x: 0, y: 0, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    firstSeconds: 2,
    secondSeconds: 2,
  });
  assert.deepEqual(stop.binding?.timing?.names, { end: "arrive" });
});

test("an unloaded walker takes the lead foot off after the tip has planted", () => {
  const walk = AutoMovieMotionHumanLocomotion.aidWalk({
    kind: "walker", prop: "walker", trail: "left", reach: 1, clearance: 0.04,
    stations: [{ x: 0, z: 0.3, duration: 2, plantAt: 0.25, stepAt: 0.75, trailAt: 1.5 }],
  });
  assert.deepEqual(walk.binding?.timing?.phases.map(({ name, length }) => [name, length]), [
    ["reach", 1], ["lift1", 0.25], ["aidPlant1", rest(0.75, 0.25)], ["step1", rest(1.5, 0.75)], ["trail1", rest(2, 1.5)],
  ]);
  const plants = walk.binding?.operands?.plants;
  assert.ok(plants?.type === "support");
  assert.equal((plants.props.contacts ?? []).some((contact) => contact.load !== undefined), false);
});
